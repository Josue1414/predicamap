// src/juego/tamagotchi/VistaTamagotchi.jsx
import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { X, Pencil, Gift, RefreshCw } from 'lucide-react';
import { LISTA_ANIMALES } from '../../utilidades/animalitos';
import { crearAudioArca } from '../audioArca';
import { obtenerAtmosferaArca } from '../atmosferaArca';
import {
  RASGOS_PERSONALIDAD, COSTO_ACORTAR_HOJAS, DIAS_REDUCIDOS_POR_CANJE,
  obtenerConfigTamagotchi, obtenerNivelPorXp
} from './catalogoTamagotchi';
import useEstadoTamagotchi from './useEstadoTamagotchi';
import EscenarioCompanero from './EscenarioCompanero';
import ModalSelectorCompanero from './ModalSelectorCompanero';

const DURACION_BANO_SEG = 60;
const AVANCE_FROTE_PCT = 6;

function textoTiempoCuidado(adoptadoEn) {
  if (!adoptadoEn) return 'Día 1';
  const dias = Math.max(1, Math.floor((Date.now() - adoptadoEn) / (24 * 3600 * 1000)) + 1);
  if (dias < 30) return dias === 1 ? '1 día juntos' : `${dias} días juntos`;
  const meses = Math.floor(dias / 30);
  const resto = dias % 30;
  const txtMes = meses === 1 ? '1 mes' : `${meses} meses`;
  return resto > 0 ? `${txtMes} y ${resto} d` : `${txtMes} juntos`;
}

function BarraEstado({ icono, label, valor, color }) {
  const critico = valor <= 25;
  return (
    <div className="bg-[#18100a] border border-[#4a3222] rounded-lg px-2 py-1">
      <div className="flex items-center justify-between text-[10px] font-extrabold mb-0.5">
        <span className="text-amber-100/90">{icono} {label}</span>
        <span className={critico ? 'text-rose-400 animate-pulse' : 'text-amber-200'}>{valor}%</span>
      </div>
      <div className="w-full h-2 bg-[#2c1d13] rounded-full overflow-hidden">
        <div className={`h-full transition-all duration-300 ${critico ? 'bg-rose-500' : color}`} style={{ width: `${valor}%` }} />
      </div>
    </div>
  );
}

