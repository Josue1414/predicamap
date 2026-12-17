// src/juego/tamagotchi/VistaTamagotchi.jsx
import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { X, Pencil, Gift, RefreshCw } from 'lucide-react';
import { LISTA_ANIMALES } from '../../utilidades/animalitos';
import { crearAudioArca } from '../audioArca';
import { obtenerAtmosferaArca } from '../atmosferaArca';
import {
  RASGOS_PERSONALIDAD, COSTO_ACORTAR_HOJAS, DIAS_REDUCIDOS_POR_CANJE,
  ESCENARIO_TAMAGOTCHI, obtenerConfigTamagotchi, obtenerLayoutEscenario, obtenerNivelPorXp
} from './catalogoTamagotchi';
import useEstadoTamagotchi from './useEstadoTamagotchi';
import EscenarioCompanero from './EscenarioCompanero';
import ModalSelectorCompanero from './ModalSelectorCompanero';

const DURACION_BANO_SEG = 60;
const AVANCE_FROTE_PCT = 6;

const CLIMAS_DEBUG = [
  { id: 'auto', label: 'Auto', atm: null },
  { id: 'dia', label: '☀️ Día', atm: { hora: 12, oscuridad: 0, atardecer: 0, hayLluvia: false, lamparasIntensidad: 0, cieloFondo: '#0ea5e9' } },
  { id: 'atardecer', label: '🌅 Tarde', atm: { hora: 18.5, oscuridad: 0.25, atardecer: 0.85, hayLluvia: false, lluviaLigera: false, lamparasIntensidad: 0.45, cieloFondo: '#ea580c' } },
  { id: 'tarde_lluvia', label: '🌦️ Tarde lluvia', atm: { hora: 18.5, oscuridad: 0.28, atardecer: 0.85, hayLluvia: true, lluviaLigera: true, lamparasIntensidad: 0.55, cieloFondo: '#7c2d12' } },
  { id: 'noche', label: '🌙 Noche', atm: { hora: 22.5, oscuridad: 0.9, atardecer: 0, hayLluvia: false, lamparasIntensidad: 0.9, cieloFondo: '#0f172a' } },
  { id: 'lluvia', label: '🌧️ Lluvia', atm: { hora: 14, oscuridad: 0.15, atardecer: 0, hayLluvia: true, lamparasIntensidad: 0.55, cieloFondo: '#475569' } },
  { id: 'noche_lluvia', label: '⛈️ Tormenta', atm: { hora: 23, oscuridad: 0.95, atardecer: 0, hayLluvia: true, lamparasIntensidad: 0.95, cieloFondo: '#090d22' } }
];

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
  const [pelotaCol, setPelotaCol] = useState(() => {
    const guardada = Number(localStorage.getItem('predicamap_pelota_col'));
    return guardada === 3 ? 3 : 1;
  });
  const [rutinaAuto, setRutinaAuto] = useState(null);
  const [ultimaInteraccion, setUltimaInteraccion] = useState(0);
  const [mensaje, setMensaje] = useState('');
  const [mostrarSelector, setMostrarSelector] = useState(false);
  const [mostrarDebug, setMostrarDebug] = useState(false);
  const [climaDebugId, setClimaDebugId] = useState('auto');
  const [desordenPiso, setDesordenPiso] = useState([]);
  const [calmoTormenta, setCalmoTormenta] = useState(false);
  const [fijarBeber, setFijarBeber] = useState(false);
  const [posBeberDebug, setPosBeberDebug] = useState(() => {
    const est = obtenerLayoutEscenario().estaciones.beber;
    return { x: est.x, y: est.y, escala: est.escala || 1 };
  });
  const [editandoNombre, setEditandoNombre] = useState(false);
  const [nombreTemp, setNombreTemp] = useState('');

  const timerAccionRef = useRef(null);
  const rutinaInicialHechaRef = useRef(false);
  const timerRutinaRef = useRef(null);
  const audioRef = useRef(null);
  const recordRotoSesionRef = useRef(false);

  const alternarFijarBeber = () => {
    clearTimeout(timerAccionRef.current);
    clearTimeout(timerRutinaRef.current);
    setRutinaAuto(null);
    setModoFrotarBano(false);
    setBanoProgreso(0);
    if (fijarBeber) {
      setFijarBeber(false);
      setAccionTemporal(null);
      setMensaje('🛠️ Calibración de beber finalizada.');
    } else {
      tamagotchi.aplicarEstadoDebug({ durmiendo: false, arropado: false });
      setFijarBeber(true);
      setAccionTemporal('beber');
      setMensaje('🛠️ Panda fijo en "beber". Ajusta X / Y / Escala.');
    }
  };

  const moverBeberDebug = (dx, dy, dEsc = 0) => {
    const est = obtenerLayoutEscenario().estaciones.beber;
    const nx = Math.round(est.x + dx);
    const ny = Math.round(est.y + dy);
    const nEsc = Number(Math.max(0.6, Math.min(1.5, (est.escala || 1) + dEsc)).toFixed(2));
    est.x = nx;
    est.y = ny;
    est.escala = nEsc;
    setPosBeberDebug({ x: nx, y: ny, escala: nEsc });
  };

  useEffect(() => {
    ESCENARIO_TAMAGOTCHI.regaloCol.pelota_cuerda = pelotaCol;
    localStorage.setItem('predicamap_pelota_col', String(pelotaCol));
  }, [pelotaCol]);

  useEffect(() => {
    const preset = CLIMAS_DEBUG.find((c) => c.id === climaDebugId);
    ESCENARIO_TAMAGOTCHI.climaDebug = preset?.atm || null;
    return () => {
      ESCENARIO_TAMAGOTCHI.climaDebug = null;
    };
  }, [climaDebugId]);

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
  useEffect(() => {
    if (!mascota) return;
    ESCENARIO_TAMAGOTCHI.nivelAgua = mascota.aguaPlato ?? 100;
    ESCENARIO_TAMAGOTCHI.nivelComida = mascota.comidaPlato ?? 100;
    ESCENARIO_TAMAGOTCHI.comidaEsManjar = Boolean(mascota.comidaManjar);
    ESCENARIO_TAMAGOTCHI.especieActivaId = mascota.especieId || 'pandas';
  }, [mascota?.aguaPlato, mascota?.comidaPlato, mascota?.comidaManjar, mascota?.especieId]);

  const especie = useMemo(
    () => LISTA_ANIMALES.find((a) => a.id === mascota?.especieId),
    [mascota?.especieId]
  );
  const cfgEspecie = obtenerConfigTamagotchi(mascota?.especieId);
  const nivelInfo = obtenerNivelPorXp(mascota?.vinculoXp || 0);
  const rasgo = RASGOS_PERSONALIDAD.find((r) => r.id === mascota?.rasgoId);
  const atmBase = obtenerAtmosferaArca(0, desbloqueadosIds.length);
  const presetClima = CLIMAS_DEBUG.find((c) => c.id === climaDebugId)?.atm;
  const atm = presetClima ? { ...atmBase, ...presetClima } : atmBase;
  useEffect(() => {
    if (!atm.hayLluvia) setCalmoTormenta(false);
  }, [atm.hayLluvia]);
  const enDescanso = Boolean(mascota?.descansoHasta && mascota.descansoHasta > Date.now());
  const asustadoPorTormenta = Boolean(
    mascota && !enDescanso && atm.hayLluvia && !atm.lluviaLigera && !calmoTormenta
  );

  useEffect(() => {
    ESCENARIO_TAMAGOTCHI.asustadoTormenta = asustadoPorTormenta;
    return () => { ESCENARIO_TAMAGOTCHI.asustadoTormenta = false; };
  }, [asustadoPorTormenta]);

  const tieneMascota = Boolean(mascota);
  const especieMascotaId = mascota?.especieId;
  const mascotaDurmiendo = Boolean(mascota?.durmiendo);
  const energiaMascota = mascota?.energia;
  const tieneComidaPlato = (mascota?.comidaPlato ?? 100) > 0;
  const tieneAguaPlato = (mascota?.aguaPlato ?? 100) > 0;
  const diasJuntos = mascota
    ? Math.max(1, Math.floor((Date.now() - mascota.adoptadoEn) / (24 * 3600 * 1000)) + 1)
    : 1;

  useEffect(() => {
    if (!tamagotchi.cargado || !tieneMascota || enDescanso || rutinaInicialHechaRef.current) return;
    rutinaInicialHechaRef.current = true;
    if (mascotaDurmiendo || Math.random() > 0.45) return;

    const opciones = ['dormir'];
    if (tieneComidaPlato) opciones.push('comer');
    if (tieneAguaPlato) opciones.push('beber');
    if (atm.oscuridad > 0.65) opciones.push('dormir');
    const elegida = opciones[Math.floor(Math.random() * opciones.length)];
    const duracionMs = elegida === 'dormir' ? 24000 : 10000;

    clearTimeout(timerRutinaRef.current);
    timerRutinaRef.current = setTimeout(() => {
      setRutinaAuto(elegida);
      timerRutinaRef.current = setTimeout(() => setRutinaAuto(null), duracionMs);
    }, 0);
  }, [
    tamagotchi.cargado,
    tieneMascota,
    especieMascotaId,
    mascotaDurmiendo,
    enDescanso,
    atm.oscuridad,
    tieneComidaPlato,
    tieneAguaPlato
  ]);

  useEffect(() => {
    if (!tieneMascota || enDescanso || mascotaDurmiendo || modoFrotarBano || accionTemporal || rutinaAuto) {
      return undefined;
    }
    const esperaMs = (240 + Math.random() * 180) * 1000;
    const idEspera = setTimeout(() => {
      const opciones = [];
      if (tieneComidaPlato) opciones.push('comer');
      if (tieneAguaPlato) opciones.push('beber');
      if (atm.oscuridad > 0.5 || energiaMascota < 60) opciones.push('dormir');
      if (opciones.length === 0) return;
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
    atm.oscuridad,
    tieneComidaPlato,
    tieneAguaPlato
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

  const agregarDesorden = useCallback((tipo = 'ramitas') => {
    setDesordenPiso((prev) => {
      if (prev.length >= 4) return prev;
      const slots = tipo === 'charco'
        ? [
          { x: 25, y: 69 },
          { x: 35, y: 72 },
          { x: 39, y: 66 }
        ]
        : [
          { x: 17, y: 88 },
          { x: 23, y: 91 },
          { x: 14, y: 93 }
        ];
      const libre = slots.find((s) => !prev.some((d) => Math.hypot(d.x - s.x, d.y - s.y) < 6));
      if (!libre) return prev;
      return [...prev, { id: Date.now() + Math.random(), tipo, x: libre.x, y: libre.y }];
    });
  }, []);

  const limpiarObjetoPiso = (item) => {
    setDesordenPiso((prev) => prev.filter((d) => d.id !== item.id));
    progresoTrivia?.agregarHojasOlivo?.(1);
    const res = tamagotchi.registrarLimpiezaPiso();
    audioRef.current?.chime();
    setMensaje(
      res?.subioNivel
        ? `🎉 ¡Vínculo Nivel ${res.nuevoNivel}! Limpiaste el camarote (+1 🌿).`
        : item.tipo === 'charco'
          ? '🧹 ¡Secaste el charco del camarote! +1 Hoja de Olivo 🌿'
          : '🧹 ¡Barriste las ramitas del camarote! +1 Hoja de Olivo 🌿'
    );
  };

  const completarBano = useCallback(() => {
    setModoFrotarBano(false);
    setBanoProgreso(0);
    const res = tamagotchi.finalizarBano();
    agregarDesorden('charco');
    audioRef.current?.chime();
    if (res) {
      setMensaje(res.subioNivel ? `🎉 ¡Vínculo Nivel ${res.nuevoNivel}! ${res.msg}` : res.msg);
    }
    setAccionTemporal('feliz');
    clearTimeout(timerAccionRef.current);
    timerAccionRef.current = setTimeout(() => setAccionTemporal(null), 4500);
  }, [tamagotchi, agregarDesorden]);

  // Al llegar al 100% finaliza el baño automáticamente
  useEffect(() => {
    if (modoFrotarBano && banoProgreso >= 100) {
      completarBano();
    }
  }, [modoFrotarBano, banoProgreso, completarBano]);

  const accionVisual = useMemo(() => {
    if (!mascota) return 'idle';
    if (accionTemporal) return accionTemporal;
    if (mascota.durmiendo) {
      if (mascota.arropado) return 'arropar';
      return asustadoPorTormenta ? 'triste' : 'dormir';
    }
    if (asustadoPorTormenta) return 'triste';
    if (rutinaAuto) {
      if (rutinaAuto === 'beber' && !tieneAguaPlato) return 'idle';
      if (rutinaAuto === 'comer' && !tieneComidaPlato) return 'idle';
      return rutinaAuto;
    }
    if (mascota.higiene <= 30) return 'sucio';
    if (mascota.hambre <= 25 || mascota.sed <= 25 || mascota.alegria <= 25) return 'triste';
    return 'idle';
  }, [mascota, accionTemporal, rutinaAuto, asustadoPorTormenta, tieneComidaPlato, tieneAguaPlato]);

  useEffect(() => {
    ESCENARIO_TAMAGOTCHI.desordenPiso = accionVisual === 'jugar' ? [] : desordenPiso;
  }, [desordenPiso, accionVisual]);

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

    if (res.calmoTormenta) setCalmoTormenta(true);
    if (accionId === 'comer' && Math.random() < 0.45) agregarDesorden('ramitas');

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

    if (accionId === 'dejar_comida' || accionId === 'dejar_agua') {
      return;
    }

    if (accionId === 'dormir') {
      setAccionTemporal(null);
      setUsandoManjar(false);
      setPasesPelota(0);
      return;
    }

    // Si sigue durmiendo sobre el heno, se queda arropado hasta despertar sin temporizador
    if (accionId === 'arropar' && res.durmiendo) {
      setAccionTemporal(null);
      setUsandoManjar(false);
      return;
    }

    if (accionId === 'jugar') {
      setUsandoManjar(false);
      setPasesPelota(0);
      recordRotoSesionRef.current = false;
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
      ? 3500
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

    let hojasTotales = res.hojasGanadas || 0;
    const ganoBonusRecord = res.nuevoRecord && !recordRotoSesionRef.current;
    if (ganoBonusRecord) {
      recordRotoSesionRef.current = true;
      hojasTotales += 3;
    }

    if (pases > 0 && pases % 4 === 0 && Math.random() < 0.5) {
      agregarDesorden('ramitas');
    }

    if (hojasTotales > 0) progresoTrivia?.agregarHojasOlivo?.(hojasTotales);

    if (res.sinEnergia) {
      terminarJuegoPelota();
      audioRef.current?.pop();
      setMensaje(
        hojasTotales > 0
          ? `🌿 +${hojasTotales} Hojas de Olivo, pero ${mascota?.nombre} ya se cansó. Déjalo descansar.`
          : `💤 ${mascota?.nombre} se cansó de tanto jugar. Déjalo descansar un poco.`
      );
      return;
    }

    if (ganoBonusRecord) {
      audioRef.current?.chime();
      setMensaje(`🏆 ¡Nuevo récord (${res.record})! Bonus +3 🌿${res.hojasGanadas ? ` (+${res.hojasGanadas} por racha)` : ''}`);
    } else if (res.hojasGanadas > 0) {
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

  const terminarJuegoPelota = (motivo) => {
    setAccionTemporal((prev) => (prev === 'jugar' ? null : prev));
    setPasesPelota(0);
    if (motivo === 'inactividad') {
      setMensaje(`💤 ${mascota?.nombre || 'Tu compañero'} dejó la pelota para descansar.`);
    }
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

  const aplicarPruebaDev = (parche, texto) => {
    clearTimeout(timerAccionRef.current);
    clearTimeout(timerRutinaRef.current);
    setAccionTemporal(null);
    setRutinaAuto(null);
    setModoFrotarBano(false);
    setBanoProgreso(0);
    tamagotchi.aplicarEstadoDebug(parche);
    setMensaje(`🛠️ Dev: ${texto}`);
  };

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
    if (atm.hayLluvia && !calmoTormenta) {
      return `⛈️ ${mascota.nombre} se asustó un poco con los truenos. Usa Arropar, Flauta o Abrazo (¡doble vínculo!).`;
    }
    if (desordenPiso.length > 0) {
      return `🧹 Hay ${desordenPiso.length === 1 ? 'algo que limpiar' : 'desorden'} en el piso. Tócalo para ganar +1 🌿.`;
    }
    if (atm.hayLluvia) return `🌧️ Llueve afuera, pero ${mascota.nombre} ya está tranquilo contigo.`;
    return rasgo?.frase || `💛 ${mascota.nombre} está feliz de verte hoy.`;
  }, [mensaje, mascota, enDescanso, atm.oscuridad, atm.hayLluvia, rasgo, calmoTormenta, desordenPiso.length]);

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
            onClick={() => setMostrarDebug((v) => !v)}
            title="Panel de pruebas desarrollador"
            className={`arca-btn-retro rounded-lg px-2 py-1 text-[11px] font-extrabold ${mostrarDebug ? 'arca-active-tab text-amber-300' : 'text-amber-200/80'}`}
          >
            🛠️
          </button>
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

              {mascota && accionVisual !== 'jugar' && !(modoFrotarBano && accionVisual === 'banar') && (
                <div className="absolute top-2 left-2 bg-[#1a110a]/60 backdrop-blur-[2px] border border-amber-200/20 rounded-lg px-2 py-0.5 text-[10px] font-semibold text-amber-100/80 pointer-events-none select-none">
                  ⏳ {textoTiempoCuidado(mascota.adoptadoEn)}
                </div>
              )}

              {/* Hitbox transparente de charcos y ramitas (el sprite se dibuja en Canvas detrás del compañero) */}
              {mascota && accionVisual !== 'jugar' && desordenPiso.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => limpiarObjetoPiso(item)}
                  style={{ left: `${item.x}%`, top: `${item.y}%` }}
                  aria-label="Limpiar camarote"
                  title="Toca para limpiar (+1 🌿)"
                  className="absolute -translate-x-1/2 -translate-y-1/2 z-10 w-14 h-9 sm:w-16 sm:h-10 rounded-full bg-transparent cursor-pointer"
                />
              ))}

              {/* PANEL PRUEBAS DESARROLLADOR FLOTANTE */}
              {mostrarDebug && mascota && (
                <div className="absolute top-2 right-2 left-2 sm:left-auto sm:w-[440px] z-40 bg-[#16111a]/95 border-2 border-purple-400/80 rounded-xl p-2.5 shadow-2xl space-y-1.5 text-[10px]">
                  <div className="flex items-center justify-between border-b border-purple-500/30 pb-1">
                    <span className="font-black text-purple-200 uppercase">🛠️ Pruebas desarrollador</span>
                    <button type="button" onClick={() => setMostrarDebug(false)} className="text-purple-200 hover:text-white font-black px-1.5">✕</button>
                  </div>
                  <div className="flex flex-wrap items-center gap-1">
                    <span className="font-black text-purple-300 mr-1">Clima:</span>
                    {CLIMAS_DEBUG.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setClimaDebugId(c.id)}
                        className={`px-2 py-0.5 rounded font-bold border ${climaDebugId === c.id ? 'bg-purple-600 border-purple-300 text-white' : 'bg-[#241b2c] border-purple-500/40 text-purple-100'}`}
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-1">
                    <span className="font-black text-cyan-300 mr-1">Suciedad:</span>
                    <button type="button" onClick={() => aplicarPruebaDev({ higiene: 100, durmiendo: false, arropado: false }, 'Higiene 100% (destellos)')} className="px-2 py-0.5 rounded font-bold bg-[#1c2833] border border-cyan-500/40 text-cyan-100">✨ 100%</button>
                    <button type="button" onClick={() => aplicarPruebaDev({ higiene: 70, durmiendo: false, arropado: false }, 'Higiene 70% (polvo ligero)')} className="px-2 py-0.5 rounded font-bold bg-[#1c2833] border border-cyan-500/40 text-cyan-100">🌫️ 70%</button>
                    <button type="button" onClick={() => aplicarPruebaDev({ higiene: 45, durmiendo: false, arropado: false }, 'Higiene 45% (manchas medias)')} className="px-2 py-0.5 rounded font-bold bg-[#1c2833] border border-cyan-500/40 text-cyan-100">🟤 45%</button>
                    <button type="button" onClick={() => aplicarPruebaDev({ higiene: 20, durmiendo: false, arropado: false }, 'Higiene 20% (muy sucio + moscas)')} className="px-2 py-0.5 rounded font-bold bg-[#1c2833] border border-cyan-500/40 text-cyan-100">🪰 20%</button>
                  </div>
                  <div className="flex flex-wrap items-center gap-1">
                    <span className="font-black text-amber-300 mr-1">Ánimo:</span>
                    <button type="button" onClick={() => aplicarPruebaDev({ hambre: 100, sed: 100, higiene: 100, alegria: 100, energia: 100, durmiendo: false, arropado: false }, 'Todo al 100%')} className="px-2 py-0.5 rounded font-bold bg-[#2a2015] border border-amber-500/40 text-amber-100">😊 100%</button>
                    <button type="button" onClick={() => aplicarPruebaDev({ hambre: 20, sed: 20, alegria: 20, higiene: 85, durmiendo: false, arropado: false }, 'Triste / hambre / sed')} className="px-2 py-0.5 rounded font-bold bg-[#2a2015] border border-amber-500/40 text-amber-100">😢 Triste</button>
                    <button type="button" onClick={() => aplicarPruebaDev({ energia: 10, durmiendo: false, arropado: false }, 'Energía 10% (cansado)')} className="px-2 py-0.5 rounded font-bold bg-[#2a2015] border border-amber-500/40 text-amber-100">🪫 Cansado</button>
                    <button type="button" onClick={() => aplicarPruebaDev({ durmiendo: true, arropado: false, energia: 50 }, 'Dormido en nido')} className="px-2 py-0.5 rounded font-bold bg-[#2a2015] border border-amber-500/40 text-amber-100">💤 Dormir</button>
                    <button type="button" onClick={() => aplicarPruebaDev({ vinculoXp: 500 }, 'Vínculo Nivel 5')} className="px-2 py-0.5 rounded font-bold bg-[#2a2015] border border-amber-500/40 text-amber-100">⭐ Nv.5</button>
                  </div>
                  <div className="flex flex-wrap items-center gap-1">
                    <span className="font-black text-emerald-300 mr-1">Piso:</span>
                    <button type="button" onClick={() => agregarDesorden('charco')} className="px-2 py-0.5 rounded font-bold bg-[#142a22] border border-emerald-500/40 text-emerald-100">+ 💧 Charco</button>
                    <button type="button" onClick={() => agregarDesorden('ramitas')} className="px-2 py-0.5 rounded font-bold bg-[#142a22] border border-emerald-500/40 text-emerald-100">+ 🌿 Ramitas</button>
                    <button type="button" onClick={() => aplicarPruebaDev({ comidaPlato: 0, aguaPlato: 0 }, 'Comedero y bebedero vacíos')} className="px-2 py-0.5 rounded font-bold bg-[#2a1a14] border border-orange-500/40 text-orange-100">🥣 Vaciar platos</button>
                    <button type="button" onClick={() => aplicarPruebaDev({ comidaPlato: 50, aguaPlato: 50 }, 'Platos a la mitad (50%)')} className="px-2 py-0.5 rounded font-bold bg-[#2a1a14] border border-orange-500/40 text-orange-100">🥣 50%</button>
                  </div>
                  <div className="flex flex-wrap items-center gap-1 pt-1 border-t border-purple-500/30">
                    <span className="font-black text-sky-300 mr-1">Bebedero:</span>
                    <button
                      type="button"
                      onClick={alternarFijarBeber}
                      className={`px-2 py-0.5 rounded font-bold border ${
                        fijarBeber
                          ? 'bg-sky-600 border-sky-200 text-white'
                          : 'bg-[#162636] border-sky-500/40 text-sky-100'
                      }`}
                    >
                      {fijarBeber ? '🔓 Soltar' : '📌 Fijar beber'}
                    </button>
                    {fijarBeber && (
                      <>
                        <button type="button" onClick={() => moverBeberDebug(-5, 0)} className="px-1.5 py-0.5 rounded font-bold bg-[#1c2833] border border-sky-500/40 text-sky-100">← X</button>
                        <button type="button" onClick={() => moverBeberDebug(5, 0)} className="px-1.5 py-0.5 rounded font-bold bg-[#1c2833] border border-sky-500/40 text-sky-100">X →</button>
                        <button type="button" onClick={() => moverBeberDebug(0, -5)} className="px-1.5 py-0.5 rounded font-bold bg-[#1c2833] border border-sky-500/40 text-sky-100">↑ Y</button>
                        <button type="button" onClick={() => moverBeberDebug(0, 5)} className="px-1.5 py-0.5 rounded font-bold bg-[#1c2833] border border-sky-500/40 text-sky-100">Y ↓</button>
                        <button type="button" onClick={() => moverBeberDebug(0, 0, -0.04)} className="px-1.5 py-0.5 rounded font-bold bg-[#1c2833] border border-sky-500/40 text-sky-100">Esc -</button>
                        <button type="button" onClick={() => moverBeberDebug(0, 0, 0.04)} className="px-1.5 py-0.5 rounded font-bold bg-[#1c2833] border border-sky-500/40 text-sky-100">Esc +</button>
                        <span className="w-full text-[9px] font-mono text-sky-200 mt-0.5 select-all">
                          {`beber: { x: ${posBeberDebug.x}, y: ${posBeberDebug.y}, facing: -1, escala: ${posBeberDebug.escala} }`}
                        </span>
                      </>
                    )}
                  </div>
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
                    onClick={() => setPelotaCol((prev) => (prev === 1 ? 3 : 1))}
                    title="Cambiar color de pelota (alto contraste)"
                    className="arca-btn-retro rounded-md px-2 py-0.5 text-[10px] font-black text-amber-100"
                  >
                    {pelotaCol === 3 ? '🔵 Azul' : '🔴 Roja'}
                  </button>
                  <button
                    type="button"
                    onClick={() => terminarJuegoPelota('manual')}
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
                onClick={() => dispararAccion('dejar_comida')}
                className="arca-btn-retro rounded-lg py-1 px-2.5 text-[10px] font-extrabold text-emerald-200"
              >
                🧺 Dejar comida ({mascota.comidaPlato ?? 100}%)
              </button>
              <button
                type="button"
                onClick={() => dispararAccion('dejar_agua')}
                className="arca-btn-retro rounded-lg py-1 px-2.5 text-[10px] font-extrabold text-sky-200"
              >
                🪣 Dejar agua ({mascota.aguaPlato ?? 100}%)
              </button>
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