// src/juego/ModalBienvenidaArca.jsx
import { useState, useEffect, useRef } from 'react';
import {
  verificarEstadoPaqueteArca,
  descargarPaqueteArca,
  limpiarPaqueteArca
} from './paqueteOfflineArca';

const LLAVE_ACCESO_BETA_ARCA = 'predicamap_arca_beta_acceso';

function formatearTamano(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(bytes >= 10 * 1024 * 1024 ? 0 : 1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function leerAccesoBetaGuardado() {
  try {
    const acceso = localStorage.getItem(LLAVE_ACCESO_BETA_ARCA);
    return acceso === 'completo' || acceso === 'anticipado' ? acceso : null;
  } catch {
    return null;
  }
}

function IlustracionLamparaYJarra() {
  return (
    <div className="flex items-end justify-center gap-2 shrink-0 select-none">
      {/* Ánfora pixel art */}
      <svg width="38" height="46" viewBox="0 0 16 20" shapeRendering="crispEdges" aria-hidden="true">
        <rect x="5" y="1" width="6" height="2" fill="#2b1409" />
        <rect x="6" y="2" width="4" height="2" fill="#d97745" />
        <rect x="3" y="4" width="10" height="3" fill="#2b1409" />
        <rect x="4" y="5" width="8" height="2" fill="#c76438" />
        <rect x="2" y="7" width="12" height="9" fill="#2b1409" />
        <rect x="3" y="8" width="10" height="7" fill="#b8562d" />
        <rect x="4" y="8" width="3" height="6" fill="#e0895c" />
        <rect x="3" y="11" width="10" height="2" fill="#f2c97d" />
        <rect x="4" y="16" width="8" height="3" fill="#2b1409" />
        <rect x="5" y="16" width="6" height="2" fill="#8f3f1e" />
      </svg>

      {/* Lámpara de aceite encendida pixel art */}
      <svg width="42" height="42" viewBox="0 0 18 18" shapeRendering="crispEdges" aria-hidden="true">
        <rect x="8" y="1" width="2" height="2" fill="#fef08a" className="animate-pulse" />
        <rect x="7" y="3" width="4" height="3" fill="#f59e0b" className="animate-pulse" />
        <rect x="8" y="4" width="2" height="2" fill="#fffbeb" />
        <rect x="4" y="7" width="10" height="2" fill="#2b1409" />
        <rect x="2" y="9" width="14" height="5" fill="#2b1409" />
        <rect x="3" y="10" width="12" height="3" fill="#b45309" />
        <rect x="5" y="9" width="6" height="2" fill="#f59e0b" />
        <rect x="13" y="10" width="3" height="2" fill="#d97706" />
        <rect x="4" y="14" width="10" height="2" fill="#2b1409" />
        <rect x="5" y="14" width="8" height="1" fill="#78350f" />
      </svg>
    </div>
  );
}

export default function ModalBienvenidaArca({ alEntrar, alCerrar }) {
  const [estado, setEstado] = useState({
    soportado: true,
    total: 0,
    descargados: 0,
    porcentaje: 0,
    completo: false,
    verificando: true,
    bytesDescargados: 0,
    bytesTotales: 0,
    bytesFaltantes: 0
  });
  const [descargando, setDescargando] = useState(false);
  const [mensaje, setMensaje] = useState('');
  const [modoAcceso, setModoAcceso] = useState(leerAccesoBetaGuardado);
  const [codigoBeta, setCodigoBeta] = useState('');
  const [mensajeCodigo, setMensajeCodigo] = useState('');
  const abortRef = useRef(null);

  useEffect(() => {
    let activo = true;
    verificarEstadoPaqueteArca().then((res) => {
      if (activo) setEstado({ ...res, verificando: false });
    });
    return () => {
      activo = false;
      abortRef.current?.abort();
    };
  }, []);

  const iniciarDescarga = async () => {
    if (descargando) return;
    if (!navigator.onLine) {
      setMensaje('Sin internet: puedes entrar en modo ligero o descargar luego con Wi-Fi.');
      return;
    }
    setMensaje('');
    setDescargando(true);
    const controller = new AbortController();
    abortRef.current = controller;

    const res = await descargarPaqueteArca(({
      completados,
      total,
      porcentaje,
      bytesDescargados,
      bytesTotales,
      bytesFaltantes
    }) => {
      setEstado((prev) => ({
        ...prev,
        descargados: completados,
        total,
        porcentaje,
        completo: total > 0 && completados === total,
        bytesDescargados: bytesDescargados ?? prev.bytesDescargados,
        bytesTotales: bytesTotales ?? prev.bytesTotales,
        bytesFaltantes: bytesFaltantes ?? prev.bytesFaltantes
      }));
    }, controller.signal);

    setDescargando(false);
    if (controller.signal.aborted) {
      setMensaje('Descarga pausada. Lo ya guardado se conserva.');
    } else if (res.requiereHttps) {
      setMensaje('En prueba por IP local (HTTP) el navegador bloquea el caché offline. Al subirlo a HTTPS o abrir en localhost funcionará normal.');
    } else if (res.ok) {
      setMensaje('¡Paquete listo! Ya puedes jugar sin conexión.');
    } else {
      setMensaje(`Se guardaron ${res.descargados}/${res.total} gráficos (${res.errores} no disponibles).`);
    }
  };

  const borrarCache = async () => {
    await limpiarPaqueteArca();
    const res = await verificarEstadoPaqueteArca();
    setEstado({ ...res, verificando: false });
    setMensaje('Paquete gráfico borrado del dispositivo.');
  };

  const validarCodigoBeta = (event) => {
    event.preventDefault();
    const codigo = codigoBeta.trim().toUpperCase();
    const accesoSolicitado = codigo === 'JOSHUA8907'
      ? 'completo'
      : codigo === 'LUPISLUPIS11'
        ? 'anticipado'
        : null;

    if (!accesoSolicitado) {
      setMensajeCodigo('El código no es válido. Revísalo e inténtalo de nuevo.');
      return;
    }

    const accesoGuardado = modoAcceso === 'completo' ? 'completo' : accesoSolicitado;
    try {
      localStorage.setItem(LLAVE_ACCESO_BETA_ARCA, accesoGuardado);
    } catch {
      setMensajeCodigo('No se pudo guardar el acceso en este dispositivo. Revisa la configuración de almacenamiento e inténtalo otra vez.');
      return;
    }

    setModoAcceso(accesoGuardado);
    setCodigoBeta('');
    setMensajeCodigo(
      accesoGuardado === 'completo'
        ? 'Acceso completo habilitado y guardado en este dispositivo.'
        : 'Acceso beta anticipado habilitado y guardado en este dispositivo.'
    );
  };

  return (
    <div className="arca-juego fixed inset-0 z-[5000] flex items-center justify-center p-3 overflow-y-auto">
      <div className="w-full max-w-lg flex flex-col items-center">
        {/* Rodillo superior del pergamino */}
        <div className="w-[104%] h-6 rounded-full bg-gradient-to-b from-[#a87243] via-[#7c4d26] to-[#4a2b13] border-2 border-[#2a1508] shadow-lg flex items-center justify-between px-2 z-10">
          <span className="w-3 h-3 rounded-full bg-[#e6b96a] border border-[#3d220d]" />
          <span className="text-[9px] font-black tracking-[0.25em] text-[#fde68a] uppercase">Bitácora del Arca</span>
          <span className="w-3 h-3 rounded-full bg-[#e6b96a] border border-[#3d220d]" />
        </div>

        {/* Cuerpo del pergamino */}
        <div className="w-full -my-2 bg-[#f3e0b5] text-[#3a2210] border-x-4 border-[#6e4624] px-5 py-6 shadow-[0_18px_40px_rgba(0,0,0,0.75)] space-y-4">
          <div className="flex items-center justify-between gap-3 border-b-2 border-dashed border-[#b08952] pb-3">
            <div>
              <h2 className="text-lg sm:text-xl font-black uppercase tracking-wide text-[#4a250a]">
                El Arca de Noé
              </h2>
              <p className="text-xs font-bold text-[#78491e]">
                Modo relajante offline • Opcional en PredicaMap
              </p>
            </div>
            <IlustracionLamparaYJarra />
          </div>

          <div className="text-xs sm:text-sm font-semibold leading-relaxed space-y-2 text-[#472a13]">
            <p>
              Recorre los <strong>3 pisos del Arca</strong>, rescata parejas de animales al cumplir tus metas mensuales y platica con Noé y su familia.
            </p>
            <p>
              En el Piso 3 puedes abrir la <strong>Trivia Bíblica</strong> para ganar Hojas de Olivo y desbloquear nuevas parejas.
            </p>
            <p className="text-[11px] bg-[#e8cfa0] border border-[#b88f54] rounded-lg px-2.5 py-1.5 text-[#5c3514]">
              🔌 Mientras juegas, PredicaMap pausa su conexión a la nube para ahorrar datos y evitar trabas. Al salir se reconecta sola.
            </p>
          </div>

          {/* Bloque de descarga del paquete gráfico extra */}
          <div className="bg-[#e7ce9f] border-2 border-[#9e733c] rounded-xl p-3 space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs font-black text-[#4a250a]">
              <span>📦 Paquete gráfico animado (offline)</span>
              <span className="text-right">
                {estado.verificando
                  ? 'Calculando tamaño...'
                  : `${estado.porcentaje}% · ${estado.bytesTotales ? formatearTamano(estado.bytesTotales) : 'tamaño no disponible'}`}
              </span>
            </div>

            {/* Barra de progreso pixel */}
            <div className="w-full h-4 bg-[#3d2513] border-2 border-[#211208] rounded-md overflow-hidden p-0.5">
              <div
                className="h-full bg-gradient-to-r from-[#22c55e] to-[#84cc16] transition-all duration-200 rounded-sm"
                style={{ width: `${estado.porcentaje}%` }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-[#613917]">
              <span>
                {estado.completo
                  ? `✓ Completo (${estado.descargados}/${estado.total} sprites en dispositivo)`
                  : descargando
                    ? `${formatearTamano(estado.bytesDescargados)} descargados · ${formatearTamano(estado.bytesFaltantes)} faltantes`
                    : `${estado.descargados} de ${estado.total} sprites guardados · ${estado.bytesTotales ? `peso total: ${formatearTamano(estado.bytesTotales)}` : 'calculando peso...'}`}
              </span>
              {estado.descargados > 0 && !descargando && (
                <button
                  type="button"
                  onClick={borrarCache}
                  className="underline text-[#8f2d19] hover:text-[#b91c1c]"
                >
                  Liberar espacio
                </button>
              )}
            </div>

            {mensaje && (
              <p className="text-[11px] font-extrabold text-[#166534] bg-[#dcfce7] border border-[#86efac] rounded-md px-2 py-1">
                {mensaje}
              </p>
            )}

            {!estado.completo && (
              <div className="flex gap-2 pt-1">
                {!descargando ? (
                  <button
                    type="button"
                    onClick={iniciarDescarga}
                    className="flex-1 arca-btn-retro arca-btn-gold rounded-lg py-2 px-3 text-xs font-black uppercase tracking-wide"
                  >
                    ⬇ Descargar paquete gráfico
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => abortRef.current?.abort()}
                    className="flex-1 bg-rose-700 hover:bg-rose-600 text-white border-2 border-rose-950 rounded-lg py-2 px-3 text-xs font-black uppercase"
                  >
                    Pausar descarga ({estado.porcentaje}%)
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="bg-[#e7ce9f] border-2 border-[#9e733c] rounded-xl p-3 space-y-2">
            <h3 className="text-xs font-black text-[#4a250a]">🔑 Código Beta</h3>
            <form onSubmit={validarCodigoBeta} className="flex gap-2">
              <input
                type="text"
                value={codigoBeta}
                onChange={(event) => setCodigoBeta(event.target.value)}
                placeholder="Ingresa tu código"
                aria-label="Código Beta"
                autoComplete="off"
                spellCheck="false"
                className="min-w-0 flex-1 rounded-lg border-2 border-[#9e733c] bg-[#fff5dd] px-2.5 py-2 text-xs font-bold text-[#3a2210] placeholder:text-[#8b6b42] focus:outline-none focus:ring-2 focus:ring-amber-600"
              />
              <button
                type="submit"
                disabled={!codigoBeta.trim()}
                className="arca-btn-retro arca-btn-gold rounded-lg px-3 py-2 text-xs font-black disabled:cursor-not-allowed disabled:opacity-50"
              >
                Código Beta
              </button>
            </form>
            {modoAcceso && (
              <p className="text-[11px] font-bold text-[#166534]">
                {modoAcceso === 'completo'
                  ? 'Acceso completo guardado. Puedes ingresar otro código si tienes uno.'
                  : 'Acceso beta anticipado guardado. Puedes ingresar otro código para actualizarlo.'}
              </p>
            )}
            {mensajeCodigo && (
              <p role="status" className="text-[11px] font-extrabold text-[#5c3514]" aria-live="polite">
                {mensajeCodigo}
              </p>
            )}
          </div>

          {/* Botones principales */}
          <div className="flex flex-col sm:flex-row gap-2 pt-1">
            <button
              type="button"
              disabled={descargando || !modoAcceso}
              onClick={() => alEntrar?.(modoAcceso)}
              className="flex-1 arca-btn-retro arca-btn-emerald rounded-xl py-2.5 px-4 text-xs sm:text-sm font-black uppercase tracking-wider disabled:cursor-not-allowed disabled:opacity-50"
            >
              {modoAcceso ? '⛵ Entrar al Arca' : '⛵ Entrar al Arca — Próximamente'}
            </button>
            <button
              type="button"
              onClick={alCerrar}
              className="sm:w-auto arca-btn-retro rounded-xl py-2.5 px-4 text-xs font-extrabold text-amber-100 uppercase"
            >
              Volver al Mapa
            </button>
          </div>
        </div>

        {/* Rodillo inferior del pergamino */}
        <div className="w-[104%] h-6 rounded-full bg-gradient-to-b from-[#a87243] via-[#7c4d26] to-[#4a2b13] border-2 border-[#2a1508] shadow-lg flex items-center justify-between px-2 z-10">
          <span className="w-3 h-3 rounded-full bg-[#e6b96a] border border-[#3d220d]" />
          <span className="w-3 h-3 rounded-full bg-[#e6b96a] border border-[#3d220d]" />
        </div>
      </div>
    </div>
  );
}