export default function VistaTamagotchi({
  especieInicialId = null,
  desbloqueadosIds = [],
  metasRealesCount = 0,
  progresoTrivia,
  audioActivo = false,
  alCerrar
}) {
  const tamagotchi = useEstadoTamagotchi(metasRealesCount);
  const [accionTemporal, setAccionTemporal] = useState(null);
  const [modoFrotarBano, setModoFrotarBano] = useState(false);
  const [banoProgreso, setBanoProgreso] = useState(0);
  const [usandoManjar, setUsandoManjar] = useState(false);
  const [pasesPelota, setPasesPelota] = useState(0);
  const [modoPelota, setModoPelota] = useState('lanzar');
  const [rutinaAuto, setRutinaAuto] = useState(null);
  const [ultimaInteraccion, setUltimaInteraccion] = useState(0);
  const [mensaje, setMensaje] = useState('');
  const [mostrarSelector, setMostrarSelector] = useState(false);
  const [editandoNombre, setEditandoNombre] = useState(false);
  const [nombreTemp, setNombreTemp] = useState('');

  const timerAccionRef = useRef(null);
  const rutinaInicialHechaRef = useRef(false);
  const timerRutinaRef = useRef(null);
  const audioRef = useRef(null);

  useEffect(() => {
    audioRef.current = crearAudioArca();
    audioRef.current.activo = audioActivo;
  }, [audioActivo]);

  useEffect(() => () => {
    clearTimeout(timerAccionRef.current);
    clearTimeout(timerRutinaRef.current);
  }, []);

  useEffect(() => {
    if (!tamagotchi.cargado) return;
    if (especieInicialId && desbloqueadosIds.includes(especieInicialId)) {
      const esp = LISTA_ANIMALES.find((a) => a.id === especieInicialId);
      tamagotchi.adoptarOSeleccionar(
        especieInicialId,
        especieInicialId === 'pandas' ? 'Bambú' : (esp?.nombre || 'Amigo')
      );
      return;
    }
    if (!tamagotchi.activoId) {
      if (desbloqueadosIds.includes('pandas')) {
        tamagotchi.adoptarOSeleccionar('pandas', 'Bambú');
      } else if (desbloqueadosIds.length > 0) {
        setMostrarSelector(true);
      }
    }
  }, [tamagotchi.cargado, especieInicialId]);

  const mascota = tamagotchi.mascotaActiva;
  const especie = useMemo(
    () => LISTA_ANIMALES.find((a) => a.id === mascota?.especieId),
    [mascota?.especieId]
  );
  const cfgEspecie = obtenerConfigTamagotchi(mascota?.especieId);
  const nivelInfo = obtenerNivelPorXp(mascota?.vinculoXp || 0);
  const rasgo = RASGOS_PERSONALIDAD.find((r) => r.id === mascota?.rasgoId);
  const atm = obtenerAtmosferaArca(0, desbloqueadosIds.length);
  const enDescanso = Boolean(mascota?.descansoHasta && mascota.descansoHasta > Date.now());
  const tieneMascota = Boolean(mascota);
  const especieMascotaId = mascota?.especieId;
  const mascotaDurmiendo = Boolean(mascota?.durmiendo);
  const energiaMascota = mascota?.energia;
  const diasJuntos = mascota
    ? Math.max(1, Math.floor((Date.now() - mascota.adoptadoEn) / (24 * 3600 * 1000)) + 1)
    : 1;

  useEffect(() => {
    if (!tamagotchi.cargado || !tieneMascota || enDescanso || rutinaInicialHechaRef.current) return;
    rutinaInicialHechaRef.current = true;
    if (mascotaDurmiendo || Math.random() > 0.45) return;

    const opciones = ['comer', 'beber', 'dormir'];
    if (atm.oscuridad > 0.65) opciones.push('dormir');
    const elegida = opciones[Math.floor(Math.random() * opciones.length)];
    const duracionMs = elegida === 'dormir' ? 24000 : 10000;

    clearTimeout(timerRutinaRef.current);
    timerRutinaRef.current = setTimeout(() => {
      setRutinaAuto(elegida);
      timerRutinaRef.current = setTimeout(() => setRutinaAuto(null), duracionMs);
    }, 0);
  }, [tamagotchi.cargado, tieneMascota, especieMascotaId, mascotaDurmiendo, enDescanso, atm.oscuridad]);

  useEffect(() => {
    if (!tieneMascota || enDescanso || mascotaDurmiendo || modoFrotarBano || accionTemporal || rutinaAuto) {
      return undefined;
    }
    const esperaMs = (240 + Math.random() * 180) * 1000;
    const idEspera = setTimeout(() => {
      const opciones = ['comer', 'beber'];
      if (atm.oscuridad > 0.5 || energiaMascota < 60) opciones.push('dormir');
      const elegida = opciones[Math.floor(Math.random() * opciones.length)];
      const duracionMs = elegida === 'dormir' ? 22000 : 10500;

      setRutinaAuto(elegida);
      clearTimeout(timerRutinaRef.current);
      timerRutinaRef.current = setTimeout(() => setRutinaAuto(null), duracionMs);
    }, esperaMs);

    return () => clearTimeout(idEspera);
  }, [
    tieneMascota,
    especieMascotaId,
    mascotaDurmiendo,
    energiaMascota,
    enDescanso,
    modoFrotarBano,
    accionTemporal,
    rutinaAuto,
    ultimaInteraccion,
    atm.oscuridad
  ]);

  // Avance automático del baño (60 segundos si no se frota)
  useEffect(() => {
    if (!modoFrotarBano) return undefined;
    const pasoPorTick = (100 / DURACION_BANO_SEG) * 0.2;
    const id = setInterval(() => {
      setBanoProgreso((prev) => Math.min(100, prev + pasoPorTick));
    }, 200);
    return () => clearInterval(id);
  }, [modoFrotarBano]);

  const completarBano = useCallback(() => {
    setModoFrotarBano(false);
    setBanoProgreso(0);
    const res = tamagotchi.finalizarBano();
    audioRef.current?.chime();
    if (res) {
      setMensaje(res.subioNivel ? `🎉 ¡Vínculo Nivel ${res.nuevoNivel}! ${res.msg}` : res.msg);
    }
    setAccionTemporal('feliz');
    clearTimeout(timerAccionRef.current);
    timerAccionRef.current = setTimeout(() => setAccionTemporal(null), 4500);
  }, [tamagotchi]);

  // Al llegar al 100% finaliza el baño automáticamente
  useEffect(() => {
    if (modoFrotarBano && banoProgreso >= 100) {
      completarBano();
    }
  }, [modoFrotarBano, banoProgreso, completarBano]);

  const accionVisual = useMemo(() => {
    if (!mascota) return 'idle';
    if (accionTemporal) return accionTemporal;
    if (mascota.durmiendo) return mascota.arropado ? 'arropar' : 'dormir';
    if (rutinaAuto) return rutinaAuto;
    if (mascota.higiene <= 30) return 'sucio';
    if (mascota.hambre <= 25 || mascota.sed <= 25 || mascota.alegria <= 25) return 'triste';
    return 'idle';
  }, [mascota, accionTemporal, rutinaAuto]);

  const tocarFlautaAntigua = () => {
    const a = audioRef.current;
    if (!a?.activo) return;
    [523.25, 587.33, 659.25, 783.99, 659.25].forEach((f, i) => {
      a.tono(f, 0.22, 'sine', 0.04, i * 0.16);
    });
  };

  const dispararAccion = (accionId, { usarManjar = false, duracion } = {}) => {
    setRutinaAuto(null);
    clearTimeout(timerRutinaRef.current);
    setUltimaInteraccion((n) => n + 1);
    if (accionId !== 'banar') {
      setModoFrotarBano(false);
      setBanoProgreso(0);
    }
    const res = tamagotchi.ejecutarCuidado(accionId, {
      esNoche: atm.oscuridad > 0.5,
      hayLluvia: atm.hayLluvia,
      usarManjar
    });
    setMensaje(res.msg);
    if (!res.ok) return;

    if (res.hojasGanadas > 0) {
      progresoTrivia?.agregarHojasOlivo?.(res.hojasGanadas);
    }
    if (accionId === 'musica') tocarFlautaAntigua();
    else if (res.subioNivel || usarManjar || accionId === 'tesoro') audioRef.current?.chime();
    else audioRef.current?.pop();

    if (res.subioNivel) {
      setMensaje(`🎉 ¡Vínculo Nivel ${res.nuevoNivel}! ${res.msg}`);
    }

    clearTimeout(timerAccionRef.current);

    if (accionId === 'dormir') {
      setAccionTemporal(null);
      setUsandoManjar(false);
      setPasesPelota(0);
      return;
    }

    // Si estaba durmiendo sobre el heno, se queda arropado hasta despertar sin temporizador
    if (accionId === 'arropar' && mascota?.durmiendo) {
      setAccionTemporal(null);
      setUsandoManjar(false);
      return;
    }

    if (accionId === 'jugar') {
      setUsandoManjar(false);
      setPasesPelota(0);
      setAccionTemporal('jugar');
      setMensaje(`🪢 Arrastra la pelota o toca el suelo para lanzársela a ${mascota?.nombre || 'tu compañero'}.`);
      return;
    }

    if (accionId === 'banar') {
      setUsandoManjar(false);
      setModoFrotarBano(true);
      setBanoProgreso(0);
      setAccionTemporal('banar');
      return;
    }

    const tiempoPorDefecto = accionId === 'arropar'
      ? 9000
      : accionId === 'abrazo'
        ? 6000
        : (['comer', 'beber'].includes(accionId) ? 6200 : 5800);
    const tiempoAccion = duracion ?? tiempoPorDefecto;

    setUsandoManjar(usarManjar);
    const anim = usarManjar ? 'comer' : accionId;
    setAccionTemporal(anim);
    timerAccionRef.current = setTimeout(() => {
      setAccionTemporal(null);
      setUsandoManjar(false);
    }, tiempoAccion);
  };

  const activarBanoInteractivo = () => {
    if (modoFrotarBano && accionVisual === 'banar') return;
    dispararAccion('banar');
  };

  const ayudarEnBano = () => {
    if (!modoFrotarBano) return;
    setUltimaInteraccion((n) => n + 1);
    audioRef.current?.pop();
    setBanoProgreso((prev) => Math.min(100, prev + AVANCE_FROTE_PCT));
  };

  const salirDelBano = () => {
    setModoFrotarBano(false);
    setBanoProgreso(0);
    setAccionTemporal((prev) => (prev === 'banar' ? null : prev));
  };

  const manejarToqueEstacion = (estacionId) => {
    if (estacionId === 'banar') {
      activarBanoInteractivo();
    } else {
      dispararAccion(estacionId);
    }
  };

  const manejarPasePelota = (pases, tipo) => {
    setUltimaInteraccion((n) => n + 1);
    setPasesPelota(pases);
    const res = tamagotchi.registrarPasePelota(pases);
    if (!res) return;
    if (res.hojasGanadas > 0) {
      progresoTrivia?.agregarHojasOlivo?.(res.hojasGanadas);
      audioRef.current?.chime();
      setMensaje(`🌿 ¡${pases} jugadas seguidas! Ganaste +${res.hojasGanadas} Hoja de Olivo.`);
    } else if (res.nuevoRecord) {
      audioRef.current?.chime();
      setMensaje(`🏆 ¡Nuevo récord de ${res.record} con ${mascota?.nombre}!`);
    } else if (tipo === 'robo') {
      audioRef.current?.chime();
      setMensaje(`⚡ ¡Le quitaste la pelota a ${mascota?.nombre}! (${pases})`);
    } else {
      audioRef.current?.pop();
    }
  };

  const terminarJuegoPelota = () => {
    setAccionTemporal((prev) => (prev === 'jugar' ? null : prev));
    setPasesPelota(0);
  };

  const manejarCofreMeta = () => {
    const res = tamagotchi.reclamarCofreMeta();
    if (!res) return;
    audioRef.current?.chime();
    setMensaje(res.msg);
    setAccionTemporal('feliz');
    clearTimeout(timerAccionRef.current);
    timerAccionRef.current = setTimeout(() => setAccionTemporal(null), 3500);
  };

  const manejarAcortarDescanso = (id) => {
    const res = tamagotchi.acortarDescansoConTrivia(id, progresoTrivia?.gastarHojasOlivo);
    setMensaje(res.msg);
    if (res.ok) audioRef.current?.chime();
  };

  const segundosRestantesBano = Math.max(0, Math.ceil(((100 - banoProgreso) / 100) * DURACION_BANO_SEG));

  const fraseAmbiente = useMemo(() => {
    if (mensaje) return mensaje;
    if (!mascota) return 'Elige un animal desbloqueado para cuidarlo de cerca.';
    if (enDescanso) return 'La familia de Noé está cuidándolo en su corral hasta que se recupere.';
    if (mascota.durmiendo) {
      return mascota.arropado
        ? `🧣💤 ${mascota.nombre} duerme arropadito y calientito en su heno.`
        : `💤 ${mascota.nombre} descansa tranquilo recuperando energía.`;
    }
    if (mascota.higiene <= 30) return `🫧 ${mascota.nombre} se llenó de lodo jugando y necesita un baño.`;
    if (mascota.hambre <= 30) return `🎋 ${mascota.nombre} mira su cuenco con hambre.`;
    if (mascota.sed <= 30) return `💧 ${mascota.nombre} tiene sed, dale agua fresca.`;
    if (atm.oscuridad > 0.6) return `🌙 Ya anocheció en el Arca. ${mascota.nombre} disfruta la luz de la lámpara.`;
    if (atm.hayLluvia) return `🌧️ Llueve afuera, pero ${mascota.nombre} está a salvo contigo.`;
    return rasgo?.frase || `💛 ${mascota.nombre} está feliz de verte hoy.`;
  }, [mensaje, mascota, enDescanso, atm.oscuridad, atm.hayLluvia, rasgo]);

  return (
    <div className="arca-juego fixed inset-0 z-[5200] flex flex-col items-center justify-between gap-2 p-2 sm:p-3 overflow-hidden">
      {/* BARRA SUPERIOR */}
      <header className="w-full max-w-4xl bg-[#22160f]/95 border-2 border-[#6e492e] rounded-xl px-2.5 py-1.5 shadow-xl flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={alCerrar}
            className="bg-rose-600 hover:bg-rose-500 border-2 border-rose-900 rounded-lg p-1.5 text-white shadow active:scale-95 shrink-0"
            aria-label="Volver al Arca"
          >
            <X size={16} strokeWidth={3} />
          </button>

          <div className="min-w-0">
            {editandoNombre && mascota ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  tamagotchi.renombrarCompanero(mascota.especieId, nombreTemp);
                  setEditandoNombre(false);
                }}
                className="flex items-center gap-1"
              >
                <input
                  value={nombreTemp}
                  maxLength={18}
                  autoFocus
                  onChange={(e) => setNombreTemp(e.target.value)}
                  className="bg-[#120b07] border border-amber-400 rounded px-1.5 py-0.5 text-xs font-bold text-amber-100 w-28"
                />
                <button type="submit" className="arca-btn-retro arca-btn-emerald rounded px-1.5 py-0.5 text-[10px] font-black">✓</button>
              </form>
            ) : (
              <div className="flex items-center gap-1.5">
                <span className="text-base">{especie?.icono || '🐾'}</span>
                <h2 className="text-xs sm:text-sm font-black text-amber-300 uppercase truncate">
                  {mascota ? mascota.nombre : 'Mi Compañero'}
                </h2>
                {mascota && (
                  <button
                    type="button"
                    onClick={() => { setNombreTemp(mascota.nombre); setEditandoNombre(true); }}
                    className="text-amber-200/70 hover:text-amber-200"
                    title="Cambiar nombre"
                  >
                    <Pencil size={12} />
                  </button>
                )}
              </div>
            )}
            <p className="text-[10px] text-amber-100/75 font-semibold truncate">
              {mascota ? `Nv.${nivelInfo.nivel} ${nivelInfo.titulo} • Día ${diasJuntos} juntos` : 'Elige un animal'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="bg-[#140d08] border border-emerald-500/40 rounded-lg px-2 py-1 text-[11px] font-extrabold text-emerald-300">
            🌿 {progresoTrivia?.hojasOlivo ?? 0}
          </div>
          <div className="bg-[#140d08] border border-rose-400/40 rounded-lg px-2 py-1 text-[11px] font-extrabold text-rose-300" title={`Progreso vínculo: ${nivelInfo.progresoPct}%`}>
            {'♥'.repeat(nivelInfo.nivel)}<span className="opacity-30">{'♥'.repeat(5 - nivelInfo.nivel)}</span>
          </div>
          <button
            type="button"
            onClick={() => setMostrarSelector(true)}
            className="arca-btn-retro arca-btn-gold rounded-lg px-2.5 py-1 text-[11px] font-extrabold flex items-center gap-1"
          >
            <RefreshCw size={12} />
            <span>Cambiar</span>
          </button>
        </div>
      </header>

      {/* COFRE POR META MENSUAL CUMPLIDA */}
      {tamagotchi.cofresPendientes > 0 && mascota && (
        <button
          type="button"
          onClick={manejarCofreMeta}
          className="w-full max-w-4xl arca-btn-retro arca-btn-gold rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-xs font-black animate-pulse shrink-0"
        >
          <span className="flex items-center gap-2"><Gift size={16} /> ¡Cumpliste tu meta mensual! Toca para abrir el Cofre de Regalo para {mascota.nombre}</span>
          <span>🎁 Abrir ({tamagotchi.cofresPendientes})</span>
        </button>
      )}

      {/* ESCENARIO PRINCIPAL */}
      <main className="w-full max-w-4xl flex-1 min-h-0 flex flex-col gap-2">
        <div className="arca-arcade-frame rounded-2xl p-1 flex-1 min-h-0 relative overflow-hidden bg-[#140d08]">
          {enDescanso && mascota ? (
            <div className="w-full h-full flex flex-col items-center justify-center text-center p-5 gap-3">
              <span className="text-5xl">{especie?.icono || '🐾'}</span>
              <h3 className="text-sm font-black text-amber-300 uppercase">
                {mascota.nombre} está descansando en su corral
              </h3>
              <p className="text-xs text-amber-100/80 max-w-md">
                Pasaron varios días sin cuidado, así que la familia de Noé lo llevó a su corral para consentirlo.
                Faltan <strong>{Math.max(1, Math.ceil((mascota.descansoHasta - Date.now()) / (24 * 3600 * 1000)))} días</strong> para poder elegirlo de nuevo.
              </p>
              <div className="flex flex-wrap gap-2 justify-center">
                <button
                  type="button"
                  disabled={(progresoTrivia?.hojasOlivo ?? 0) < COSTO_ACORTAR_HOJAS}
                  onClick={() => manejarAcortarDescanso(mascota.especieId)}
                  className="arca-btn-retro arca-btn-gold rounded-xl px-4 py-2 text-xs font-black disabled:opacity-40"
                >
                  🌿 Acortar -{DIAS_REDUCIDOS_POR_CANJE} días ({COSTO_ACORTAR_HOJAS} 🌿)
                </button>
                <button
                  type="button"
                  onClick={() => setMostrarSelector(true)}
                  className="arca-btn-retro rounded-xl px-4 py-2 text-xs font-bold text-amber-100"
                >
                  Elegir otro animal
                </button>
              </div>
            </div>
          ) : (
            <>
              <EscenarioCompanero
                mascota={mascota}
                accionVisual={accionVisual}
                modoFrotarBano={modoFrotarBano}
                modoPelota={modoPelota}
                usandoManjar={usandoManjar}
                desbloqueadosCount={desbloqueadosIds.length}
                alCariciaDirecta={() => dispararAccion('feliz', { duracion: 4200 })}
                alFrotarBano={ayudarEnBano}
                alTocarEstacion={manejarToqueEstacion}
                alAnotarPasePelota={manejarPasePelota}
                alTerminarJuegoPelota={terminarJuegoPelota}
              />

              {mascota && (
                <div className="absolute top-2 left-2 bg-[#1a110a]/60 backdrop-blur-[2px] border border-amber-200/20 rounded-lg px-2 py-0.5 text-[10px] font-semibold text-amber-100/80 pointer-events-none select-none">
                  ⏳ {textoTiempoCuidado(mascota.adoptadoEn)}
                </div>
              )}

              {/* HUD del minijuego de pelota */}
              {accionVisual === 'jugar' && (
                <div className="absolute top-2 right-2 flex items-center gap-2 bg-[#1a110a]/90 border border-amber-400/70 rounded-xl px-2.5 py-1 text-[11px] font-extrabold text-amber-100 shadow-lg">
                  <span>🪢 Pases: <strong className="text-amber-300">{pasesPelota}</strong></span>
                  <span className="opacity-40">|</span>
                  <span>🏆 Récord: <strong className="text-emerald-300">{mascota?.recordPelota || 0}</strong></span>
                  <button
                    type="button"
                    onClick={() => {
                      const sig = modoPelota === 'lanzar' ? 'quitar' : 'lanzar';
                      setModoPelota(sig);
                      setMensaje(
                        sig === 'quitar'
                          ? `⚡ ¡Intenta quitarle la pelota a ${mascota?.nombre} tocándola mientras la persigue!`
                          : `🪢 Arrastra la pelota o toca el suelo para lanzársela a ${mascota?.nombre}.`
                      );
                    }}
                    className={`arca-btn-retro rounded-md px-2 py-0.5 text-[10px] font-black ${
                      modoPelota === 'quitar' ? 'arca-active-tab' : 'text-amber-200'
                    }`}
                  >
                    {modoPelota === 'quitar' ? '⚡ Quitarla' : '🪢 Lanzar'}
                  </button>
                  <button
                    type="button"
                    onClick={terminarJuegoPelota}
                    className="ml-1 arca-btn-retro rounded-md px-2 py-0.5 text-[10px] font-black text-amber-200"
                  >
                    Dejar de jugar
                  </button>
                </div>
              )}

              {/* HUD de progreso de baño (60s o más rápido frotando) */}
              {modoFrotarBano && accionVisual === 'banar' && (
                <div className="absolute top-2 right-2 left-2 sm:left-auto sm:w-64 bg-[#1a110a]/92 border border-cyan-400/70 rounded-xl px-3 py-1.5 shadow-lg space-y-1">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-extrabold text-cyan-200">
                    <span>🫧 Baño {Math.round(banoProgreso)}%</span>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-amber-200/85">~{segundosRestantesBano}s</span>
                      <button
                        type="button"
                        onClick={salirDelBano}
                        className="arca-btn-retro rounded-md px-1.5 py-0.5 text-[10px] font-black text-amber-100"
                      >
                        Salir
                      </button>
                    </div>
                  </div>
                  <div className="w-full h-2.5 bg-[#12202b] rounded-full overflow-hidden border border-cyan-500/40">
                    <div
                      className="h-full bg-gradient-to-r from-cyan-400 to-sky-300 transition-all duration-200"
                      style={{ width: `${Math.min(100, banoProgreso)}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Globo de estado y cariño */}
              <div className="absolute bottom-2 left-2 right-2 bg-[#1a110a]/90 border border-amber-400/70 rounded-xl px-3 py-1.5 text-center text-[11px] sm:text-xs font-bold text-amber-100 shadow-lg pointer-events-none">
                {fraseAmbiente}
              </div>
            </>
          )}
        </div>

        {/* BARRAS DE NECESIDADES */}
        {mascota && !enDescanso && (
          <div className="grid grid-cols-5 gap-1.5 shrink-0">
            <BarraEstado icono="🎋" label="Hambre"  valor={mascota.hambre}  color="bg-emerald-500" />
            <BarraEstado icono="💧" label="Sed"     valor={mascota.sed}     color="bg-sky-500" />
            <BarraEstado icono="🫧" label="Higiene" valor={mascota.higiene} color="bg-cyan-400" />
            <BarraEstado icono="💛" label="Alegría" valor={mascota.alegria} color="bg-amber-400" />
            <BarraEstado icono="💤" label="Energía" valor={mascota.energia} color="bg-indigo-400" />
          </div>
        )}

        {/* PANEL DE ACCIONES ANTIGUAS */}
        {mascota && !enDescanso && (
          <div className="bg-[#22160f]/95 border-2 border-[#6e492e] rounded-xl p-2 shrink-0 space-y-1.5">
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
              <button type="button" onClick={() => dispararAccion('comer')} className="arca-btn-retro rounded-lg py-1.5 px-2 text-[11px] font-extrabold text-amber-100">
                🎋 {cfgEspecie?.alimentoLabel || 'Comer'}
              </button>
              <button type="button" onClick={() => dispararAccion('beber')} className="arca-btn-retro rounded-lg py-1.5 px-2 text-[11px] font-extrabold text-sky-200">
                💧 Agua
              </button>
              <button type="button" onClick={activarBanoInteractivo} className={`arca-btn-retro rounded-lg py-1.5 px-2 text-[11px] font-extrabold ${modoFrotarBano ? 'arca-active-tab' : 'text-cyan-200'}`}>
                🫧 Bañar
              </button>
              <button
                type="button"
                onClick={() => (accionVisual === 'jugar' ? terminarJuegoPelota() : dispararAccion('jugar'))}
                className={`arca-btn-retro rounded-lg py-1.5 px-2 text-[11px] font-extrabold ${
                  accionVisual === 'jugar' ? 'arca-active-tab text-rose-200' : 'text-amber-200'
                }`}
              >
                {accionVisual === 'jugar' ? '🛑 Dejar de jugar' : '🪢 Jugar'}
              </button>
              <button type="button" onClick={() => dispararAccion('arropar')} className={`arca-btn-retro rounded-lg py-1.5 px-2 text-[11px] font-extrabold ${accionVisual === 'arropar' ? 'arca-active-tab' : 'text-orange-200'}`}>
                🧣 Arropar
              </button>
              <button type="button" onClick={() => dispararAccion('dormir')} className={`arca-btn-retro rounded-lg py-1.5 px-2 text-[11px] font-extrabold ${mascota.durmiendo ? 'arca-active-tab' : 'text-indigo-200'}`}>
                {mascota.durmiendo ? '☀️ Despertar' : '💤 Dormir'}
              </button>
            </div>

            {/* Acciones especiales por Nivel de Vínculo + Manjar */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-[#4a3222]">
              <button
                type="button"
                disabled={nivelInfo.nivel < 2}
                onClick={() => dispararAccion('musica')}
                className="arca-btn-retro rounded-lg py-1 px-2.5 text-[10px] font-extrabold text-amber-200 disabled:opacity-35"
              >
                🎶 Flauta {nivelInfo.nivel < 2 ? '(Nv.2)' : ''}
              </button>
              <button
                type="button"
                disabled={nivelInfo.nivel < 4}
                onClick={() => dispararAccion('truco')}
                className="arca-btn-retro rounded-lg py-1 px-2.5 text-[10px] font-extrabold text-amber-200 disabled:opacity-35"
              >
                🤸 Truco {nivelInfo.nivel < 4 ? '(Nv.4)' : ''}
              </button>
              <button
                type="button"
                disabled={nivelInfo.nivel < 4}
                onClick={() => dispararAccion('tesoro', { duracion: 3800 })}
                className="arca-btn-retro rounded-lg py-1 px-2.5 text-[10px] font-extrabold text-emerald-300 disabled:opacity-35"
              >
                🌿 Tesoro diario {nivelInfo.nivel < 4 ? '(Nv.4)' : ''}
              </button>
              <button
                type="button"
                disabled={nivelInfo.nivel < 5}
                onClick={() => dispararAccion('abrazo', { duracion: 5600 })}
                className="arca-btn-retro rounded-lg py-1 px-2.5 text-[10px] font-extrabold text-rose-300 disabled:opacity-35"
              >
                🌸 Abrazo {nivelInfo.nivel < 5 ? '(Nv.5)' : ''}
              </button>
              {(mascota.manjares || 0) > 0 && (
                <button
                  type="button"
                  onClick={() => dispararAccion('comer', { usarManjar: true })}
                  className="ml-auto arca-btn-retro arca-btn-gold rounded-lg py-1 px-2.5 text-[10px] font-black"
                >
                  🍯 {cfgEspecie?.manjarLabel || 'Manjar'} ({mascota.manjares})
                </button>
              )}
            </div>
          </div>
        )}
      </main>

      {mostrarSelector && (
        <ModalSelectorCompanero
          desbloqueadosIds={desbloqueadosIds}
          mascotas={tamagotchi.mascotas}
          activoId={tamagotchi.activoId}
          hojasOlivo={progresoTrivia?.hojasOlivo ?? 0}
          alElegir={(id, nombre) => tamagotchi.adoptarOSeleccionar(id, nombre)}
          alAcortarDescanso={manejarAcortarDescanso}
          alCerrar={() => setMostrarSelector(false)}
        />
      )}
    </div>
  );
}