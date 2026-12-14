// src/componentes/VistaArca.jsx
import { useState, useRef, useEffect, useMemo } from 'react';
import { X, Users, FlaskConical, RefreshCw, Gamepad2, Hand } from 'lucide-react';
import { LISTA_ANIMALES } from '../utilidades/animalitos';
import { PISOS_INFO, SPRITE_SIZE } from '../juego/mapaArca';
import MotorJuego from '../juego/MotorJuego';
import VistaTamagotchi from '../juego/tamagotchi/VistaTamagotchi';
import ControlesMoviles from '../juego/ControlesMoviles';
import useProgresoTrivia from '../juego/trivia/useProgresoTrivia';
import ModalTriviaArca from '../juego/trivia/ModalTriviaArca';
import usePausaSupabaseArca from '../juego/usePausaSupabaseArca';
import ModalBienvenidaArca from '../juego/ModalBienvenidaArca';
import CuadroDialogoArca from '../juego/CuadroDialogoArca';

const LLAVE_MODO_CONTROLES = 'predicamap_arca_controles';

export default function VistaArca({ animalesDesbloqueados = [], alCerrar, alReconectarMapa }) {
  usePausaSupabaseArca(alReconectarMapa);

  const motorRef = useRef(null);
  const assetsRef = useRef(null);
  const dialogoRef = useRef(null);
  const progresoTrivia = useProgresoTrivia();

  const [mostrandoBienvenida, setMostrandoBienvenida] = useState(true);
  const [modoAcceso, setModoAcceso] = useState(null);
  const [modoControles, setModoControles] = useState(() => {
    try {
      return localStorage.getItem(LLAVE_MODO_CONTROLES) || 'tacto';
    } catch {
      return 'tacto';
    }
  });

  // Switch de Modo Prueba para desarrollo (no modifica IndexedDB/Supabase)
  const [modoPrueba, setModoPrueba] = useState(true);
  const [pruebaIds, setPruebaIds] = useState(() => LISTA_ANIMALES.map((a) => a.id));

  const [pisoActual, setPisoActual] = useState(1);
  const [labelZoom, setLabelZoom] = useState('Lejos');
  const [audioActivo, setAudioActivo] = useState(false);
  const [cargaNoe, setCargaNoe] = useState(null);
  const [personajeActivo, setPersonajeActivo] = useState({ id: 'noe', nombre: 'Noé', icono: '🧔' });
  const [dialogo, setDialogo] = useState(null);
  const [toast, setToast] = useState('');
  const [etiquetaAccion, setEtiquetaAccion] = useState('');
  const [familiaEstado, setFamiliaEstado] = useState([]);
  const [mostrarFamilia, setMostrarFamilia] = useState(false);

  // Modales
  const [mostrarColeccion, setMostrarColeccion] = useState(false);
  const [mostrarTrivia, setMostrarTrivia] = useState(false);
  const [mostrarTamagotchi, setMostrarTamagotchi] = useState(false);
  const [especieTamagotchi, setEspecieTamagotchi] = useState(null);
  const [filtroColeccion, setFiltroColeccion] = useState(0);
  const [mostrarInspector, setMostrarInspector] = useState(false);
  const [inspectorEspecie, setInspectorEspecie] = useState('zorros');
  const [inspectorGenero, setInspectorGenero] = useState('M');
  const [inspectorRow, setInspectorRow] = useState(0);
  const [inspectorFrame, setInspectorFrame] = useState(0);
  const [inspectorPlay, setInspectorPlay] = useState(true);

  const canvasSheetRef = useRef(null);
  const canvasPreviewRef = useRef(null);
  const toastTimerRef = useRef(null);

  const idsReales = useMemo(() => {
    const combinados = new Set([
      ...animalesDesbloqueados.map((a) => a.id),
      ...progresoTrivia.animalesDesbloqueadosPorTrivia
    ]);
    return [...combinados];
  }, [animalesDesbloqueados, progresoTrivia.animalesDesbloqueadosPorTrivia]);
  const esBetaAnticipada = modoAcceso === 'anticipado';
  const modoPruebaActivo = modoPrueba && !esBetaAnticipada;
  const desbloqueadosActivos = useMemo(() => {
    if (esBetaAnticipada) {
      return [...new Set([
        'tortugas',
        'pandas',
        'koalas',
        ...progresoTrivia.animalesDesbloqueadosPorTrivia
      ])];
    }
    return modoPruebaActivo ? pruebaIds : idsReales;
  }, [esBetaAnticipada, modoPruebaActivo, pruebaIds, idsReales, progresoTrivia.animalesDesbloqueadosPorTrivia]);
  const desbloqueadosSet = useMemo(() => new Set(desbloqueadosActivos), [desbloqueadosActivos]);
  const familiaresVisiblesIds = useMemo(() => {
    if (!esBetaAnticipada) return null;
    const visibles = ['noe', 'esposa_noe'];
    const canjes = progresoTrivia.recompensasIds.length;
    if (canjes >= 1) visibles.push('sem', 'esposa_sem');
    if (canjes >= 2) visibles.push('cam', 'esposa_cam');
    if (canjes >= 3) visibles.push('jafet', 'esposa_jafet');
    return visibles;
  }, [esBetaAnticipada, progresoTrivia.recompensasIds.length]);

  const mostrarToastTemp = (texto) => {
    setToast(texto);
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(''), 3200);
  };

  const alternarModoControles = () => {
    setModoControles((prev) => {
      const siguiente = prev === 'tacto' ? 'botones' : 'tacto';
      try { localStorage.setItem(LLAVE_MODO_CONTROLES, siguiente); } catch { /* noop */ }
      mostrarToastTemp(siguiente === 'tacto' ? '👆 Modo Tacto: toca el piso para caminar' : '🕹️ Controles en pantalla activados');
      return siguiente;
    });
  };

  const abrirDialogo = (nuevoDialogo) => {
    setDialogo(nuevoDialogo);
  };

  const cerrarDialogo = () => {
    setDialogo(null);
    motorRef.current?.cerrarDialogoInterno();
  };

  const abrirTamagotchi = (especieId = null) => {
    setEspecieTamagotchi(especieId);
    setMostrarTamagotchi(true);
    cerrarDialogo();
  };

  const elegirTemaCharla = (tema) => {
    setDialogo((prev) => (prev ? { ...prev, texto: tema.respuesta, desdeTema: true } : prev));
    motorRef.current?.reproducirPop?.();
  };

  const cambiarAPersonaje = (id = null) => {
    motorRef.current?.cambiarPersonaje(id);
    setMostrarFamilia(false);
  };

  useEffect(() => () => clearTimeout(toastTimerRef.current), []);

  // Soporte tecla Escape para cerrar sub-modales antes de salir del Arca
  useEffect(() => {
    const onEsc = (e) => {
      if (e.key !== 'Escape') return;
      if (mostrarInspector) setMostrarInspector(false);
      else if (mostrarTrivia) setMostrarTrivia(false);
      else if (mostrarColeccion) setMostrarColeccion(false);
      else if (mostrarTamagotchi) setMostrarTamagotchi(false);
      else if (mostrarFamilia) setMostrarFamilia(false);
      else if (dialogo) cerrarDialogo();
      else alCerrar?.();
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [mostrarInspector, mostrarTrivia, mostrarColeccion, mostrarTamagotchi, mostrarFamilia, dialogo, alCerrar]);

  // Animación del Inspector de Sprite Sheet (3x4)
  useEffect(() => {
    if (!mostrarInspector || !inspectorPlay) return undefined;
    const id = setInterval(() => setInspectorFrame((f) => (f + 1) % 4), 240);
    return () => clearInterval(id);
  }, [mostrarInspector, inspectorPlay]);

  useEffect(() => {
    if (!mostrarInspector || !assetsRef.current) return;
    const sheet = assetsRef.current.animales[inspectorEspecie]?.[inspectorGenero];
    if (!sheet) return;

    const c = canvasSheetRef.current;
    const cp = canvasPreviewRef.current;
    if (c) {
      const g = c.getContext('2d');
      g.imageSmoothingEnabled = false;
      g.clearRect(0, 0, c.width, c.height);
      g.drawImage(sheet, 0, 0, 128, 96, 0, 0, 384, 288);
      g.strokeStyle = 'rgba(255,255,255,0.14)';
      g.lineWidth = 1;
      for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(i * 96, 0); g.lineTo(i * 96, 288); g.stroke(); }
      for (let j = 1; j < 3; j++) { g.beginPath(); g.moveTo(0, j * 96); g.lineTo(384, j * 96); g.stroke(); }
      g.strokeStyle = '#fde047';
      g.lineWidth = 2;
      g.strokeRect(inspectorFrame * 96 + 1, inspectorRow * 96 + 1, 94, 94);
    }
    if (cp) {
      const gp = cp.getContext('2d');
      gp.imageSmoothingEnabled = false;
      gp.clearRect(0, 0, cp.width, cp.height);
      gp.drawImage(sheet, inspectorFrame * SPRITE_SIZE, inspectorRow * SPRITE_SIZE, SPRITE_SIZE, SPRITE_SIZE, 0, 0, 128, 128);
    }
  }, [mostrarInspector, inspectorEspecie, inspectorGenero, inspectorRow, inspectorFrame]);

  if (mostrandoBienvenida) {
    return (
      <ModalBienvenidaArca
        alEntrar={(acceso) => {
          setModoAcceso(acceso);
          setPisoActual(acceso === 'anticipado' ? 2 : 1);
          setPersonajeActivo(acceso === 'anticipado'
            ? { id: 'esposa_noe', nombre: 'Esposa de Noé', icono: '👩' }
            : { id: 'noe', nombre: 'Noé', icono: '🧔' });
          setMostrandoBienvenida(false);
        }}
        alCerrar={alCerrar}
      />
    );
  }

  const alternarAnimalPrueba = (id) => {
    setPruebaIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const listaFiltrada = filtroColeccion === 0
    ? LISTA_ANIMALES
    : LISTA_ANIMALES.filter((a) => a.piso === filtroColeccion);

  return (
    <div className="arca-juego fixed inset-0 z-[5000] flex flex-col items-center justify-between gap-1.5 p-1.5 sm:p-2.5 overflow-hidden">
      {/* BARRA SUPERIOR */}
      <header className="w-full max-w-6xl bg-[#22160f]/95 backdrop-blur-md border-2 border-[#6e492e] rounded-xl px-2.5 py-1.5 shadow-xl flex flex-wrap items-center justify-between gap-1.5 shrink-0">
        {/* Izquierda: Botón X rojo + Barquito + Título */}
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={alCerrar}
            className="bg-rose-600 hover:bg-rose-500 border-2 border-rose-900 rounded-lg p-1.5 text-white shadow active:scale-95 shrink-0"
            aria-label="Cerrar El Arca"
            title="Volver al mapa"
          >
            <X size={16} strokeWidth={3} />
          </button>
          <div className="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-400/50 flex items-center justify-center text-base shrink-0">⛵</div>
          <div className="min-w-0">
            <h1 className="text-[11px] sm:text-xs font-black text-amber-300 tracking-wider uppercase leading-tight truncate">EL ARCA DE NOÉ</h1>
            <p className="text-[10px] sm:text-[11px] text-amber-100/75 font-semibold truncate">{PISOS_INFO[pisoActual]}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Pisos */}
          <div className="flex items-center bg-[#140d08] p-0.5 rounded-lg border border-[#5c3c25] gap-0.5">
            {[1, 2, 3].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => motorRef.current?.cambiarPiso(n)}
                className={`arca-btn-retro rounded-md px-2 py-1 text-[11px] font-extrabold ${pisoActual === n ? 'arca-active-tab' : 'text-amber-100'}`}
              >
                P{n}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => cambiarAPersonaje()}
            className="arca-btn-retro rounded-lg px-2 py-1 text-[11px] font-extrabold text-amber-200 flex items-center gap-1"
            title="Cambiar personaje jugable (Tab)"
          >
            <span>{personajeActivo.icono}</span>
            <span className="hidden md:inline max-w-[92px] truncate">{personajeActivo.nombre}</span>
            <RefreshCw size={11} className="text-amber-300" />
          </button>

          <button type="button" onClick={() => motorRef.current?.llamarTodosAComer()} className="arca-btn-retro arca-btn-emerald rounded-lg px-2 py-1 text-[11px] font-extrabold flex items-center gap-1">
            <span>🔔</span>
            <span className="hidden md:inline">Llamar a Comer</span>
            <span className="md:hidden">Comer</span>
          </button>

          <button type="button" onClick={() => motorRef.current?.siguienteZoom()} className="arca-btn-retro rounded-lg px-2 py-1 text-[11px] font-bold text-sky-200 flex items-center gap-1">
            <span>🔍</span>
            <span>{labelZoom}</span>
          </button>

          <button
            type="button"
            onClick={alternarModoControles}
            className={`arca-btn-retro rounded-lg px-2 py-1 text-[11px] font-bold flex items-center gap-1 ${modoControles === 'botones' ? 'arca-active-tab' : 'text-amber-100'}`}
            title={modoControles === 'tacto' ? 'Cambiar a botones en pantalla' : 'Cambiar a solo tacto'}
          >
            {modoControles === 'tacto' ? <Hand size={13} /> : <Gamepad2 size={13} />}
            <span className="hidden sm:inline">{modoControles === 'tacto' ? 'Tacto' : 'Botones'}</span>
          </button>

          <button type="button" onClick={() => setAudioActivo(motorRef.current?.alternarAudio() || false)} className="arca-btn-retro rounded-lg px-2 py-1 text-[11px] font-bold text-amber-200" title="Audio">
            {audioActivo ? '🔊' : '🔇'}
          </button>

          <button
            type="button"
            onClick={() => setMostrarFamilia((v) => !v)}
            className={`arca-btn-retro rounded-lg px-2 py-1 text-[11px] font-bold flex items-center gap-1 ${mostrarFamilia ? 'arca-active-tab' : 'text-sky-200'}`}
            title="Estado de la familia y cambiar personaje"
          >
            <Users size={13} />
            <span className="hidden sm:inline">Familia</span>
          </button>

          {!esBetaAnticipada && (
            <button
              type="button"
              onClick={() => {
                const siguiente = !modoPrueba;
                setModoPrueba(siguiente);
                mostrarToastTemp(siguiente ? '🧪 Modo Prueba activado (no altera tus horas)' : '✅ Conectado a tus metas reales');
              }}
              className={`arca-btn-retro rounded-lg px-2 py-1 text-[11px] font-bold flex items-center gap-1 ${modoPrueba ? 'arca-active-tab' : 'text-amber-200/80'}`}
              title="Modo de prueba"
            >
              <FlaskConical size={13} />
              <span className="hidden lg:inline">{modoPrueba ? 'Prueba ON' : 'Prueba'}</span>
            </button>
          )}

          <button type="button" onClick={() => setMostrarColeccion(true)} className="arca-btn-retro arca-btn-gold rounded-lg px-2.5 py-1 text-[11px] font-extrabold flex items-center gap-1">
            <span>🐾</span>
            <span>{desbloqueadosActivos.length}/{LISTA_ANIMALES.length}</span>
          </button>

          <button
            type="button"
            onClick={() => setMostrarTrivia(true)}
            className="arca-btn-retro rounded-lg px-2 py-1 text-[11px] font-extrabold text-emerald-300 flex items-center gap-1"
            title="Trivia Bíblica"
          >
            <span>📜</span>
            <span className="hidden sm:inline">Trivia</span>
            <span>🌿{progresoTrivia.hojasOlivo}</span>
          </button>

          <button
            type="button"
            onClick={() => abrirTamagotchi('pandas')}
            className="arca-btn-retro rounded-lg px-2 py-1 text-[11px] font-extrabold text-rose-300 flex items-center gap-1"
            title="Cuidar compañero de cerca"
          >
            <span>🐼</span>
            <span className="hidden sm:inline">Cuidar</span>
          </button>

          <button
            type="button"
            onClick={() => setMostrandoBienvenida(true)}
            className="arca-btn-retro rounded-lg px-2 py-1 text-[11px] font-bold text-amber-200"
            title="Paquete offline e información"
          >
            📦
          </button>
        </div>
      </header>

      {/* LIENZO PRINCIPAL */}
      <main className="w-full max-w-6xl flex-1 min-h-0 flex flex-col items-center justify-center gap-1">
        <div className="arca-arcade-frame rounded-2xl p-1 w-full h-full max-h-full relative overflow-hidden flex items-center justify-center">
          <div className="relative w-full h-full bg-[#140d08] rounded-xl overflow-hidden">
            <MotorJuego
              controlRef={motorRef}
              desbloqueadosIds={desbloqueadosActivos}
              pisoInicial={esBetaAnticipada ? 2 : 1}
              personajeInicial={esBetaAnticipada ? 'esposa_noe' : 'noe'}
              incluirNoeNpc={esBetaAnticipada}
              familiaresVisiblesIds={familiaresVisiblesIds}
              modalBloqueante={mostrarColeccion || mostrarInspector || mostrarTrivia || mostrarTamagotchi}
              alCambiarPiso={setPisoActual}
              alCambiarZoom={setLabelZoom}
              alCambiarCarga={setCargaNoe}
              alCambiarPersonaje={setPersonajeActivo}
              alMostrarDialogo={abrirDialogo}
              alAvanzarDialogo={() => dialogoRef.current?.avanzarOCerrar()}
              alCerrarDialogo={() => setDialogo(null)}
              alMostrarToast={mostrarToastTemp}
              alAbrirColeccion={() => setMostrarColeccion(true)}
              alAbrirBitacora={() => setMostrarTrivia(true)}
              alActualizarFamilia={setFamiliaEstado}
              alCambiarObjetivo={setEtiquetaAccion}
              alAssetsListos={(a) => { assetsRef.current = a; }}
            />

            {/* Botón flotante de Acción en modo Tacto (esquina inferior izquierda, contraparte del minimapa) */}
            {modoControles === 'tacto' && !dialogo && (
              <div className="absolute bottom-2.5 left-2.5 z-10 flex items-end gap-2 pointer-events-none">
                <button
                  type="button"
                  onClick={() => motorRef.current?.ejecutarAccion()}
                  className={`pointer-events-auto arca-action-btn w-14 h-14 rounded-full flex flex-col items-center justify-center text-white font-extrabold text-[9px] tracking-wide transition-opacity ${
                    etiquetaAccion ? 'opacity-100 scale-100' : 'opacity-65 scale-95'
                  }`}
                  aria-label={etiquetaAccion || 'Acción'}
                >
                  <span className="text-base leading-none">✨</span>
                  <span>ACCIÓN</span>
                </button>
                {etiquetaAccion && (
                  <button
                    type="button"
                    onClick={() => motorRef.current?.ejecutarAccion()}
                    className="pointer-events-auto mb-2 w-max max-w-[calc(100vw-100px)] sm:max-w-[280px] whitespace-normal break-words text-left leading-snug bg-[#1a110a]/92 border border-amber-400/80 rounded-lg px-2 py-1 text-[10px] font-bold text-amber-200 shadow-lg"
                  >
                    {etiquetaAccion}
                  </button>
                )}
              </div>
            )}

            {/* Badge de carga (heno/agua) */}
            {cargaNoe && (
              <div className="absolute top-2.5 left-2.5 bg-[#1b120b]/92 border border-amber-400/80 rounded-lg px-2.5 py-1 text-[11px] font-bold text-amber-200 shadow-lg flex items-center gap-1.5 z-10">
                <span>{cargaNoe === 'hay' ? '🌾' : '💧'}</span>
                <span>{cargaNoe === 'hay' ? 'Llevando heno fresco — Acércate a un corral' : 'Llevando agua fresca — Acércate a un corral'}</span>
                <button type="button" onClick={() => motorRef.current?.soltarCarga()} className="ml-1 text-rose-300 font-extrabold">✕</button>
              </div>
            )}

            {/* Toast */}
            {toast && (
              <div className="absolute top-2.5 right-2.5 bg-[#1a110a]/95 border border-emerald-400/70 rounded-lg px-3 py-1.5 text-[11px] font-bold text-emerald-200 shadow-xl z-20">
                {toast}
              </div>
            )}

            {/* Panel flotante de Familia + Cambio de Personaje */}
            {mostrarFamilia && (
              <div className="absolute top-2.5 right-2.5 w-72 max-h-[80%] overflow-y-auto arca-scroll bg-[#1a110a]/95 border-2 border-[#7c5539] rounded-xl p-2.5 shadow-2xl z-30">
                <div className="flex items-center justify-between mb-2 pb-1 border-b border-[#4a3222]">
                  <span className="text-[11px] font-black text-amber-300 uppercase">Familia del Arca</span>
                  <button type="button" onClick={() => setMostrarFamilia(false)} className="text-xs text-amber-200">✕</button>
                </div>

                <div className="mb-2 bg-emerald-950/60 border border-emerald-500/50 rounded-lg px-2 py-1.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold text-emerald-300 uppercase">Controlando ahora</div>
                    <div className="text-xs font-extrabold text-amber-100 truncate">
                      {personajeActivo.icono} {personajeActivo.nombre}
                    </div>
                  </div>
                  <span className="shrink-0 text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-emerald-700/60 text-white">
                    P{pisoActual}
                  </span>
                </div>

                <div className="space-y-1.5">
                  {familiaEstado.map((f) => (
                    <div
                      key={f.id}
                      className="w-full bg-[#281b12] border border-[#5c3d28] rounded-lg p-1.5 flex items-center justify-between gap-1.5"
                    >
                      <button
                        type="button"
                        onClick={() => { motorRef.current?.cambiarPiso(f.piso); setMostrarFamilia(false); }}
                        className="flex-1 min-w-0 text-left hover:brightness-110"
                        title={`Ir al Piso ${f.piso}`}
                      >
                        <div className="text-[11px] font-bold text-amber-100 truncate">{f.icono} {f.nombre}</div>
                        <div className="text-[10px] text-sky-300/90 truncate">{f.actividad}</div>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        {f.esJugable && (
                          <button
                            type="button"
                            onClick={() => cambiarAPersonaje(f.id)}
                            className="arca-btn-retro arca-btn-gold rounded px-1.5 py-0.5 text-[10px] font-extrabold"
                            title={`Cambiar a ${f.nombre}`}
                          >
                            Usar
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => { motorRef.current?.cambiarPiso(f.piso); setMostrarFamilia(false); }}
                          className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-[#140d08] text-amber-300 border border-[#5c3d28]"
                        >
                          P{f.piso}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Cuadro de Diálogo RPG paginado */}
            <CuadroDialogoArca
              ref={dialogoRef}
              dialogo={dialogo}
              alCerrar={cerrarDialogo}
              alElegirTema={elegirTemaCharla}
              alCambiarPersonaje={cambiarAPersonaje}
              alCuidarDeCerca={(d) => {
                const esp = LISTA_ANIMALES.find((a) => a.nombre === d.titulo);
                if (esp) abrirTamagotchi(esp.id);
              }}
            />
          </div>
        </div>

        <div className="hidden sm:flex items-center justify-center flex-wrap gap-3 text-[11px] text-amber-200/70 shrink-0">
          <span><kbd className="px-1.5 py-0.5 rounded bg-[#2a1c14] border border-[#5c3d28] text-amber-200 font-bold">WASD / Flechas</kbd> o <strong>Clic</strong> caminar</span>
          <span>•</span>
          <span><kbd className="px-1.5 py-0.5 rounded bg-[#2a1c14] border border-[#5c3d28] text-amber-200 font-bold">E / Espacio</kbd> Interactuar / Avanzar diálogo</span>
          <span>•</span>
          <span><kbd className="px-1.5 py-0.5 rounded bg-[#2a1c14] border border-[#5c3d28] text-amber-200 font-bold">Tab</kbd> Cambiar personaje</span>
        </div>
      </main>

      {modoControles === 'botones' && (
        <ControlesMoviles
          alCambiarDireccion={(dir, act) => motorRef.current?.setDireccion(dir, act)}
          alAccion={() => motorRef.current?.ejecutarAccion()}
          etiquetaAccion={etiquetaAccion}
        />
      )}

      {/* MODAL COLECCIÓN */}
      {mostrarColeccion && (
        <div className="fixed inset-0 z-[5500] bg-black/75 backdrop-blur-sm flex items-center justify-center p-2.5" onClick={() => setMostrarColeccion(false)}>
          <div className="bg-[#231710] border-2 border-[#7c5539] rounded-2xl w-full max-w-4xl max-h-[90dvh] flex flex-col shadow-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="px-4 py-3 bg-[#1a110b] border-b border-[#5c3d28] flex items-center justify-between gap-2">
              <div>
                <h2 className="text-xs sm:text-sm font-black text-amber-300 uppercase">Colección / Metas — {LISTA_ANIMALES.length} Parejas del Arca</h2>
                <p className="text-xs text-amber-100/70 mt-0.5">
                  {modoPruebaActivo ? 'Modo Prueba activo: puedes alternar cualquier pareja.' : 'Desbloquea una pareja cada mes que cumplas tu meta. Con 10+ brilla el arcoíris en el Piso 3.'}
                </p>
              </div>
              <button type="button" onClick={() => setMostrarColeccion(false)} className="arca-btn-retro rounded-lg px-2.5 py-1 text-xs font-bold text-amber-100">✕</button>
            </div>

            <div className="px-4 py-2 bg-[#2a1c14] border-b border-[#4a3222] flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { v: 0, t: `Todos (${LISTA_ANIMALES.length})` },
                  { v: 1, t: `Piso 1 (${LISTA_ANIMALES.filter((a) => a.piso === 1).length})` },
                  { v: 2, t: `Piso 2 (${LISTA_ANIMALES.filter((a) => a.piso === 2).length})` },
                  { v: 3, t: `Piso 3 (${LISTA_ANIMALES.filter((a) => a.piso === 3).length})` }
                ].map((f) => (
                  <button key={f.v} type="button" onClick={() => setFiltroColeccion(f.v)} className={`arca-btn-retro rounded-lg px-2.5 py-1 text-xs font-bold ${filtroColeccion === f.v ? 'arca-active-tab' : 'text-amber-100'}`}>
                    {f.t}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {modoPruebaActivo && (
                  <>
                    <button type="button" onClick={() => setPruebaIds(LISTA_ANIMALES.map((a) => a.id))} className="arca-btn-retro rounded-lg px-2.5 py-1 text-xs font-bold text-emerald-300">✓ Todos</button>
                    <button type="button" onClick={() => setPruebaIds([])} className="arca-btn-retro rounded-lg px-2.5 py-1 text-xs font-bold text-rose-300">✕ Ninguno</button>
                  </>
                )}
                <button type="button" onClick={() => setMostrarInspector(true)} className="arca-btn-retro arca-btn-gold rounded-lg px-3 py-1 text-xs font-extrabold">
                  🎞️ Inspector Sprites
                </button>
              </div>
            </div>

            <div className="p-3.5 overflow-y-auto arca-scroll grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {listaFiltrada.map((a) => {
                const activo = desbloqueadosSet.has(a.id);
                return (
                  <div key={a.id} className={`rounded-xl p-2.5 border flex items-center justify-between gap-2 ${activo ? 'bg-[#2c1e15] border-emerald-500/50' : 'bg-[#1a120d] border-[#4a3222] opacity-85'}`}>
                    <div className="flex items-center gap-2 min-w-0">
                      <div className={`w-9 h-9 rounded-lg flex items-center justify-center text-lg shrink-0 ${activo ? 'bg-emerald-500/15 border border-emerald-400/40' : 'bg-black/40 border border-[#4a3222] grayscale'}`}>
                        {a.icono}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h4 className="text-xs font-extrabold text-amber-100 truncate">{a.nombre}</h4>
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-[#3d281b] text-amber-300">P{a.piso}</span>
                        </div>
                        <p className="text-[10px] text-amber-200/70 truncate mt-0.5">{a.meta}</p>
                      </div>
                    </div>
                    {modoPruebaActivo ? (
                      <button type="button" onClick={() => alternarAnimalPrueba(a.id)} className={`shrink-0 px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold border ${activo ? 'bg-emerald-600 text-white border-emerald-400' : 'bg-[#3b271a] text-amber-200 border-[#6e4c34]'}`}>
                        {activo ? 'Activo' : 'Activar'}
                      </button>
                    ) : (
                      <span className={`shrink-0 px-2 py-1 rounded-lg text-[10px] font-extrabold ${activo ? 'bg-emerald-500/20 text-emerald-300' : 'bg-black/40 text-amber-200/50'}`}>
                        {activo ? '✓ En el Arca' : '🔒 Pendiente'}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* MODAL INSPECTOR DE SPRITE SHEET */}
      {mostrarInspector && (
        <div className="fixed inset-0 z-[5600] bg-black/80 backdrop-blur-sm flex items-center justify-center p-2.5" onClick={() => setMostrarInspector(false)}>
          <div className="bg-[#231710] border-2 border-amber-400 rounded-2xl w-full max-w-3xl max-h-[92dvh] flex flex-col shadow-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="px-4 py-3 bg-[#1a110b] border-b border-[#5c3d28] flex items-center justify-between gap-2">
              <h3 className="text-xs font-black text-amber-300 uppercase">Inspector de Sprite Sheet (Respaldo 3×4)</h3>
              <button type="button" onClick={() => setMostrarInspector(false)} className="arca-btn-retro rounded-lg px-2.5 py-1 text-xs font-bold text-amber-100">✕</button>
            </div>
            <div className="p-4 space-y-3 overflow-y-auto arca-scroll">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <select value={inspectorEspecie} onChange={(e) => setInspectorEspecie(e.target.value)} className="bg-[#160f0a] border border-[#6e492e] rounded-lg px-2.5 py-1.5 text-xs font-bold text-amber-100">
                    {LISTA_ANIMALES.map((a) => <option key={a.id} value={a.id}>{a.icono} {a.nombre} (P{a.piso})</option>)}
                  </select>
                  <div className="flex bg-[#140d08] p-0.5 rounded-lg border border-[#5c3c25] gap-0.5">
                    <button type="button" onClick={() => setInspectorGenero('M')} className={`arca-btn-retro rounded-md px-2.5 py-1 text-xs font-bold ${inspectorGenero === 'M' ? 'arca-active-tab' : 'text-amber-100'}`}>♂ Macho</button>
                    <button type="button" onClick={() => setInspectorGenero('F')} className={`arca-btn-retro rounded-md px-2.5 py-1 text-xs font-bold ${inspectorGenero === 'F' ? 'arca-active-tab' : 'text-amber-100'}`}>♀ Hembra</button>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button type="button" onClick={() => { setInspectorPlay(false); setInspectorFrame((f) => (f + 3) % 4); }} className="arca-btn-retro rounded-lg px-2.5 py-1 text-xs font-bold text-amber-100">◀</button>
                  <button type="button" onClick={() => setInspectorPlay((p) => !p)} className="arca-btn-retro arca-btn-gold rounded-lg px-3 py-1 text-xs font-extrabold">{inspectorPlay ? '⏸ Pausar' : '▶ Play'}</button>
                  <button type="button" onClick={() => { setInspectorPlay(false); setInspectorFrame((f) => (f + 1) % 4); }} className="arca-btn-retro rounded-lg px-2.5 py-1 text-xs font-bold text-amber-100">▶</button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {['Fila 1: Caminar', 'Fila 2: Ir a comer', 'Fila 3: Comer'].map((txt, idx) => (
                  <button key={txt} type="button" onClick={() => setInspectorRow(idx)} className={`arca-btn-retro rounded-lg px-2.5 py-1 text-xs font-bold ${inspectorRow === idx ? 'arca-active-tab' : 'text-amber-100'}`}>{txt}</button>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-3 items-center">
                <div className="bg-[#140e0a] border border-[#5c3d28] rounded-xl p-3 overflow-x-auto arca-scroll flex justify-center">
                  <canvas ref={canvasSheetRef} width={384} height={288} className="bg-[#3d353e] rounded-lg border border-slate-600 shrink-0" />
                </div>
                <div className="bg-[#1a110b] border border-[#4a3222] rounded-xl p-3 flex flex-col items-center gap-2">
                  <span className="text-xs font-bold text-emerald-300">Vista Previa (4x)</span>
                  <canvas ref={canvasPreviewRef} width={128} height={128} className="w-32 h-32 bg-[#8f6c38] rounded-lg border-2 border-[#966846]" />
                  <span className="text-[10px] text-sky-300 font-bold">Fila {inspectorRow + 1} • Cuadro {inspectorFrame + 1}/4</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {mostrarTrivia && (
        <ModalTriviaArca
          progresoTrivia={progresoTrivia}
          alCerrar={() => setMostrarTrivia(false)}
          alAbrirColeccion={() => setMostrarColeccion(true)}
          alDesbloquearRecompensa={(rec) => {
            mostrarToastTemp(`🎉 ¡${rec.titulo} llegó al Piso 3!`);
          }}
        />
      )}
      {mostrarTamagotchi && (
        <VistaTamagotchi
          especieInicialId={especieTamagotchi}
          desbloqueadosIds={desbloqueadosActivos}
          metasRealesCount={animalesDesbloqueados.length}
          progresoTrivia={progresoTrivia}
          audioActivo={audioActivo}
          alCerrar={() => setMostrarTamagotchi(false)}
        />
      )}
    </div>
  );
}