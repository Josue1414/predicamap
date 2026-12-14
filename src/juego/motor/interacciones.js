import { LISTA_ANIMALES } from '../../utilidades/animalitos';
import { llamarParejaAComer, acariciarPareja, pausarFamiliarCharla } from '../iaEntidades';
import { obtenerCharlaFamiliar } from '../ia/dialogosFamilia';
import { acariciarLupislupis } from '../iaLupislupis';
import { ZOOM_LEVELS, obtenerCorralAnimal } from '../mapaArca';

export function crearInteraccionesMotor(motor, acciones) {
  const {
    audio, canvas, desbloqueadosSet, estado, instanciasAnimales,
    lupislupis, noah, propsRef
  } = motor;
  const mostrarToast = (texto) => propsRef.current.alMostrarToast?.(texto);

  const ejecutarAccion = () => {
    if (estado.dialogoAbierto) {
      if (propsRef.current.alAvanzarDialogo) {
        propsRef.current.alAvanzarDialogo();
      } else {
        acciones.cerrarDialogoYCharla();
        propsRef.current.alCerrarDialogo?.();
      }
      return;
    }

    const objetivo = estado.objetivoInteraccion;
    if (!objetivo) return;

    if (objetivo.tipo === 'escalera') {
      acciones.cambiarPiso(objetivo.data.destino, {
        x: objetivo.data.spawnX,
        y: objetivo.data.spawnY
      });
      return;
    }

    if (objetivo.tipo === 'bitacora') {
      if (propsRef.current.alAbrirBitacora) propsRef.current.alAbrirBitacora();
      else propsRef.current.alAbrirColeccion?.();
      return;
    }

    if (objetivo.tipo === 'comedor') {
      acciones.iniciarAccionNoe('comiendo', 2.8);
      acciones.lanzarParticulas(noah.x + 12, noah.y - 10, 6);
      audio.chime();
      mostrarToast(`🍞 ¡${noah.nombre} disfruta pan recién horneado y agua fresca!`);
      return;
    }

    if (objetivo.tipo === 'ventanal') {
      estado.palomaEvento = { activo: true, t: 0 };
      acciones.iniciarAccionNoe('hablar', 2.4);
      propsRef.current.alMostrarDialogo?.({
        titulo: 'El gran ventanal',
        icono: '🕊️',
        badge: 'Un mensaje de esperanza',
        texto: `${noah.nombre} deja que la paloma salga del Arca en busca de tierra firme.`
      });
      estado.dialogoAbierto = true;
      audio.paloma();
      return;
    }

    if (objetivo.tipo === 'cama_noe') {
      if (noah.accion === 'dormir') return;
      const cama = objetivo.data;
      noah.posAntesDormir = { x: noah.x, y: noah.y };
      noah.x = Math.round(cama.x + cama.w / 2 - noah.w / 2);
      noah.y = Math.round(cama.y + cama.h / 2 - 4);
      estado.descansoTimer = 15;
      acciones.iniciarAccionNoe('dormir', 15);
      audio.chime();
      mostrarToast(`💤 ${noah.nombre} sube a la cama a descansar... (muévete para despertar)`);
      return;
    }

    if (objetivo.tipo === 'npc') {
      const familiar = objetivo.data;
      const charla = obtenerCharlaFamiliar(familiar);
      pausarFamiliarCharla(familiar, noah.x + noah.w / 2);
      acciones.iniciarAccionNoe('hablar', 999, familiar.x + 12);
      propsRef.current.alMostrarDialogo?.({
        npcId: familiar.id,
        titulo: familiar.nombre,
        icono: familiar.icono,
        badge: familiar.actividad || 'A bordo',
        texto: charla.texto,
        temas: charla.temas,
        esJugable: acciones.personajesJugables().includes(familiar.id),
        meta: `Platicando en el Piso ${familiar.piso}.`
      });
      estado.dialogoAbierto = true;
      audio.pop();
      return;
    }

    if (objetivo.tipo === 'lupislupis') {
      acciones.iniciarAccionNoe('acariciar', 2.6, objetivo.data.x + 12);
      acariciarLupislupis(lupislupis, noah.x + noah.w / 2);
      propsRef.current.alMostrarDialogo?.({
        titulo: 'Lupislupis',
        icono: '🐰',
        badge: lupislupis.actividad || 'Amiga del Arca',
        texto: lupislupis.dialogo
      });
      estado.dialogoAbierto = true;
      audio.pop();
      return;
    }

    if (objetivo.tipo === 'prop') {
      const prop = objetivo.data;
      if (prop.accion === 'hay' || prop.accion === 'water') {
        if (noah.carrying) {
          mostrarToast(`Primero entrega lo que ${noah.nombre} ya está llevando.`);
          return;
        }
        noah.carrying = prop.accion;
        propsRef.current.alCambiarCarga?.(noah.carrying);
        audio.pop();
      } else if (prop.msg) {
        acciones.iniciarAccionNoe('hablar', 2.4, prop.x);
        propsRef.current.alMostrarDialogo?.({
          titulo: prop.nombre || 'Objeto del Arca',
          icono: '🔎',
          badge: 'En el Arca',
          texto: prop.msg
        });
        estado.dialogoAbierto = true;
      }
      return;
    }

    if (objetivo.tipo === 'corral') {
      const animal = objetivo.data;
      const corral = obtenerCorralAnimal(animal);
      const desbloqueado = desbloqueadosSet.has(animal.id);
      if (!desbloqueado) {
        acciones.iniciarAccionNoe('hablar', 2.4, corral.x + corral.w / 2);
        propsRef.current.alMostrarDialogo?.({
          titulo: animal.nombre,
          icono: animal.icono,
          badge: 'Bloqueado',
          texto: `La pareja de ${animal.nombre.toLowerCase()} llegará cuando completes la meta correspondiente.`,
          meta: animal.meta
        });
        estado.dialogoAbierto = true;
        return;
      }

      const jx = noah.x + noah.w / 2;
      const jy = noah.y + noah.h / 2;

      if (noah.carrying) {
        const carga = noah.carrying;
        noah.carrying = null;
        propsRef.current.alCambiarCarga?.(null);
        acciones.iniciarAccionNoe('acariciar', 2.0, corral.x + corral.w / 2);
        llamarParejaAComer(instanciasAnimales, animal.id);
        mostrarToast(carga === 'hay'
          ? `🌾 ${noah.nombre} dejó heno fresco para ${animal.nombre}.`
          : `💧 ${noah.nombre} llenó el bebedero de ${animal.nombre}.`);
        audio.chime();
        return;
      }

      acariciarPareja(instanciasAnimales, animal.id, jx, jy);
      const yaJuntoACerca = instanciasAnimales.find(
        (i) => i.especieId === animal.id && i.state === 'pet'
      );

      if (yaJuntoACerca) {
        noah.esperandoCaricia = null;
        acciones.iniciarAccionNoe('acariciar', 4.2, yaJuntoACerca.x);
      } else {
        noah.esperandoCaricia = {
          especieId: animal.id,
          lookX: corral.x + corral.w / 2,
          timeout: 11.0
        };
        acciones.iniciarAccionNoe('saludar', 0.9, corral.x + corral.w / 2);
      }

      propsRef.current.alMostrarDialogo?.({
        titulo: animal.nombre,
        icono: animal.icono,
        badge: 'Pareja desbloqueada',
        texto: `${animal.descripcion} ¡Se acercan contentos hacia ti para recibir caricias!`,
        curioso: animal.curioso,
        meta: animal.meta
      });
      estado.dialogoAbierto = true;
      audio.pop();
    }
  };

  const soltarCarga = () => {
    noah.carrying = null;
    propsRef.current.alCambiarCarga?.(null);
  };

  const llamarTodosAComer = () => {
    let count = 0;
    LISTA_ANIMALES.forEach((animal) => {
      if (animal.piso === estado.pisoActual && desbloqueadosSet.has(animal.id)) {
        llamarParejaAComer(instanciasAnimales, animal.id);
        count++;
      }
    });
    audio.campana();
    acciones.cancelarAccionNoe();
    acciones.iniciarAccionNoe('saludar', 1.4);
    mostrarToast(`🔔 ¡${count} parejas del Piso ${estado.pisoActual} van corriendo a comer!`);
  };

  const alternarAudio = () => {
    audio.activo = !audio.activo;
    if (audio.activo) {
      audio.init();
      audio.pop();
    }
    return audio.activo;
  };

  const siguienteZoom = () => {
    motor.zoomIndex = (motor.zoomIndex + 1) % ZOOM_LEVELS.length;
    motor.zoom = ZOOM_LEVELS[motor.zoomIndex];
    canvas.width = motor.zoom.viewW;
    canvas.height = motor.zoom.viewH;
    propsRef.current.alCambiarZoom?.(motor.zoom.label);
  };

  return {
    ejecutarAccion,
    soltarCarga,
    llamarTodosAComer,
    alternarAudio,
    siguienteZoom
  };
}
