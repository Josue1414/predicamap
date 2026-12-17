// src/juego/tamagotchi/EscenarioCompanero/controlMovimiento.js
import { ESTACION_POR_ACCION, clamp } from './escenarioUtils';

export function crearControladorMovimiento({ estaciones, areaCaminable, pelota }) {
  const estado = {
    destino: null,
    facing: 1,
    escalaActual: 1,
    paseoTimer: 3.5,
    enEstacionActual: 'centro',
    ultimaAccionProp: ''
  };

  const elegirPaseoLibre = () => ({
    x: areaCaminable.minX + Math.random() * (areaCaminable.maxX - areaCaminable.minX),
    y: areaCaminable.minY + Math.random() * (areaCaminable.maxY - areaCaminable.minY),
    esPaseo: true
  });

  const sacarDeTinaAlPiso = (pos) => {
    if (estado.enEstacionActual !== 'banar') return;
    const entrada = estaciones.banar?.entrada;
    if (entrada) {
      pos.x = entrada.x;
      pos.y = entrada.y;
    }
    estado.escalaActual = 1;
    estado.enEstacionActual = null;
  };

  const actualizar = (dt, accionActual, pos, estaDurmiendo = false, modoPelota = 'lanzar') => {
    if (accionActual !== estado.ultimaAccionProp) {
      estado.ultimaAccionProp = accionActual;

      if (accionActual === 'jugar') {
        const veniaDeBano = estado.enEstacionActual === 'banar';
        const veniaDeDormir = estado.enEstacionActual === 'dormir';
        if (veniaDeBano) sacarDeTinaAlPiso(pos);
        estado.enEstacionActual = null;
        estado.escalaActual = 1;
        if (veniaDeDormir) {
          pos.x = estaciones.centro.x;
          pos.y = estaciones.centro.y;
        }
        estado.destino = null;
        if (!pelota.estaActivo()) pelota.iniciar(pos.x, pos.y);
      } else {
        if (pelota.estaActivo()) pelota.detener();

        if (accionActual === 'arropar') {
          if (estaDurmiendo) {
            if (estado.enEstacionActual !== 'dormir') {
              const est = estaciones.dormir;
              estado.destino = { x: est.x, y: est.y, facingFin: est.facing, escalaFin: est.escala || 1, estId: 'dormir' };
            } else {
              estado.destino = null;
            }
          } else if (estado.enEstacionActual === 'banar') {
            sacarDeTinaAlPiso(pos);
            estado.destino = null;
          } else {
            estado.destino = null;
          }
        } else {
          if (estado.enEstacionActual === 'banar' && accionActual !== 'banar') {
            sacarDeTinaAlPiso(pos);
          }
          const enMueble = estado.enEstacionActual === 'banar'
            || estado.enEstacionActual === 'dormir'
            || estado.enEstacionActual === 'beber'
            || estado.enEstacionActual === 'comer';
          const estId = ESTACION_POR_ACCION[accionActual];
          if (estId && estaciones[estId]) {
            const debeIr = estId !== 'centro' || enMueble || accionActual === 'abrazo';
            if (debeIr) {
              const est = estaciones[estId];
              estado.destino = estId === 'banar' && est.entrada && estado.enEstacionActual !== 'banar'
                ? {
                  x: est.entrada.x,
                  y: est.entrada.y,
                  saltarA: est,
                  facingFin: est.facing,
                  escalaFin: est.escala || 1,
                  estId: 'banar'
                }
                : accionActual === 'abrazo'
                  ? {
                    x: est.x,
                    y: Math.min(areaCaminable.maxY - 8, est.y + 36),
                    facingFin: 1,
                    escalaFin: 1,
                    estId: 'centro'
                  }
                  : { x: est.x, y: est.y, facingFin: est.facing, escalaFin: est.escala || 1, estId };
            }
          } else if (accionActual === 'idle' && enMueble) {
            const dest = estado.enEstacionActual === 'beber'
              ? { x: 325, y: 448, facingFin: 1, escalaFin: 1, estId: null }
              : { x: estaciones.centro.x, y: estaciones.centro.y, facingFin: 1, escalaFin: 1, estId: 'centro' };
            estado.destino = dest;
          }
        }
      }
    }

    if (pelota.estaActivo()) {
      const res = pelota.actualizar(dt, pos, accionActual === 'jugar', modoPelota);
      if (res) {
        if (res.facingForzado) estado.facing = res.facingForzado;
        if (res.animForzada) return res.animForzada;
        if (res.destino) {
          const dx = res.destino.x - pos.x;
          const dy = res.destino.y - pos.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 14) {
            const corriendo = dist > 115;
            const vel = corriendo ? 195 : 145;
            if (Math.abs(dx) > 4) estado.facing = dx < 0 ? -1 : 1;
            pos.x += (dx / dist) * vel * dt;
            pos.y += (dy / dist) * vel * dt;
            estado.escalaActual += (1 - estado.escalaActual) * Math.min(1, dt * 6);
            return corriendo ? 'correr' : 'caminar';
          }
        }
        return 'idle';
      }
    }

    const puedePasear = accionActual === 'idle' || accionActual === 'sucio' || accionActual === 'triste';
    if (!estado.destino && puedePasear) {
      estado.paseoTimer -= dt;
      if (estado.paseoTimer <= 0) {
        estado.destino = elegirPaseoLibre();
        estado.paseoTimer = 4.5 + Math.random() * 4;
      }
    }

    let moviendose = false;
    let corriendo = false;
    if (estado.destino) {
      const dx = estado.destino.x - pos.x;
      const dy = estado.destino.y - pos.y;
      const dist = Math.hypot(dx, dy);
      const decaido = accionActual === 'triste' || accionActual === 'sucio';
      corriendo = !decaido && !estado.destino.esPaseo && dist > 190;
      const velBase = estado.destino.esPaseo ? 95 : (corriendo ? 235 : 175);
      const vel = decaido ? velBase * 0.65 : velBase;
      if (dist <= vel * dt + 2) {
        if (estado.destino.saltarA) {
          pos.x = estado.destino.saltarA.x;
          pos.y = estado.destino.saltarA.y;
        } else {
          pos.x = estado.destino.x;
          pos.y = estado.destino.y;
        }
        if (estado.destino.facingFin) estado.facing = estado.destino.facingFin;
        estado.escalaActual = estado.destino.escalaFin || 1;
        estado.enEstacionActual = estado.destino.estId || null;
        estado.destino = null;
      } else {
        if (Math.abs(dx) > 4) estado.facing = dx < 0 ? -1 : 1;
        pos.x += (dx / dist) * vel * dt;
        pos.y += (dy / dist) * vel * dt;
        const esAjusteSprite = estado.destino.estId === 'beber' || estado.destino.estId === 'comer';
        const objetivoEscala = (!esAjusteSprite && dist <= 75) ? (estado.destino.escalaFin || 1) : 1;
        estado.escalaActual += (objetivoEscala - estado.escalaActual) * Math.min(1, dt * 6);
        moviendose = true;
      }
    }
    if (!estado.destino && estado.enEstacionActual === 'beber' && accionActual === 'beber' && estaciones.beber) {
      pos.x = estaciones.beber.x;
      pos.y = estaciones.beber.y;
      estado.escalaActual = estaciones.beber.escala || 1;
    }
    return moviendose ? (corriendo ? 'correr' : 'caminar') : accionActual;
  };

  return {
    estado,
    actualizar,
    ponerDestinoLibre: (x, y) => {
      estado.destino = {
        x: clamp(x, areaCaminable.minX, areaCaminable.maxX),
        y: clamp(y, areaCaminable.minY, areaCaminable.maxY),
        esPaseo: true
      };
      estado.enEstacionActual = null;
      estado.paseoTimer = 5.5;
    }
  };
}