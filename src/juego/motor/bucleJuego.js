import { actualizarIAAnimales, actualizarIAFamiliares } from '../iaEntidades';
import { actualizarIALupislupis } from '../iaLupislupis';
import { WORLD_W, WORLD_H, ZOOM_LEVELS, buscarObjetivoInteraccion } from '../mapaArca';
import { renderizarEscenaArca } from '../renderizadorArca';
import { calcularVistaResponsiva } from './configuracion';

export function iniciarBucleJuego(motor, acciones) {
  let rafId;
  let ultimoFrame = 0;
  const {
    assets, canvas, contextoCanvas, desbloqueadosSet, estado,
    instanciasAnimales, lupislupis, noah, propsRef
  } = motor;

  const actualizar = (dt) => {
    estado.tiempo += dt;
    const familiaresVisibles = acciones.obtenerFamiliaresVisibles();
    actualizarIAAnimales(instanciasAnimales, dt, desbloqueadosSet, estado.pisoActual, (x, y, cantidad) => {
      for (let i = 0; i < cantidad; i++) {
        estado.particulas.push({ x: x + Math.random() * 18, y: y + Math.random() * 12, esBrillo: false, vida: 0.7 });
      }
    });
    acciones.actualizarAccionNoe(dt);
    acciones.moverNoe(dt);
    actualizarIAFamiliares(familiaresVisibles, motor.grids, dt);
    actualizarIALupislupis(lupislupis, motor.grids, dt);
    estado.descansoTimer = Math.max(0, estado.descansoTimer - dt);
    estado.particulas = estado.particulas
      .map((particula) => ({ ...particula, vida: particula.vida - dt, y: particula.y - dt * 12 }))
      .filter((particula) => particula.vida > 0);
    if (estado.transicionAlpha > 0) estado.transicionAlpha = Math.max(0, estado.transicionAlpha - dt);
    if (estado.palomaEvento.activo) {
      estado.palomaEvento.t += dt;
      if (estado.palomaEvento.t > 4.4) {
        estado.palomaEvento = { activo: false, t: 0 };
        if (!motor.palomaLista) {
          motor.palomaLista = true;
          propsRef.current.alMostrarToast?.('La paloma regresó con una hoja de olivo. ¡Hay esperanza!');
        }
      }
    }

    const objetivo = buscarObjetivoInteraccion(
      estado.pisoActual,
      noah,
      desbloqueadosSet,
      familiaresVisibles,
      assets.props,
      lupislupis
    );
    if (objetivo?.label !== estado.objetivoInteraccion?.label) {
      estado.objetivoInteraccion = objetivo;
      propsRef.current.alCambiarObjetivo?.(objetivo?.label || '');
    } else {
      estado.objetivoInteraccion = objetivo;
    }

    const jugables = acciones.personajesJugables();
    const estadoFamilia = [
      ...familiaresVisibles.map((f) => ({
        id: f.id, nombre: f.nombre, icono: f.icono, piso: f.piso,
        esJugable: jugables.includes(f.id),
        actividad: f.enCharla ? `Platicando con ${noah.nombre}` : f.actividad
      })),
      {
        id: lupislupis.id, nombre: lupislupis.nombre, icono: lupislupis.icono,
        piso: lupislupis.piso, esJugable: false, actividad: lupislupis.actividad
      }
    ];
    const familiaSnapshot = JSON.stringify(estadoFamilia);
    if (familiaSnapshot !== motor.ultimaFamiliaSnapshot) {
      motor.ultimaFamiliaSnapshot = familiaSnapshot;
      propsRef.current.alActualizarFamilia?.(estadoFamilia);
    }

    estado.camX = Math.max(0, Math.min(WORLD_W - motor.zoom.viewW, noah.x + noah.w / 2 - motor.zoom.viewW / 2));
    estado.camY = Math.max(0, Math.min(WORLD_H - motor.zoom.viewH, noah.y + noah.h / 2 - motor.zoom.viewH / 2));
    renderizarEscenaArca({
      ctx: contextoCanvas,
      zoom: motor.zoom,
      estado,
      noah,
      assets,
      instanciasAnimales,
      familiares: familiaresVisibles,
      lupislupis,
      desbloqueadosSet
    });
  };

  const frame = (timestamp) => {
    const dt = ultimoFrame ? Math.min((timestamp - ultimoFrame) / 1000, 0.05) : 0;
    ultimoFrame = timestamp;
    desbloqueadosSet.clear();
    propsRef.current.desbloqueadosIds.forEach((id) => desbloqueadosSet.add(id));

    const vista = calcularVistaResponsiva(ZOOM_LEVELS[motor.zoomIndex], canvas);
    if (canvas.width !== vista.viewW || canvas.height !== vista.viewH) {
      motor.zoom = vista;
      canvas.width = vista.viewW;
      canvas.height = vista.viewH;
    }

    if (!propsRef.current.modalBloqueante) {
      actualizar(dt);
    } else {
      renderizarEscenaArca({
        ctx: contextoCanvas,
        zoom: motor.zoom,
        estado,
        noah,
        assets,
        instanciasAnimales,
        familiares: acciones.obtenerFamiliaresVisibles(),
        lupislupis,
        desbloqueadosSet
      });
    }
    rafId = requestAnimationFrame(frame);
  };

  rafId = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(rafId);
}
