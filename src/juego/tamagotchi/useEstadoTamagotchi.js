// src/juego/tamagotchi/useEstadoTamagotchi.js
import { useState, useEffect, useCallback } from 'react';
import localforage from 'localforage';
import {
  DIAS_DESCANSO_ABANDONO, HORAS_ABANDONO_EN_CERO,
  COSTO_ACORTAR_HOJAS, DIAS_REDUCIDOS_POR_CANJE,
  RASGOS_PERSONALIDAD, REGALOS_META_MENSUAL, obtenerNivelPorXp
} from './catalogoTamagotchi';

const LLAVE_STORAGE = 'predicamap_arca_tamagotchi';
const MS_HORA = 3600 * 1000;
const MS_DIA = 24 * MS_HORA;

const clamp = (v) => Math.max(0, Math.min(100, Math.round(v)));
const fechaHoy = () => new Date().toISOString().slice(0, 10);

function crearMascotaInicial(especieId, nombre) {
  const rasgo = RASGOS_PERSONALIDAD[Math.floor(Math.random() * RASGOS_PERSONALIDAD.length)];
  const now = Date.now();
  return {
    especieId,
    nombre,
    rasgoId: rasgo.id,
    adoptadoEn: now,
    ultimoUpdate: now,
    enCeroDesde: null,
    descansoHasta: null,
    durmiendo: false,
    arropado: false,
    hambre: 85,
    sed: 85,
    higiene: 90,
    alegria: 85,
    energia: 90,
    vinculoXp: 0,
    manjares: 1,
    regalos: [],
    insigniasMeta: [],
    ultimoTesoroFecha: null,
    recordPelota: 0,
    totalPasesPelota: 0
  };
}

function aplicarPasoTiempo(mascota, ahora) {
  if (!mascota) return mascota;
  if (mascota.descansoHasta) {
    if (ahora >= mascota.descansoHasta) {
      return {
        ...mascota,
        descansoHasta: null,
        enCeroDesde: null,
        durmiendo: false,
        arropado: false,
        ultimoUpdate: ahora,
        hambre: 80, sed: 80, higiene: 85, alegria: 80, energia: 85
      };
    }
    return mascota;
  }

  const horas = Math.max(0, (ahora - (mascota.ultimoUpdate || ahora)) / MS_HORA);
  if (horas < 0.02) return mascota;

  const hambre = clamp(mascota.hambre - horas * 2.1);
  const sed = clamp(mascota.sed - horas * 2.7);
  const higiene = clamp(mascota.higiene - horas * 1.5);
  const alegria = clamp(mascota.alegria - horas * 1.9);
  const energia = mascota.durmiendo
    ? clamp(mascota.energia + horas * 14)
    : clamp(mascota.energia - horas * 1.6);

  const critico = hambre === 0 && sed === 0 && alegria === 0;
  let enCeroDesde = mascota.enCeroDesde;
  let descansoHasta = null;

  if (critico) {
    if (!enCeroDesde) enCeroDesde = ahora;
    const horasEnCero = (ahora - enCeroDesde) / MS_HORA;
    if (horasEnCero >= HORAS_ABANDONO_EN_CERO) {
      descansoHasta = ahora + DIAS_DESCANSO_ABANDONO * MS_DIA;
    }
  } else {
    enCeroDesde = null;
  }

  const sigueDurmiendo = energia >= 100 ? false : mascota.durmiendo;

  return {
    ...mascota,
    hambre,
    sed,
    higiene,
    alegria,
    energia,
    durmiendo: sigueDurmiendo,
    arropado: sigueDurmiendo ? Boolean(mascota.arropado) : false,
    enCeroDesde,
    descansoHasta,
    ultimoUpdate: ahora
  };
}

const ESTADO_BASE = {
  activoId: null,
  mascotas: {},
  metasRegistradas: null,
  cofresPendientes: 0
};

