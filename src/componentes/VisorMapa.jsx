// src/componentes/VisorMapa.jsx
import React, { useState, useEffect, useMemo, useRef } from 'react';
import Map, { NavigationControl, GeolocateControl, Marker, Source, Layer } from 'react-map-gl/maplibre';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Info, LocateFixed } from 'lucide-react';
import { useAlertas } from '../context/ContextoAlertas';

// 👇👇👇 ZONA DE AJUSTES MANUALES DE ELEMENTOS 👇👇👇
const ZOOM_MOSTRAR_ETIQUETAS = 14; 
const ZOOM_MOSTRAR_CASAS = 17;     
const ZOOM_MOSTRAR_TACHUELAS = 14; 
const ZOOM_MAXIMO = 22;
const ZOOM_INICIO_AUMENTO_PUNTOS = 15;
const FACTOR_MAXIMO_TAMANO_PUNTOS = 1.25;
const TAMANO_PUNTO_CASA = 18;
const TAMANO_PUNTO_CALLE = 19;
const FACTOR_ANCHO_PUNTO_CALLE = 1.4;
const FACTOR_ALTO_PUNTO_CALLE = 1.25;
// 👆👆👆 ===================================== 👆👆👆

// 👇👇👇 ZONA DE AJUSTES MANUALES PARA EL VUELO CINEMÁTICO 👇👇👇
const ZOOM_INICIO_VUELO = 5;  
const ZOOM_FIN_VUELO = 17;    
const DURACION_VUELO = 3500;  
// 👆👆👆 =================================================== 👆👆👆

// ★ NUEVAS OPCIONES DE ICONOS ESTILO WHATSAPP ★
const OPCIONES_AVISOS = [
  { id: '📌', label: 'Tachuela Roja' },
  { id: '📍', label: 'Pin Redondo' },
  { id: '🚩', label: 'Bandera' },
  { id: '⚠️', label: 'Alerta / Peligro' },
  { id: '🔔', label: 'Campana / Aviso' },
  { id: '⭐', label: 'Estrella / Importante' }
];

// ★ COMPONENTE: Icono Animado con Emojis y Efecto de Latido ★
const IconoAviso = ({ emoji, opacidad = 1, escala }) => {
  return (
    <div style={{ opacity: opacidad, transform: `scale(${escala})` }} className="relative flex justify-center items-center cursor-pointer hover:scale-125 transition-transform origin-bottom">
      <div className="absolute w-8 h-8 rounded-full animate-ping opacity-30 bg-slate-300 dark:bg-slate-500" />
      <span 
        className="text-3xl relative z-10 animate-pulse" 
        style={{ textShadow: '0px 3px 5px rgba(0,0,0,0.6)' }}
      >
        {emoji}
      </span>
    </div>
  );
};

const obtenerCentroPoligono = (coordenadas) => {
  if (!coordenadas || coordenadas.length === 0) return [0, 0];
  let minLat = 90, maxLat = -90, minLng = 180, maxLng = -180;
  coordenadas.forEach(([lat, lng]) => {
    if (lat < minLat) minLat = lat; if (lat > maxLat) maxLat = lat;
    if (lng < minLng) minLng = lng; if (lng > maxLng) maxLng = lng;
  });
  return [(minLat + maxLat) / 2, (minLng + maxLng) / 2];
};

