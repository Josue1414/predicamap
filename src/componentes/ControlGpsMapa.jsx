// src/componentes/ControlGpsMapa.jsx
import React, { useState, useEffect, useRef } from 'react';
import { Marker } from 'react-map-gl/maplibre';
import { LocateFixed, Navigation, X } from 'lucide-react';

export default function ControlGpsMapa({ modoGps, alSeleccionarModo }) {
  const [menuAbierto, setMenuAbierto] = useState(false);
  const contenedorRef = useRef(null);

  useEffect(() => {
    if (!menuAbierto) return;
    const cerrarAlTocarFuera = (e) => {
      if (contenedorRef.current && !contenedorRef.current.contains(e.target)) {
        setMenuAbierto(false);
      }
    };
    document.addEventListener('pointerdown', cerrarAlTocarFuera);
    return () => document.removeEventListener('pointerdown', cerrarAlTocarFuera);
  }, [menuAbierto]);

  const elegir = (modo) => {
    alSeleccionarModo(modo);
    setMenuAbierto(false);
  };

  const esSeguir = modoGps === 'seguir';
  const esUbicar = modoGps === 'ubicar';

  return (
    <div ref={contenedorRef} className="relative flex items-center">
      {menuAbierto && (
        <div className="absolute right-12 top-0 w-48 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md p-2 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col gap-1 z-[1100] animate-in fade-in slide-in-from-right-2 duration-150">
          <button
            type="button"
            onClick={() => elegir('ubicar')}
            className={`w-full px-3 py-2 rounded-xl text-left flex items-center gap-2.5 transition-colors ${
              esUbicar
                ? 'bg-blue-50 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400'
                : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <LocateFixed size={15} className="shrink-0" />
            <div className="min-w-0">
              <p className="text-[11px] font-bold leading-tight">Solo ubicar</p>
              <p className="text-[9px] text-slate-400 leading-tight">Muestra tu punto sin mover el mapa</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => elegir('seguir')}
            className={`w-full px-3 py-2 rounded-xl text-left flex items-center gap-2.5 transition-colors ${
              esSeguir
                ? 'bg-emerald-50 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400'
                : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Navigation size={15} className="shrink-0" />
            <div className="min-w-0">
              <p className="text-[11px] font-bold leading-tight">Seguir recorrido</p>
              <p className="text-[9px] text-slate-400 leading-tight">El mapa te acompaña al caminar</p>
            </div>
          </button>

          {modoGps !== 'apagado' && (
            <button
              type="button"
              onClick={() => elegir('apagado')}
              className="w-full px-3 py-1.5 mt-0.5 border-t border-slate-100 dark:border-slate-800 text-left flex items-center gap-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition-colors"
            >
              <X size={14} className="shrink-0" />
              <span className="text-[11px] font-bold">Apagar GPS</span>
            </button>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={() => setMenuAbierto((v) => !v)}
        className={`relative p-2.5 rounded-xl shadow-xl border flex items-center justify-center transition-all active:scale-95 ${
          esSeguir
            ? 'bg-emerald-600 text-white border-emerald-700'
            : esUbicar
            ? 'bg-blue-600 text-white border-blue-700'
            : 'bg-white/90 text-slate-600 border-slate-200'
        }`}
        title={
          esSeguir
            ? 'GPS: Siguiendo recorrido'
            : esUbicar
            ? 'GPS: Solo ubicación'
            : 'Opciones de GPS'
        }
      >
        {esSeguir ? <Navigation size={18} /> : <LocateFixed size={18} />}
        {esSeguir && (
          <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-300 border-2 border-emerald-700 animate-pulse" />
        )}
      </button>
    </div>
  );
}

export function MarcadorUbicacion({ ubicacion, direccion, bearingMapa = 0, siguiendo = false }) {
  const anguloAcumuladoRef = useRef(null);

  if (!ubicacion) return null;

  let anguloCss = null;
  if (typeof direccion === 'number' && !Number.isNaN(direccion)) {
    const objetivo = direccion - bearingMapa;
    if (anguloAcumuladoRef.current === null) {
      anguloAcumuladoRef.current = objetivo;
    } else {
      const delta = ((objetivo - anguloAcumuladoRef.current + 540) % 360) - 180;
      anguloAcumuladoRef.current += delta;
    }
    anguloCss = anguloAcumuladoRef.current;
  } else {
    anguloAcumuladoRef.current = null;
  }

  return (
    <Marker longitude={ubicacion[1]} latitude={ubicacion[0]} anchor="center">
      <div className="relative flex items-center justify-center pointer-events-none">
        {anguloCss !== null && (
          <div
            style={{ transform: `rotate(${anguloCss}deg)` }}
            className="absolute w-14 h-14 flex items-start justify-center transition-transform duration-300 ease-out"
          >
            <svg width="28" height="28" viewBox="0 0 28 28" className="-mt-1 drop-shadow-sm">
              <path
                d="M14 1 L22 20 Q14 15 6 20 Z"
                fill={siguiendo ? 'rgba(16, 185, 129, 0.55)' : 'rgba(59, 130, 246, 0.55)'}
              />
            </svg>
          </div>
        )}

        <div
          className={`absolute w-9 h-9 rounded-full opacity-25 animate-ping ${
            siguiendo ? 'bg-emerald-500' : 'bg-blue-500'
          }`}
        />
        <div
          className={`w-3.5 h-3.5 border-2 border-white rounded-full shadow-md z-10 ${
            siguiendo ? 'bg-emerald-500' : 'bg-blue-500'
          }`}
        />
      </div>
    </Marker>
  );
}