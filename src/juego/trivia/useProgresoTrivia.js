// src/juego/trivia/useProgresoTrivia.js
import { useState, useEffect, useCallback } from 'react';
import localforage from 'localforage';
import { RECOMPENSAS_TRIVIA } from './index';

const LLAVE_TRIVIA = 'predicamap_arca_trivia';

const ESTADO_INICIAL = {
  hojasOlivo: 0,
  respondidasIds: [],
  rachaActual: 0,
  mejorRacha: 0,
  recompensasIds: []
};

export default function useProgresoTrivia() {
  const [progreso, setProgreso] = useState(ESTADO_INICIAL);
  const [cargado, setCargado] = useState(false);

  useEffect(() => {
    let activo = true;
    localforage.getItem(LLAVE_TRIVIA)
      .then((guardado) => {
        if (activo && guardado) {
          setProgreso({ ...ESTADO_INICIAL, ...guardado });
        }
      })
      .catch(console.error)
      .finally(() => { if (activo) setCargado(true); });
    return () => { activo = false; };
  }, []);

  const guardar = useCallback((actualizador) => {
    setProgreso((prev) => {
      const siguiente = typeof actualizador === 'function' ? actualizador(prev) : actualizador;
      localforage.setItem(LLAVE_TRIVIA, siguiente).catch(console.error);
      return siguiente;
    });
  }, []);

  const registrarRespuesta = useCallback((preguntaId, esCorrecta, puntosBase) => {
    let resultado = { ganado: 0, bonoRacha: 0, yaRespondida: false };
    guardar((prev) => {
      if (!esCorrecta) {
        return { ...prev, rachaActual: 0 };
      }
      const yaRespondida = prev.respondidasIds.includes(preguntaId);
      const nuevaRacha = prev.rachaActual + 1;
      const mejorRacha = Math.max(prev.mejorRacha, nuevaRacha);
      // Si ya la respondió antes, da 2 🌿 de repaso; si es nueva, da el premio completo
      const ganado = yaRespondida ? 2 : puntosBase;
      const bonoRacha = (!yaRespondida && nuevaRacha > 0 && nuevaRacha % 5 === 0) ? 15 : 0;
      resultado = { ganado, bonoRacha, yaRespondida };

      return {
        ...prev,
        hojasOlivo: prev.hojasOlivo + ganado + bonoRacha,
        respondidasIds: yaRespondida ? prev.respondidasIds : [...prev.respondidasIds, preguntaId],
        rachaActual: nuevaRacha,
        mejorRacha
      };
    });
    return resultado;
  }, [guardar]);

  const canjearRecompensa = useCallback((recompensaId) => {
    const rec = RECOMPENSAS_TRIVIA.find((r) => r.id === recompensaId);
    if (!rec) return { ok: false, msg: 'Recompensa no encontrada.' };

    let exito = false;
    guardar((prev) => {
      if (prev.recompensasIds.includes(recompensaId) || prev.hojasOlivo < rec.costo) {
        return prev;
      }
      exito = true;
      return {
        ...prev,
        hojasOlivo: prev.hojasOlivo - rec.costo,
        recompensasIds: [...prev.recompensasIds, recompensaId]
      };
    });

    return exito
      ? { ok: true, msg: `¡Desbloqueaste ${rec.titulo}!`, recompensa: rec }
      : { ok: false, msg: 'Necesitas más Hojas de Olivo.' };
  }, [guardar]);

  const animalesDesbloqueadosPorTrivia = RECOMPENSAS_TRIVIA
    .filter((r) => r.tipo === 'animal' && progreso.recompensasIds.includes(r.id))
    .map((r) => r.animalId);

  const agregarHojasOlivo = useCallback((cantidad) => {
    if (!cantidad || cantidad <= 0) return;
    guardar((prev) => ({ ...prev, hojasOlivo: prev.hojasOlivo + cantidad }));
  }, [guardar]);

  const gastarHojasOlivo = useCallback((cantidad) => {
    if (!cantidad || cantidad <= 0 || progreso.hojasOlivo < cantidad) return false;
    guardar((prev) => (
      prev.hojasOlivo < cantidad ? prev : { ...prev, hojasOlivo: prev.hojasOlivo - cantidad }
    ));
    return true;
  }, [guardar, progreso.hojasOlivo]);

  return {
    ...progreso,
    cargado,
    animalesDesbloqueadosPorTrivia,
    registrarRespuesta,
    canjearRecompensa,
    agregarHojasOlivo,
    gastarHojasOlivo
  };
}