export default function VisorMapa({ 
  centroInicial, zoomInicial, centroActual, zoomActual, setZoomActual,
  secciones, edificios, alSeleccionarEdificio, enModoTrazado, enModoEdificios, 
  puntosTrazadoActual, colorTrazadoActual, alRegistrarPuntoTrazado,
  mostrarCalles, mostrarLugares, alSeleccionarTerritorio, marcadoresPersonales = [], 
  alSeleccionarRevisita, marcadorTemporal, enModoTachuela = false, tachuelasGrupales = [],
  alSeleccionarTachuela, tachuelaTemporal, estiloMapa
}) {
  const { mostrarAlerta } = useAlertas();
  const mapRef = useRef(null);
  
  const [zoomLocal, setZoomLocal] = useState(zoomInicial || ZOOM_INICIO_VUELO);
  const [mostrarLeyenda, setMostrarLeyenda] = useState(true);

  const [rastreando, setRastreando] = useState(false);
  const [miUbicacion, setMiUbicacion] = useState(null);
  
  const [mapaCargado, setMapaCargado] = useState(false);
  const [permitirVuelosSecundarios, setPermitirVuelosSecundarios] = useState(false);

  const [estiloAviso, setEstiloAviso] = useState(() => localStorage.getItem('pm_estilo_aviso') || '📌');

  const hasFlownGPS = useRef(false);
  const hasFlownInitial = useRef(false);
  
  // Referencia para evitar que el mapa rebote si el centro no ha cambiado
  const ultimoCentroVoladoRef = useRef(centroActual);

  const mapaActivoClics = enModoTrazado || enModoEdificios || !!marcadorTemporal || (alSeleccionarRevisita !== undefined) || enModoTachuela;

  useEffect(() => {
    localStorage.setItem('pm_estilo_aviso', estiloAviso);
  }, [estiloAviso]);

  useEffect(() => {
    const timer = setTimeout(() => setMostrarLeyenda(false), 4000);
    return () => clearTimeout(timer);
  }, []);

  // VUELO INICIAL CINEMÁTICO 
  useEffect(() => {
    if (!mapaCargado || hasFlownInitial.current || !mapRef.current) return;

    // Liberar mapa para usar buscador en setups nuevos sin bloquear el vuelo futuro
    if (!secciones || secciones.length === 0) {
      setPermitirVuelosSecundarios(true);
      return;
    }

    let territorioDestino = null;

    for (let i = 0; i < secciones.length; i++) {
      const sec = secciones[i];
      const casasDelTerritorio = edificios.filter(e => e.seccion_id === sec.id);
      const totalCasas = casasDelTerritorio.filter(e => e.estado !== 'no_responde').length;
      const casasCompletadas = casasDelTerritorio.filter(e => e.estado === 'completado').length;

      let estaCompleto = false;
      if (totalCasas > 0) {
        estaCompleto = (casasCompletadas === totalCasas);
      } else {
        estaCompleto = (sec.estado === 'completado');
      }

      if (!estaCompleto) {
        territorioDestino = sec;
        break; 
      }
    }

    if (!territorioDestino && secciones.length > 0) {
      territorioDestino = secciones[0];
    }

    if (territorioDestino) {
      const centro = obtenerCentroPoligono(territorioDestino.coordenadas);
      if (centro[0] !== 0 && centro[1] !== 0) {
        
        mapRef.current.flyTo({
          center: [centro[1], centro[0]],
          zoom: ZOOM_FIN_VUELO, 
          duration: DURACION_VUELO, 
          essential: true
        });
        hasFlownInitial.current = true;

        setTimeout(() => {
          setPermitirVuelosSecundarios(true);
        }, DURACION_VUELO + 500);
      }
    }
  }, [secciones, edificios, mapaCargado]); 

  // VUELOS SECUNDARIOS (Por búsqueda o selección)
  useEffect(() => {
    if (!mapRef.current || !permitirVuelosSecundarios || !centroActual) return;

    // Ignorar si las coordenadas solicitadas son idénticas a las del último vuelo
    if (
      ultimoCentroVoladoRef.current &&
      ultimoCentroVoladoRef.current[0] === centroActual[0] &&
      ultimoCentroVoladoRef.current[1] === centroActual[1]
    ) {
      return;
    }

    mapRef.current.flyTo({
      center: [centroActual[1], centroActual[0]],
      zoom: zoomActual || ZOOM_FIN_VUELO,
      duration: 1500,
      essential: true
    });

    ultimoCentroVoladoRef.current = centroActual;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [centroActual, permitirVuelosSecundarios]); 

  useEffect(() => {
    let watchId;
    if (rastreando) {
      if ("geolocation" in navigator) {
        watchId = navigator.geolocation.watchPosition(
          (pos) => {
            const { latitude, longitude } = pos.coords;
            setMiUbicacion([latitude, longitude]);
            if (!hasFlownGPS.current && mapRef.current) {
              mapRef.current.flyTo({ center: [longitude, latitude], zoom: 18, duration: 1500 });
              hasFlownGPS.current = true;
            }
          },
          (err) => {
            mostrarAlerta("GPS no disponible", "⚠️ Verifica que el GPS esté encendido y Chrome/Safari tenga permisos.", "warning");
            setRastreando(false);
          },
          { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
        );
      } else {
        mostrarAlerta("Error", "Tu dispositivo no soporta geolocalización.", "danger");
        setRastreando(false);
      }
    } else {
      setMiUbicacion(null);
      hasFlownGPS.current = false;
    }
    return () => { if (watchId) navigator.geolocation.clearWatch(watchId); };
  }, [rastreando, mostrarAlerta]);

  const mapStyleJSON = useMemo(() => {
    let urlFondoActivo = "https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}"; 
    if (estiloMapa === 'satelite_hibrido') urlFondoActivo = "https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}";
    if (estiloMapa === 'calles') urlFondoActivo = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}";
    if (estiloMapa === 'gris') urlFondoActivo = "https://a.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png";
    if (estiloMapa === 'oscuro') urlFondoActivo = "https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png";

    const style = {
      version: 8,
      sources: {
        'fondo-base': { type: 'raster', tiles: [urlFondoActivo], tileSize: 256, attribution: 'PredicaMap' }
      },
      layers: [{ id: 'capa-fondo', type: 'raster', source: 'fondo-base', minzoom: 0, maxzoom: 22 }]
    };

    if (mostrarCalles) {
      style.sources['calles-esri'] = { type: 'raster', tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}"], tileSize: 256 };
      style.layers.push({ id: 'capa-calles', type: 'raster', source: 'calles-esri' });
    }
    if (mostrarLugares) {
      style.sources['lugares-esri'] = { type: 'raster', tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}"], tileSize: 256 };
      style.layers.push({ id: 'capa-lugares', type: 'raster', source: 'lugares-esri' });
    }
    return style;
  }, [estiloMapa, mostrarCalles, mostrarLugares]);

  const seccionesGeoJSON = useMemo(() => {
    return {
      type: 'FeatureCollection',
      features: secciones.map(sec => {
        const coords = sec.coordenadas.map(c => [c[1], c[0]]); 
        if (coords.length > 0) coords.push(coords[0]); 
        return {
          type: 'Feature',
          properties: { id: sec.id, color: sec.colorHex },
          geometry: { type: 'Polygon', coordinates: [coords] }
        };
      })
    };
  }, [secciones]);

  const manejarClickMapa = (e) => {
    if (mapaActivoClics && alRegistrarPuntoTrazado) {
      alRegistrarPuntoTrazado([e.lngLat.lat, e.lngLat.lng, estiloAviso]);
    }
  };

  const mostrarEtiquetasActivas = zoomLocal >= ZOOM_MOSTRAR_ETIQUETAS;
  const mostrarCasasActivas = zoomLocal >= ZOOM_MOSTRAR_CASAS;
  const mostrarTachuelasActivas = zoomLocal >= ZOOM_MOSTRAR_TACHUELAS;
  const progresoAumentoPuntos = Math.max(0, Math.min(
    1,
    (zoomLocal - ZOOM_INICIO_AUMENTO_PUNTOS) / (ZOOM_MAXIMO - ZOOM_INICIO_AUMENTO_PUNTOS)
  ));
  const escalaPuntos = 1 + progresoAumentoPuntos * (FACTOR_MAXIMO_TAMANO_PUNTOS - 1);

  const escalaTachuela = Math.max(0.6, Math.min(1.2, zoomLocal / 16));

  return (
    <div className={`w-full h-full bg-slate-200 dark:bg-slate-950 relative ${mapaActivoClics ? 'cursor-crosshair' : ''}`}>
      
      {enModoTachuela && (
        <div className="absolute top-1/2 left-4 transform -translate-y-1/2 z-[1000] flex flex-col gap-2 animate-in slide-in-from-left-4 fade-in duration-300 pointer-events-none">
          <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md p-2 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col gap-2 pointer-events-auto">
            {OPCIONES_AVISOS.map(op => (
              <button
                key={op.id}
                onClick={() => setEstiloAviso(op.id)}
                className={`w-10 h-10 flex items-center justify-center rounded-xl transition-all text-xl ${
                  estiloAviso === op.id ? 'bg-slate-200 dark:bg-slate-800 shadow-inner scale-110' : 'hover:bg-slate-100 dark:hover:bg-slate-800/50 hover:scale-105'
                }`}
                title={op.label}
              >
                {op.id}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="absolute top-4 right-4 z-[1000] flex flex-col items-end gap-2 pointer-events-none">
        <div className="flex flex-col gap-2 pointer-events-auto mt-10">
          <button 
            onClick={() => setRastreando(!rastreando)}
            className={`p-2.5 rounded-xl shadow-xl border flex items-center justify-center transition-all active:scale-95 ${
              rastreando ? 'bg-blue-600 text-white border-blue-700' : 'bg-white/90 text-slate-600 border-slate-200'
            }`}
            title={rastreando ? "Detener GPS" : "Mi Ubicación"}
          >
            <LocateFixed size={18} />
          </button>

          <button 
            onClick={() => setMostrarLeyenda(!mostrarLeyenda)}
            className={`p-2.5 rounded-xl shadow-xl border flex items-center justify-center transition-all active:scale-95 ${
              mostrarLeyenda ? 'bg-indigo-600 text-white border-indigo-700' : 'bg-white/90 text-slate-600 border-slate-200'
            }`}
          >
            <Info size={18} />
          </button>
        </div>

        {mostrarLeyenda && (
          <div className="bg-white/95 backdrop-blur-md p-3.5 rounded-xl shadow-xl border border-slate-200 text-[10px] font-bold flex flex-col gap-2.5 pointer-events-auto animate-slide-up mt-1">
            <div className="flex items-center gap-2"><div className="w-3.5 h-3.5 rounded-full bg-[#f97316] border border-white" /> F - Faltante</div>
            <div className="flex items-center gap-2"><div className="w-3.5 h-3.5 rounded-full bg-[#e11d48] border border-white" /> A - Alerta / No Visitar</div>
            <div className="flex items-center gap-2"><div className="w-3.5 h-3.5 rounded-full bg-[#10b981] border border-white" /> V - Visitado / Listo</div>
            <div className="flex items-center gap-2 mt-1 pt-2 border-t"><div className="w-3.5 h-3.5 rounded-full bg-[#8b5cf6] border border-white" /> Mi Revisita</div>
            <div className="flex items-center gap-2">
              <span className="text-sm drop-shadow-sm">📌</span> Aviso Grupal
            </div>
          </div>
        )}
      </div>

      <Map
        ref={mapRef}
        initialViewState={{
          longitude: centroInicial[1],
          latitude: centroInicial[0],
          zoom: ZOOM_INICIO_VUELO, 
          bearing: 0,
          pitch: 0
        }}
        onLoad={() => setMapaCargado(true)} 
        onMove={evt => {
          setZoomLocal(evt.viewState.zoom);
          if(setZoomActual) setZoomActual(evt.viewState.zoom);
        }}
        onClick={manejarClickMapa}
        mapStyle={mapStyleJSON}
        style={{ width: '100%', height: '100%' }}
        maxZoom={ZOOM_MAXIMO}
        minZoom={4}
        dragRotate={true}
        touchPitch={true}
      >
        <NavigationControl position="bottom-right" showCompass={true} showZoom={true} />

        <Source id="secciones-data" type="geojson" data={seccionesGeoJSON}>
          <Layer id="secciones-fill" type="fill" paint={{ 'fill-color': ['get', 'color'], 'fill-opacity': 0.2 }} />
          <Layer id="secciones-line" type="line" paint={{ 'line-color': ['get', 'color'], 'line-width': 2 }} />
        </Source>

        {mostrarEtiquetasActivas && secciones.map((seccion) => {
          const centro = obtenerCentroPoligono(seccion.coordenadas);
          const puntosValidos = edificios.filter(e => e.seccion_id === seccion.id && e.estado !== 'no_responde');
          const completadas = puntosValidos.filter(e => e.estado === 'completado').length;
          const estaCompleto = puntosValidos.length > 0
            ? completadas === puntosValidos.length
            : seccion.estado === 'completado';
          const colorClase = estaCompleto ? 'bg-emerald-500' : 'bg-orange-500';

          return (
            <Marker key={`label-${seccion.id}`} longitude={centro[1]} latitude={centro[0]} anchor="center">
              <div 
                onClick={(e) => { 
                  e.stopPropagation(); 
                  if (!enModoTrazado && !enModoEdificios && !enModoTachuela && alSeleccionarTerritorio) {
                    alSeleccionarTerritorio(seccion);
                  }
                }}
                className={`text-center text-white font-bold text-[10px] px-2.5 py-1 rounded-md shadow-md cursor-pointer hover:scale-110 transition-transform ${colorClase}`}
              >
                {seccion.nombre}
              </div>
            </Marker>
          );
        })}

        {mostrarCasasActivas && edificios.map((edificio) => {
          let colorEstado = '#f97316'; 
          if (edificio.estado === 'completado') colorEstado = '#10b981'; 
          if (edificio.estado === 'no_responde') colorEstado = '#e11d48'; 
          const esCalle = edificio.tipo_edificio === 'calle';
          const esCasaAlerta = !esCalle && edificio.estado === 'no_responde';
          const tamanoPunto = (esCalle ? TAMANO_PUNTO_CALLE : TAMANO_PUNTO_CASA) * escalaPuntos;
          const anchoPunto = tamanoPunto * (esCalle ? FACTOR_ANCHO_PUNTO_CALLE : 1);
          const altoPunto = tamanoPunto * (esCalle ? FACTOR_ALTO_PUNTO_CALLE : 1);

          return (
            <Marker key={edificio.id} longitude={edificio.lng} latitude={edificio.lat} anchor="center">
              <div
                onClick={(e) => { e.stopPropagation(); if (!enModoTrazado && !enModoEdificios && !enModoTachuela) alSeleccionarEdificio(edificio); }}
                style={{
                  width: `${anchoPunto}px`, height: `${altoPunto}px`,
                  position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  cursor: 'pointer',
                  filter: 'drop-shadow(0 2px 2px rgba(0,0,0,0.3))'
                }}
              >
                {esCasaAlerta && (
                  <div className="absolute inset-0 rounded-full bg-rose-500/50 animate-ping pointer-events-none" />
                )}
                <div className={`relative z-10 w-full h-full ${esCasaAlerta ? 'animate-pulse' : ''}`}>
                  {esCalle ? (
                    <svg width="100%" height="100%" viewBox="0 0 24 24" aria-hidden="true">
                      <rect
                        x="1"
                        y="4"
                        width="22"
                        height="16"
                        rx="3"
                        fill="#334155"
                        stroke="white"
                        strokeWidth="4"
                      />
                      <rect
                        x="1"
                        y="4"
                        width="22"
                        height="16"
                        rx="3"
                        fill="none"
                        stroke={colorEstado}
                        strokeWidth="2.5"
                      />
                      <path
                        d="M4 12h3m2 0h3m2 0h3m2 0h1"
                        fill="none"
                        stroke="white"
                        strokeWidth="2"
                        strokeLinecap="round"
                      />
                    </svg>
                  ) : (
                    <svg width="100%" height="100%" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        d="M3 10 12 2.5 21 10Z"
                        fill={colorEstado}
                        stroke="white"
                        strokeWidth="1.6"
                        strokeLinejoin="round"
                      />
                      <rect
                        x="5"
                        y="10"
                        width="14"
                        height="12"
                        fill={colorEstado}
                        stroke="white"
                        strokeWidth="1.6"
                      />
                      <rect x="10" y="16" width="4" height="6" rx="0.5" fill="white" />
                    </svg>
                  )}
                </div>
              </div>
            </Marker>
          );
        })}

        {enModoTrazado && puntosTrazadoActual.length > 0 && (
          <Source id="trazado-linea" type="geojson" data={{
            type: 'Feature', geometry: { type: 'LineString', coordinates: puntosTrazadoActual.map(p => [p[1], p[0]]) }
          }}>
            <Layer id="trazado-linea-layer" type="line" paint={{ 'line-color': colorTrazadoActual, 'line-width': 3, 'line-dasharray': [2, 2] }} />
          </Source>
        )}
        {enModoTrazado && puntosTrazadoActual.length >= 3 && (
          <Source id="trazado-poligono" type="geojson" data={{
            type: 'Feature', geometry: { type: 'Polygon', coordinates: [[...puntosTrazadoActual.map(p => [p[1], p[0]]), [puntosTrazadoActual[0][1], puntosTrazadoActual[0][0]]]] }
          }}>
            <Layer id="trazado-poligono-layer" type="fill" paint={{ 'fill-color': colorTrazadoActual, 'fill-opacity': 0.3 }} />
          </Source>
        )}
        {enModoTrazado && puntosTrazadoActual.map((p, i) => (
          <Marker key={`punto-${i}`} longitude={p[1]} latitude={p[0]} anchor="center">
            <div style={{ width: '8px', height: '8px', backgroundColor: colorTrazadoActual, border: '2px solid white', borderRadius: '50%' }} />
          </Marker>
        ))}

        {mostrarTachuelasActivas && tachuelasGrupales.map((tachuela) => (
          <Marker key={tachuela.id} longitude={tachuela.lng} latitude={tachuela.lat} anchor="bottom">
            <div onClick={(e) => { e.stopPropagation(); if (!enModoTrazado && !enModoTachuela && alSeleccionarTachuela) alSeleccionarTachuela(tachuela); }}>
              <IconoAviso emoji={tachuela.estilo || '📌'} escala={escalaTachuela} />
            </div>
          </Marker>
        ))}

        {tachuelaTemporal && (
          <Marker longitude={tachuelaTemporal.lng} latitude={tachuelaTemporal.lat} anchor="bottom">
            <div className="pointer-events-none">
              <IconoAviso emoji={tachuelaTemporal.estilo || estiloAviso} opacidad={0.7} escala={escalaTachuela} />
            </div>
          </Marker>
        )}

        {mostrarCasasActivas && marcadoresPersonales.map((pin) => (
          <Marker key={pin.id} longitude={pin.lng} latitude={pin.lat} anchor="center">
            <div 
              onClick={(e) => { e.stopPropagation(); if (!enModoTrazado && alSeleccionarRevisita) alSeleccionarRevisita(pin); }}
              style={{ width: '15px', height: '15px', backgroundColor: '#8b5cf6', border: '2px solid white', borderRadius: '50%', cursor: 'pointer', boxShadow: '0 2px 4px rgba(0,0,0,0.3)' }} 
            />
          </Marker>
        ))}
        {marcadorTemporal && (
          <Marker longitude={marcadorTemporal.lng} latitude={marcadorTemporal.lat} anchor="center">
             <div style={{ width: '16px', height: '16px', backgroundColor: '#c084fc', border: '3px dashed white', borderRadius: '50%', opacity: 0.8 }} />
          </Marker>
        )}

        {miUbicacion && (
          <Marker longitude={miUbicacion[1]} latitude={miUbicacion[0]} anchor="center">
            <div className="relative flex items-center justify-center">
              <div className="absolute w-9 h-9 bg-blue-500 rounded-full opacity-25 animate-ping" />
              <div className="w-3.5 h-3.5 bg-blue-500 border-2 border-white rounded-full shadow-md z-10" />
            </div>
          </Marker>
        )}

      </Map>
    </div>
  );
}