export default function useEstadoTamagotchi(metasRealesCount = 0) {
  const [estado, setEstado] = useState(ESTADO_BASE);
  const [cargado, setCargado] = useState(false);

  const persistir = useCallback((actualizador) => {
    setEstado((prev) => {
      const sig = typeof actualizador === 'function' ? actualizador(prev) : actualizador;
      localforage.setItem(LLAVE_STORAGE, sig).catch(console.error);
      return sig;
    });
  }, []);

  useEffect(() => {
    let vivo = true;
    localforage.getItem(LLAVE_STORAGE)
      .then((guardado) => {
        if (!vivo) return;
        const ahora = Date.now();
        const base = guardado ? { ...ESTADO_BASE, ...guardado } : { ...ESTADO_BASE };
        const mascotasActualizadas = {};
        Object.entries(base.mascotas || {}).forEach(([id, m]) => {
          mascotasActualizadas[id] = aplicarPasoTiempo(m, ahora);
        });

        let metasRegistradas = base.metasRegistradas;
        let cofresPendientes = base.cofresPendientes || 0;
        if (metasRegistradas === null) {
          metasRegistradas = metasRealesCount;
        } else if (metasRealesCount > metasRegistradas && base.activoId) {
          cofresPendientes += (metasRealesCount - metasRegistradas);
          metasRegistradas = metasRealesCount;
        }

        const listo = { ...base, mascotas: mascotasActualizadas, metasRegistradas, cofresPendientes };
        setEstado(listo);
        localforage.setItem(LLAVE_STORAGE, listo).catch(console.error);
      })
      .catch(console.error)
      .finally(() => { if (vivo) setCargado(true); });
    return () => { vivo = false; };
  }, [metasRealesCount]);

  useEffect(() => {
    const id = setInterval(() => {
      const ahora = Date.now();
      persistir((prev) => {
        if (!prev.activoId || !prev.mascotas[prev.activoId]) return prev;
        return {
          ...prev,
          mascotas: {
            ...prev.mascotas,
            [prev.activoId]: aplicarPasoTiempo(prev.mascotas[prev.activoId], ahora)
          }
        };
      });
    }, 60000);
    return () => clearInterval(id);
  }, [persistir]);

  const adoptarOSeleccionar = useCallback((especieId, nombrePorDefecto) => {
    persistir((prev) => {
      const existente = prev.mascotas[especieId];
      const mascota = existente
        ? aplicarPasoTiempo(existente, Date.now())
        : crearMascotaInicial(especieId, nombrePorDefecto);
      return {
        ...prev,
        activoId: especieId,
        mascotas: { ...prev.mascotas, [especieId]: mascota }
      };
    });
  }, [persistir]);

  const renombrarCompanero = useCallback((especieId, nuevoNombre) => {
    const limpio = nuevoNombre.trim().slice(0, 18);
    if (!limpio) return;
    persistir((prev) => {
      const m = prev.mascotas[especieId];
      if (!m) return prev;
      return {
        ...prev,
        mascotas: { ...prev.mascotas, [especieId]: { ...m, nombre: limpio } }
      };
    });
  }, [persistir]);

  const ejecutarCuidado = useCallback((accionId, { esNoche = false, hayLluvia = false, usarManjar = false } = {}) => {
    const mActual = estado.activoId ? estado.mascotas[estado.activoId] : null;
    if (!mActual) return { ok: false, msg: 'Elige primero un compañero.' };
    if (mActual.descansoHasta && Date.now() < mActual.descansoHasta) {
      return { ok: false, msg: 'Está descansando en su corral con la familia de Noé.' };
    }

    const nivelAntes = obtenerNivelPorXp(mActual.vinculoXp).nivel;
    if (accionId === 'musica' && nivelAntes < 2) return { ok: false, msg: 'Se desbloquea en Nivel 2 de vínculo.' };
    if ((accionId === 'truco' || accionId === 'tesoro') && nivelAntes < 4) return { ok: false, msg: 'Se desbloquea en Nivel 4 de vínculo.' };
    if (accionId === 'abrazo' && nivelAntes < 5) return { ok: false, msg: 'Se desbloquea en Nivel 5 de vínculo.' };
    if (accionId === 'tesoro' && mActual.ultimoTesoroFecha === fechaHoy()) {
      return { ok: false, msg: 'Ya buscaron tesoros hoy. ¡Vuelvan mañana!' };
    }
    if (usarManjar && (mActual.manjares || 0) <= 0) {
      return { ok: false, msg: 'No tienes manjares especiales ahora.' };
    }

    const ahora = Date.now();
    const base = aplicarPasoTiempo(mActual, ahora);
    const sig = { ...base, ultimoUpdate: ahora, enCeroDesde: null };
    let xpGanado = 8;
    let hojasGanadas = 0;
    let msg = '';

    if (usarManjar) {
      sig.manjares = Math.max(0, (sig.manjares || 0) - 1);
      sig.hambre = 100;
      sig.sed = 100;
      sig.alegria = 100;
      sig.energia = Math.max(sig.energia, 90);
      sig.durmiendo = false;
      sig.arropado = false;
      xpGanado = 25;
      msg = `✨ ¡A ${sig.nombre} le fascinó su manjar especial!`;
    } else if (accionId === 'comer') {
      sig.hambre = clamp(sig.hambre + 30);
      sig.alegria = clamp(sig.alegria + 6);
      sig.durmiendo = false;
      sig.arropado = false;
      msg = `🎋 ${sig.nombre} saborea su alimento fresco.`;
    } else if (accionId === 'beber') {
      sig.sed = clamp(sig.sed + 35);
      sig.durmiendo = false;
      sig.arropado = false;
      msg = `💧 ${sig.nombre} bebe agua limpia de su bebedero.`;
    } else if (accionId === 'banar') {
      sig.higiene = clamp(sig.higiene + 20);
      sig.alegria = clamp(sig.alegria + 5);
      sig.durmiendo = false;
      sig.arropado = false;
      xpGanado = 6;
      msg = `🫧 ${sig.nombre} disfruta su baño. ¡Frota sobre él para ayudarle a terminar más rápido!`;
    } else if (accionId === 'jugar') {
      if (sig.energia < 15) return { ok: false, msg: `${sig.nombre} tiene sueño. Déjalo descansar primero.` };
      sig.alegria = clamp(sig.alegria + 20);
      sig.energia = clamp(sig.energia - 10);
      sig.higiene = clamp(sig.higiene - 6);
      sig.hambre = clamp(sig.hambre - 5);
      sig.durmiendo = false;
      sig.arropado = false;
      xpGanado = 10;
      msg = `🪢 ¡Qué divertido juego con la pelota de cuerda!`;
    } else if (accionId === 'feliz') {
      sig.alegria = clamp(sig.alegria + 18);
      sig.durmiendo = false;
      sig.arropado = false;
      xpGanado = 12;
      msg = `💛 ${sig.nombre} ronronea feliz con tus caricias.`;
    } else if (accionId === 'arropar') {
      sig.alegria = clamp(sig.alegria + (hayLluvia || esNoche ? 22 : 12));
      sig.energia = clamp(sig.energia + 22);
      // Si ya dormía sobre el heno, se queda arropado hasta despertar
      sig.arropado = Boolean(sig.durmiendo);
      xpGanado = hayLluvia || esNoche ? 16 : 10;
      msg = sig.durmiendo
        ? `🧣 ${sig.nombre} quedó bien arropado en su heno hasta despertar.`
        : (hayLluvia || esNoche
          ? `🧣 ${sig.nombre} se siente seguro y calientito con su manta.`
          : `🧣 Arropaste con cariño a ${sig.nombre}.`);
    } else if (accionId === 'dormir') {
      sig.durmiendo = !sig.durmiendo;
      if (!sig.durmiendo) sig.arropado = false;
      xpGanado = 4;
      msg = sig.durmiendo
        ? `💤 ${sig.nombre} se acurruca a dormir en su nido de paja.`
        : `☀️ ¡Buenos días, ${sig.nombre}!`;
    } else if (accionId === 'musica') {
      sig.alegria = clamp(sig.alegria + 22);
      sig.energia = clamp(sig.energia + 8);
      sig.durmiendo = false;
      sig.arropado = false;
      xpGanado = 14;
      msg = `🎶 ${sig.nombre} mueve la cabecita al ritmo de la flauta de madera.`;
    } else if (accionId === 'truco') {
      if (sig.energia < 12) return { ok: false, msg: `${sig.nombre} está cansado para hacer piruetas.` };
      sig.alegria = clamp(sig.alegria + 26);
      sig.energia = clamp(sig.energia - 10);
      sig.durmiendo = false;
      sig.arropado = false;
      xpGanado = 18;
      msg = `🤸 ¡${sig.nombre} dio una voltereta y te saludó feliz!`;
    } else if (accionId === 'tesoro') {
      sig.ultimoTesoroFecha = fechaHoy();
      sig.alegria = clamp(sig.alegria + 15);
      sig.higiene = clamp(sig.higiene - 10);
      sig.durmiendo = false;
      sig.arropado = false;
      hojasGanadas = 5 + Math.floor(Math.random() * 6);
      xpGanado = 16;
      msg = `🌿 ¡${sig.nombre} encontró ${hojasGanadas} Hojas de Olivo entre la paja!`;
    } else if (accionId === 'abrazo') {
      sig.alegria = 100;
      sig.durmiendo = false;
      sig.arropado = false;
      xpGanado = 20;
      msg = `🌸 ¡${sig.nombre} te dio un gran abrazo de corazón!`;
    }

    sig.vinculoXp = (sig.vinculoXp || 0) + xpGanado;
    const nivelDespues = obtenerNivelPorXp(sig.vinculoXp).nivel;

    persistir((prev) => ({
      ...prev,
      mascotas: { ...prev.mascotas, [sig.especieId]: sig }
    }));

    return {
      ok: true,
      msg,
      hojasGanadas,
      subioNivel: nivelDespues > nivelAntes,
      nuevoNivel: nivelDespues
    };
  }, [estado.activoId, estado.mascotas, persistir]);

  const finalizarBano = useCallback(() => {
    const mActual = estado.activoId ? estado.mascotas[estado.activoId] : null;
    if (!mActual) return null;

    const nivelAntes = obtenerNivelPorXp(mActual.vinculoXp).nivel;
    const sig = {
      ...mActual,
      higiene: 100,
      alegria: clamp(mActual.alegria + 12),
      vinculoXp: (mActual.vinculoXp || 0) + 12,
      durmiendo: false,
      arropado: false,
      ultimoUpdate: Date.now()
    };
    const nivelDespues = obtenerNivelPorXp(sig.vinculoXp).nivel;

    persistir((prev) => ({
      ...prev,
      mascotas: { ...prev.mascotas, [sig.especieId]: sig }
    }));

    return {
      msg: `🫧✨ ¡${sig.nombre} quedó reluciente y suavecito!`,
      subioNivel: nivelDespues > nivelAntes,
      nuevoNivel: nivelDespues
    };
  }, [estado.activoId, estado.mascotas, persistir]);

  const registrarPasePelota = useCallback((pasesSesion) => {
    const mActual = estado.activoId ? estado.mascotas[estado.activoId] : null;
    if (!mActual) return null;

    const nivelAntes = obtenerNivelPorXp(mActual.vinculoXp).nivel;
    const recordAnterior = mActual.recordPelota || 0;
    const nuevoRecord = pasesSesion > recordAnterior;
    const hojasGanadas = pasesSesion > 0 && pasesSesion % 5 === 0 ? 1 : 0;

    const sig = {
      ...mActual,
      alegria: clamp(mActual.alegria + 2),
      energia: clamp(mActual.energia - (mActual.energia > 15 ? 1 : 0)),
      vinculoXp: (mActual.vinculoXp || 0) + 2,
      recordPelota: Math.max(recordAnterior, pasesSesion),
      totalPasesPelota: (mActual.totalPasesPelota || 0) + 1,
      ultimoUpdate: Date.now()
    };

    const nivelDespues = obtenerNivelPorXp(sig.vinculoXp).nivel;

    persistir((prev) => ({
      ...prev,
      mascotas: { ...prev.mascotas, [sig.especieId]: sig }
    }));

    return {
      record: sig.recordPelota,
      nuevoRecord: nuevoRecord && recordAnterior > 0,
      hojasGanadas,
      subioNivel: nivelDespues > nivelAntes,
      nuevoNivel: nivelDespues
    };
  }, [estado.activoId, estado.mascotas, persistir]);

  const acortarDescansoConTrivia = useCallback((especieId, gastarHojasFn) => {
    const m = estado.mascotas[especieId];
    if (!m?.descansoHasta) return { ok: false, msg: 'No está en descanso.' };
    if (!gastarHojasFn?.(COSTO_ACORTAR_HOJAS)) {
      return { ok: false, msg: `Necesitas ${COSTO_ACORTAR_HOJAS} 🌿 de la Trivia Bíblica.` };
    }
    const ahora = Date.now();
    const nuevoHasta = m.descansoHasta - DIAS_REDUCIDOS_POR_CANJE * MS_DIA;
    const recuperado = nuevoHasta <= ahora;

    persistir((prev) => ({
      ...prev,
      mascotas: {
        ...prev.mascotas,
        [especieId]: recuperado
          ? {
            ...m, descansoHasta: null, enCeroDesde: null, arropado: false, ultimoUpdate: ahora,
            hambre: 80, sed: 80, higiene: 85, alegria: 80, energia: 85
          }
          : { ...m, descansoHasta: nuevoHasta }
      }
    }));

    return {
      ok: true,
      msg: recuperado
        ? `🎉 ¡${m.nombre} ya está listo para volver contigo!`
        : `🌿 ¡Redujiste ${DIAS_REDUCIDOS_POR_CANJE} días del descanso de ${m.nombre}!`
    };
  }, [estado.mascotas, persistir]);

  const reclamarCofreMeta = useCallback(() => {
    const m = estado.activoId ? estado.mascotas[estado.activoId] : null;
    if (!m || estado.cofresPendientes <= 0) return null;

    const siguienteRegalo = REGALOS_META_MENSUAL.find((r) => !(m.regalos || []).includes(r.id));
    const mesTexto = new Date().toLocaleDateString('es-MX', { month: 'long', year: 'numeric' });
    const actualizado = {
      ...m,
      manjares: (m.manjares || 0) + 1,
      vinculoXp: (m.vinculoXp || 0) + 40,
      regalos: siguienteRegalo ? [...(m.regalos || []), siguienteRegalo.id] : (m.regalos || []),
      insigniasMeta: [...(m.insigniasMeta || []), `Meta ${mesTexto}`]
    };

    persistir((prev) => ({
      ...prev,
      cofresPendientes: Math.max(0, (prev.cofresPendientes || 1) - 1),
      mascotas: { ...prev.mascotas, [m.especieId]: actualizado }
    }));

    return {
      regalo: siguienteRegalo || null,
      msg: siguienteRegalo
        ? `🎁 Cofre de meta: recibiste "${siguienteRegalo.nombre}", +1 manjar y +40 vínculo.`
        : '🎁 Cofre de meta: recibiste +1 manjar especial y +40 de vínculo.'
    };
  }, [estado.activoId, estado.cofresPendientes, estado.mascotas, persistir]);

  const mascotaActiva = estado.activoId ? estado.mascotas[estado.activoId] || null : null;

  return {
    cargado,
    activoId: estado.activoId,
    mascotas: estado.mascotas,
    mascotaActiva,
    cofresPendientes: estado.cofresPendientes || 0,
    adoptarOSeleccionar,
    renombrarCompanero,
    ejecutarCuidado,
    finalizarBano,
    registrarPasePelota,
    acortarDescansoConTrivia,
    reclamarCofreMeta
  };
}