// src/componentes/VistaCroquis.jsx
import React, { useState, useEffect, useRef } from 'react';
import {
  X, Download, Upload, Link2, Trash2, ZoomIn, ZoomOut,
  RotateCcw, CheckCircle2, Settings2, Image as ImageIcon, RefreshCw
} from 'lucide-react';
import { useAlertas } from '../context/ContextoAlertas';
import {
  obtenerCroquisLocal,
  guardarCroquisLocal,
  eliminarCroquisLocal,
  descargarYGuardarCroquis,
  subirCroquisACloudinary,
  normalizarUrlCroquis,
  esUrlGoogleDrive,
  obtenerUrlRespaldoDrive
} from '../utilidades/croquisStorage';

export default function VistaCroquis({
  territorio,
  puedeEditar = false,
  alGuardarCroquis,
  alCerrar
}) {
  const { mostrarAlerta, mostrarConfirmacion } = useAlertas();

  const [verificandoLocal, setVerificandoLocal] = useState(true);
  const [srcImagen, setSrcImagen] = useState(null);
  const [esOfflineGuardado, setEsOfflineGuardado] = useState(false);
  const [modoDriveOnline, setModoDriveOnline] = useState(false);
  const [errorCargaImg, setErrorCargaImg] = useState(false);
  const [descargando, setDescargando] = useState(false);

  const [panelAdminAbierto, setPanelAdminAbierto] = useState(false);
  const [pestanaAdmin, setPestanaAdmin] = useState('subir');
  const [linkInput, setLinkInput] = useState('');
  const [subiendo, setSubiendo] = useState(false);

  // Controles de zoom y arrastre
  const [escala, setEscala] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const objectUrlRef = useRef(null);
  const gestoRef = useRef({
    arrastrando: false,
    inicioX: 0,
    inicioY: 0,
    posX: 0,
    posY: 0,
    distanciaPinch: 0,
    escalaPinch: 1,
    ultimoTap: 0
  });

  const urlCroquis = territorio?.croquis_url || '';
  const esDrive = esUrlGoogleDrive(urlCroquis);

  const limpiarObjectUrl = () => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  };

  const resetearVista = () => {
    setEscala(1);
    setPos({ x: 0, y: 0 });
  };

  useEffect(() => {
    let cancelado = false;
    limpiarObjectUrl();
    setSrcImagen(null);
    setEsOfflineGuardado(false);
    setModoDriveOnline(false);
    setErrorCargaImg(false);
    resetearVista();
    setLinkInput(urlCroquis || '');

    if (!territorio?.id || !urlCroquis) {
      setVerificandoLocal(false);
      if (puedeEditar && !urlCroquis) setPanelAdminAbierto(true);
      return;
    }

    const cargarDesdeCache = async () => {
      setVerificandoLocal(true);
      const local = await obtenerCroquisLocal(territorio.id, urlCroquis);
      if (cancelado) return;

      if (local?.blob) {
        const objUrl = URL.createObjectURL(local.blob);
        objectUrlRef.current = objUrl;
        setSrcImagen(objUrl);
        setEsOfflineGuardado(true);
      }
      setVerificandoLocal(false);
    };

    cargarDesdeCache();
    return () => {
      cancelado = true;
      limpiarObjectUrl();
    };
  }, [territorio?.id, urlCroquis, puedeEditar]);

  const manejarDescargarMostrar = async () => {
    if (!urlCroquis) return;
    if (!navigator.onLine) {
      mostrarAlerta('Sin conexión', 'Necesitas internet para descargar este croquis por primera vez.', 'warning');
      return;
    }

    setDescargando(true);
    setErrorCargaImg(false);
    try {
      const blob = await descargarYGuardarCroquis(territorio.id, urlCroquis);
      limpiarObjectUrl();
      const objUrl = URL.createObjectURL(blob);
      objectUrlRef.current = objUrl;
      setSrcImagen(objUrl);
      setEsOfflineGuardado(true);
      setModoDriveOnline(false);
      resetearVista();
    } catch (err) {
      if (err?.codigo === 'CORS_DRIVE') {
        setSrcImagen(normalizarUrlCroquis(urlCroquis));
        setModoDriveOnline(true);
        setEsOfflineGuardado(false);
        resetearVista();
      } else {
        mostrarAlerta('Error al cargar', err.message || 'No se pudo obtener el croquis.', 'danger');
      }
    } finally {
      setDescargando(false);
    }
  };

  const manejarErrorImagen = () => {
    if (modoDriveOnline && srcImagen && !srcImagen.includes('drive.google.com/thumbnail')) {
      const respaldo = obtenerUrlRespaldoDrive(urlCroquis);
      if (respaldo) {
        setSrcImagen(respaldo);
        return;
      }
    }
    setErrorCargaImg(true);
  };

  const manejarBorrarCacheLocal = async () => {
    await eliminarCroquisLocal(territorio.id);
    limpiarObjectUrl();
    setSrcImagen(null);
    setEsOfflineGuardado(false);
    resetearVista();
  };

  const manejarSubirArchivo = async (e) => {
    const archivo = e.target.files?.[0];
    e.target.value = '';
    if (!archivo) return;
    if (!archivo.type.startsWith('image/')) {
      mostrarAlerta('Archivo inválido', 'Selecciona una imagen (JPG, PNG o WebP).', 'warning');
      return;
    }

    setSubiendo(true);
    try {
      const { secureUrl, blobComprimido } = await subirCroquisACloudinary(archivo);
      const ok = await alGuardarCroquis(territorio.id, secureUrl);
      if (!ok) return;

      await guardarCroquisLocal(territorio.id, secureUrl, blobComprimido);
      limpiarObjectUrl();
      const objUrl = URL.createObjectURL(blobComprimido);
      objectUrlRef.current = objUrl;
      setSrcImagen(objUrl);
      setEsOfflineGuardado(true);
      setModoDriveOnline(false);
      setPanelAdminAbierto(false);
      resetearVista();
    } catch (err) {
      mostrarAlerta('Error al subir', err.message || 'No se pudo guardar el croquis.', 'danger');
    } finally {
      setSubiendo(false);
    }
  };

  const manejarGuardarLink = async (e) => {
    e.preventDefault();
    const normalizada = normalizarUrlCroquis(linkInput);
    if (!normalizada || !/^https?:\/\//i.test(normalizada)) {
      mostrarAlerta('Enlace inválido', 'Pega un enlace válido que empiece con https://', 'warning');
      return;
    }

    setSubiendo(true);
    try {
      const ok = await alGuardarCroquis(territorio.id, normalizada);
      if (!ok) return;
      await eliminarCroquisLocal(territorio.id);
      limpiarObjectUrl();
      setSrcImagen(null);
      setEsOfflineGuardado(false);
      setPanelAdminAbierto(false);
    } catch (err) {
      mostrarAlerta('Error', err.message || 'No se pudo guardar el enlace.', 'danger');
    } finally {
      setSubiendo(false);
    }
  };

  const manejarQuitarCroquis = async () => {
    const confirmado = await mostrarConfirmacion(
      'Quitar Croquis',
      `¿Deseas desvincular el croquis del territorio "${territorio.nombre}"?`,
      'danger',
      'Sí, quitar'
    );
    if (!confirmado) return;

    setSubiendo(true);
    try {
      const ok = await alGuardarCroquis(territorio.id, null);
      if (!ok) return;
      await eliminarCroquisLocal(territorio.id);
      limpiarObjectUrl();
      setSrcImagen(null);
      setEsOfflineGuardado(false);
      setLinkInput('');
    } finally {
      setSubiendo(false);
    }
  };

  // Gestos táctiles (pinch + arrastre + doble toque)
  const manejarTouchStart = (e) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      gestoRef.current.distanciaPinch = Math.hypot(dx, dy);
      gestoRef.current.escalaPinch = escala;
      gestoRef.current.arrastrando = false;
    } else if (e.touches.length === 1) {
      const ahora = Date.now();
      if (ahora - gestoRef.current.ultimoTap < 280) {
        if (escala > 1) resetearVista();
        else setEscala(2.5);
        gestoRef.current.ultimoTap = 0;
        return;
      }
      gestoRef.current.ultimoTap = ahora;
      if (escala > 1) {
        gestoRef.current.arrastrando = true;
        gestoRef.current.inicioX = e.touches[0].clientX;
        gestoRef.current.inicioY = e.touches[0].clientY;
        gestoRef.current.posX = pos.x;
        gestoRef.current.posY = pos.y;
      }
    }
  };

  const manejarTouchMove = (e) => {
    if (e.touches.length === 2 && gestoRef.current.distanciaPinch > 0) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const nuevaEscala = Math.min(
        4,
        Math.max(1, gestoRef.current.escalaPinch * (Math.hypot(dx, dy) / gestoRef.current.distanciaPinch))
      );
      setEscala(nuevaEscala);
      if (nuevaEscala === 1) setPos({ x: 0, y: 0 });
    } else if (e.touches.length === 1 && gestoRef.current.arrastrando && escala > 1) {
      setPos({
        x: gestoRef.current.posX + (e.touches[0].clientX - gestoRef.current.inicioX),
        y: gestoRef.current.posY + (e.touches[0].clientY - gestoRef.current.inicioY)
      });
    }
  };

  const manejarTouchEnd = () => {
    gestoRef.current.arrastrando = false;
    gestoRef.current.distanciaPinch = 0;
  };

  const manejarMouseDown = (e) => {
    if (escala <= 1) return;
    e.preventDefault();
    gestoRef.current.arrastrando = true;
    gestoRef.current.inicioX = e.clientX;
    gestoRef.current.inicioY = e.clientY;
    gestoRef.current.posX = pos.x;
    gestoRef.current.posY = pos.y;
  };

  const manejarMouseMove = (e) => {
    if (!gestoRef.current.arrastrando || escala <= 1) return;
    setPos({
      x: gestoRef.current.posX + (e.clientX - gestoRef.current.inicioX),
      y: gestoRef.current.posY + (e.clientY - gestoRef.current.inicioY)
    });
  };

  const manejarMouseUp = () => {
    gestoRef.current.arrastrando = false;
  };

  const cambiarZoom = (delta) => {
    setEscala((prev) => {
      const next = Math.min(4, Math.max(1, Number((prev + delta).toFixed(2))));
      if (next === 1) setPos({ x: 0, y: 0 });
      return next;
    });
  };

  if (!territorio) return null;

  return (
    <div className="fixed inset-0 z-[5000] bg-slate-950 text-white flex flex-col animate-in fade-in duration-200">
      {/* Cabecera */}
      <header className="px-4 py-3 bg-slate-900/95 border-b border-slate-800 flex items-center justify-between gap-2 shrink-0">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-400">Croquis del Territorio</p>
          <h2 className="font-bold text-base truncate flex items-center gap-2">
            <span>{territorio.nombre}</span>
            {esOfflineGuardado && (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                <CheckCircle2 size={11} /> Offline
              </span>
            )}
            {modoDriveOnline && (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/30">
                Drive en línea
              </span>
            )}
          </h2>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {puedeEditar && (
            <button
              onClick={() => setPanelAdminAbierto((v) => !v)}
              className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors border ${
                panelAdminAbierto
                  ? 'bg-indigo-600 text-white border-indigo-500'
                  : 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
              }`}
            >
              <Settings2 size={15} />
              <span className="hidden sm:inline">Administrar</span>
            </button>
          )}
          <button
            onClick={alCerrar}
            className="p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white hover:bg-rose-600/80 transition-colors"
            title="Cerrar"
          >
            <X size={20} />
          </button>
        </div>
      </header>

      {/* Panel de Administración (solo Admin / Admin Mayor) */}
      {puedeEditar && panelAdminAbierto && (
        <div className="bg-slate-900 border-b border-slate-800 p-4 shrink-0">
          <div className="max-w-lg mx-auto space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPestanaAdmin('subir')}
                className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition-colors ${
                  pestanaAdmin === 'subir'
                    ? 'bg-indigo-600 text-white border-indigo-500'
                    : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200'
                }`}
              >
                <Upload size={14} /> Subir Imagen (Offline)
              </button>
              <button
                type="button"
                onClick={() => setPestanaAdmin('link')}
                className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition-colors ${
                  pestanaAdmin === 'link'
                    ? 'bg-indigo-600 text-white border-indigo-500'
                    : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200'
                }`}
              >
                <Link2 size={14} /> Link Google Drive
              </button>
            </div>

            {pestanaAdmin === 'subir' ? (
              <label className="w-full py-4 px-4 rounded-2xl border-2 border-dashed border-indigo-500/50 bg-indigo-950/20 hover:bg-indigo-950/40 transition-colors flex flex-col items-center justify-center gap-1.5 cursor-pointer text-center">
                <Upload size={22} className="text-indigo-400" />
                <span className="text-xs font-bold text-slate-100">
                  {subiendo ? 'Comprimiendo y subiendo...' : 'Seleccionar imagen de galería o PC'}
                </span>
                <span className="text-[10px] text-slate-400">
                  Se comprime automáticamente a WebP para ahorrar espacio y abrir sin internet.
                </span>
                <input
                  type="file"
                  accept="image/*"
                  disabled={subiendo}
                  onChange={manejarSubirArchivo}
                  className="hidden"
                />
              </label>
            ) : (
              <form onSubmit={manejarGuardarLink} className="space-y-2">
                <input
                  type="url"
                  value={linkInput}
                  onChange={(e) => setLinkInput(e.target.value)}
                  placeholder="https://drive.google.com/file/d/..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                  required
                />
                <p className="text-[10px] text-slate-400">
                  En Google Drive comparte el archivo como &quot;Cualquier persona con el enlace&quot; (Lector).
                </p>
                <button
                  type="submit"
                  disabled={subiendo}
                  className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl transition-colors"
                >
                  {subiendo ? 'Guardando...' : 'Guardar Enlace'}
                </button>
              </form>
            )}

            {urlCroquis && (
              <button
                type="button"
                disabled={subiendo}
                onClick={manejarQuitarCroquis}
                className="w-full py-2 bg-rose-950/40 hover:bg-rose-900/50 text-rose-400 border border-rose-800/60 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
              >
                <Trash2 size={14} /> Quitar croquis de este territorio
              </button>
            )}
          </div>
        </div>
      )}

      {/* Área principal del visor */}
      <main className="flex-1 relative overflow-hidden flex items-center justify-center select-none">
        {verificandoLocal ? (
          <p className="text-xs font-bold text-slate-400 animate-pulse">Revisando memoria del dispositivo...</p>
        ) : !urlCroquis ? (
          <div className="text-center px-6 max-w-sm space-y-2">
            <ImageIcon size={40} className="mx-auto text-slate-600" />
            <p className="text-sm font-bold text-slate-300">Este territorio aún no tiene croquis</p>
            <p className="text-xs text-slate-500">
              {puedeEditar
                ? 'Usa el panel superior para subir una imagen o vincular un enlace de Google Drive.'
                : 'Un administrador puede agregar un croquis actualizado para esta zona.'}
            </p>
          </div>
        ) : !srcImagen ? (
          <div className="text-center px-6 max-w-sm space-y-4">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center">
              <Download size={28} className="text-indigo-400" />
            </div>
            <div className="space-y-1">
              <h3 className="font-bold text-base text-slate-100">Croquis disponible</h3>
              <p className="text-xs text-slate-400">
                {esDrive
                  ? 'Este croquis está vinculado desde Google Drive.'
                  : 'Descárgalo una sola vez y quedará guardado en tu dispositivo para verlo sin internet.'}
              </p>
            </div>
            <button
              onClick={manejarDescargarMostrar}
              disabled={descargando}
              className="w-full py-3.5 px-5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white font-bold text-sm rounded-2xl shadow-lg shadow-indigo-600/30 flex items-center justify-center gap-2 transition-all active:scale-95"
            >
              {descargando ? (
                <>
                  <RefreshCw size={18} className="animate-spin" /> Descargando...
                </>
              ) : (
                <>
                  <Download size={18} /> {esDrive ? 'Abrir Croquis' : 'Descargar y Ver Croquis'}
                </>
              )}
            </button>
          </div>
        ) : errorCargaImg ? (
          <div className="text-center px-6 max-w-sm space-y-3">
            <p className="text-sm font-bold text-rose-400">No se pudo mostrar la imagen</p>
            <p className="text-xs text-slate-400">
              Verifica tu conexión o que el archivo en Google Drive tenga permiso público de lectura.
            </p>
            <button
              onClick={manejarDescargarMostrar}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded-xl text-xs font-bold"
            >
              Reintentar
            </button>
          </div>
        ) : (
          <div
            className={`w-full h-full flex items-center justify-center touch-none ${
              escala > 1 ? 'cursor-grab active:cursor-grabbing' : 'cursor-zoom-in'
            }`}
            onTouchStart={manejarTouchStart}
            onTouchMove={manejarTouchMove}
            onTouchEnd={manejarTouchEnd}
            onMouseDown={manejarMouseDown}
            onMouseMove={manejarMouseMove}
            onMouseUp={manejarMouseUp}
            onMouseLeave={manejarMouseUp}
            onDoubleClick={() => (escala > 1 ? resetearVista() : setEscala(2.5))}
            onWheel={(e) => cambiarZoom(e.deltaY < 0 ? 0.35 : -0.35)}
          >
            <img
              src={srcImagen}
              alt={`Croquis ${territorio.nombre}`}
              onError={manejarErrorImagen}
              draggable={false}
              style={{
                transform: `translate(${pos.x}px, ${pos.y}px) scale(${escala})`,
                transition: gestoRef.current.arrastrando ? 'none' : 'transform 120ms ease-out'
              }}
              className="max-w-full max-h-full object-contain select-none"
            />
          </div>
        )}
      </main>

      {/* Barra inferior de controles (cuando hay imagen visible) */}
      {srcImagen && !errorCargaImg && (
        <footer className="px-4 py-3 bg-slate-900/95 border-t border-slate-800 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => cambiarZoom(-0.5)}
              disabled={escala <= 1}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40"
              title="Alejar"
            >
              <ZoomOut size={18} />
            </button>
            <span className="text-xs font-bold text-slate-300 w-12 text-center">
              {Math.round(escala * 100)}%
            </span>
            <button
              onClick={() => cambiarZoom(0.5)}
              disabled={escala >= 4}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40"
              title="Acercar"
            >
              <ZoomIn size={18} />
            </button>
            <button
              onClick={resetearVista}
              disabled={escala === 1 && pos.x === 0 && pos.y === 0}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40"
              title="Restablecer vista"
            >
              <RotateCcw size={16} />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={manejarDescargarMostrar}
              disabled={descargando}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5"
              title="Volver a descargar"
            >
              <RefreshCw size={14} className={descargando ? 'animate-spin' : ''} />
              <span className="hidden sm:inline">Actualizar</span>
            </button>

            {esOfflineGuardado && (
              <button
                onClick={manejarBorrarCacheLocal}
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-rose-900/60 text-xs font-bold text-slate-300 hover:text-rose-300 flex items-center gap-1.5"
                title="Liberar espacio en este dispositivo"
              >
                <Trash2 size={14} />
                <span className="hidden sm:inline">Quitar local</span>
              </button>
            )}
          </div>
        </footer>
      )}
    </div>
  );
}