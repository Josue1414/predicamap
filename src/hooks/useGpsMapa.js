// src/hooks/useGpsMapa.js
import { useState, useEffect, useRef, useCallback } from 'react';

const calcularDistanciaMetros = (lat1, lng1, lat2, lng2) => {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const calcularRumboGrados = (lat1, lng1, lat2, lng2) => {
  const rad1 = (lat1 * Math.PI) / 180;
  const rad2 = (lat2 * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const y = Math.sin(dLng) * Math.cos(rad2);
  const x =
    Math.cos(rad1) * Math.sin(rad2) -
    Math.sin(rad1) * Math.cos(rad2) * Math.cos(dLng);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
};

export default function useGpsMapa(mapRef, mostrarAlerta) {
  // 'apagado' | 'ubicar' | 'seguir'
  const [modoGps, setModoGps] = useState('apagado');
  const [miUbicacion, setMiUbicacion] = useState(null);
  const [direccionGps, setDireccionGps] = useState(null);

  const modoGpsRef = useRef('apagado');
  const hasFlownGPSRef = useRef(false);
  const ultimoPuntoRumboRef = useRef(null);

  useEffect(() => {
    modoGpsRef.current = modoGps;
  }, [modoGps]);

  const gpsActivo = modoGps !== 'apagado';

  useEffect(() => {
    if (!gpsActivo) {
      setMiUbicacion(null);
      setDireccionGps(null);
      hasFlownGPSRef.current = false;
      ultimoPuntoRumboRef.current = null;
      return;
    }

    if (!('geolocation' in navigator)) {
      mostrarAlerta('Error', 'Tu dispositivo no soporta geolocalización.', 'danger');
      setModoGps('apagado');
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude, longitude, heading } = pos.coords;
        setMiUbicacion([latitude, longitude]);

        // 1. Calcular dirección (prioriza heading nativo; si es null/NaN, calcula por avance >= 3m)
        if (typeof heading === 'number' && !Number.isNaN(heading)) {
          setDireccionGps(heading);
          ultimoPuntoRumboRef.current = [latitude, longitude];
        } else if (!ultimoPuntoRumboRef.current) {
          ultimoPuntoRumboRef.current = [latitude, longitude];
        } else {
          const [prevLat, prevLng] = ultimoPuntoRumboRef.current;
          const dist = calcularDistanciaMetros(prevLat, prevLng, latitude, longitude);
          if (dist >= 3) {
            setDireccionGps(calcularRumboGrados(prevLat, prevLng, latitude, longitude));
            ultimoPuntoRumboRef.current = [latitude, longitude];
          }
        }

        // 2. Movimiento de cámara
        if (!mapRef.current) return;

        if (!hasFlownGPSRef.current) {
          const zoomDestino = Math.max(mapRef.current.getZoom(), 18);
          mapRef.current.flyTo({
            center: [longitude, latitude],
            zoom: zoomDestino,
            duration: 1500,
            essential: true
          });
          hasFlownGPSRef.current = true;
        } else if (modoGpsRef.current === 'seguir') {
          mapRef.current.easeTo({
            center: [longitude, latitude],
            duration: 700,
            essential: true
          });
        }
      },
      () => {
        mostrarAlerta(
          'GPS no disponible',
          '⚠️ Verifica que el GPS esté encendido y Chrome/Safari tenga permisos.',
          'warning'
        );
        setModoGps('apagado');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, [gpsActivo, mapRef, mostrarAlerta]);

  const seleccionarModoGps = useCallback(
    (nuevoModo) => {
      setModoGps(nuevoModo);

      if (nuevoModo !== 'apagado' && miUbicacion && mapRef.current) {
        const zoomDestino = Math.max(mapRef.current.getZoom(), 18);
        mapRef.current.easeTo({
          center: [miUbicacion[1], miUbicacion[0]],
          zoom: zoomDestino,
          duration: 900,
          essential: true
        });
      }
    },
    [miUbicacion, mapRef]
  );

  const pausarSeguimiento = useCallback(() => {
    setModoGps((prev) => (prev === 'seguir' ? 'ubicar' : prev));
  }, []);

  return {
    modoGps,
    miUbicacion,
    direccionGps,
    seleccionarModoGps,
    pausarSeguimiento
  };
}