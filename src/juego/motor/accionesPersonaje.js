import { SPRITES_FAMILIA } from '../../utilidades/animalitos';
import { terminarCharlaFamiliares, crearFamiliarDesdeJugador } from '../iaEntidades';
import { esPosicionValida } from '../mapaArca';
import { SPAWNS_POR_PISO } from './configuracion';

export function crearAccionesPersonaje(motor) {
  const { noah, estado, teclas, familiares, propsRef, assets, audio } = motor;
  const mostrarToast = (texto) => propsRef.current.alMostrarToast?.(texto);

  const lanzarParticulas = (x, y, cantidad) => {
    for (let i = 0; i < cantidad; i++) {
      estado.particulas.push({
        x: x + (Math.random() - 0.5) * 16,
        y: y + (Math.random() - 0.5) * 10,
        esBrillo: i % 2 === 0,
        vida: 0.7
      });
    }
  };

  const iniciarAccionNoe = (accion, duracion = 1.5, objetivoX = null) => {
    noah.accion = accion;
    noah.accionTimer = duracion;
    noah.accionFrame = 0;
    noah.accionAnimTimer = 0;
    noah.ruta = [];
    if (objetivoX !== null) noah.facingLeft = objetivoX < noah.x + noah.w / 2;
  };

  const cancelarAccionNoe = (limpiarEsperaCaricia = true) => {
    if (noah.accion === 'dormir' && noah.posAntesDormir) {
      noah.x = noah.posAntesDormir.x;
      noah.y = noah.posAntesDormir.y;
      noah.posAntesDormir = null;
    }
    if (limpiarEsperaCaricia) noah.esperandoCaricia = null;
    noah.accion = null;
    noah.accionTimer = 0;
    noah.accionFrame = 0;
    noah.accionAnimTimer = 0;
    estado.descansoTimer = 0;
  };

  const cerrarDialogoYCharla = () => {
    estado.dialogoAbierto = false;
    terminarCharlaFamiliares(familiares);
    if (noah.accion === 'hablar') cancelarAccionNoe(false);
  };

  const cambiarPiso = (piso, spawn = SPAWNS_POR_PISO[piso]) => {
    if (!SPAWNS_POR_PISO[piso]) return;
    cancelarAccionNoe();
    cerrarDialogoYCharla();
    estado.pisoActual = piso;
    noah.x = spawn.x;
    noah.y = spawn.y;
    noah.ruta = [];
    noah.moving = false;
    iniciarAccionNoe('saludar', 1.5);
    estado.transicionAlpha = 0.35;
    propsRef.current.alCambiarPiso?.(piso);
  };

  const obtenerFamiliaresVisibles = () => {
    const idsVisibles = propsRef.current.familiaresVisiblesIds;
    return idsVisibles
      ? familiares.filter((f) => idsVisibles.includes(f.id))
      : familiares;
  };

  const personajesJugables = () => {
    const idsVisibles = propsRef.current.familiaresVisiblesIds;
    const familiaJugable = Object.keys(SPRITES_FAMILIA || {}).filter(
      (id) => !idsVisibles || idsVisibles.includes(id)
    );
    return ['noe', ...familiaJugable];
  };

  const cambiarPersonaje = (objetivoId = null) => {
    const lista = personajesJugables();
    const siguienteId = objetivoId && lista.includes(objetivoId)
      ? objetivoId
      : lista[(lista.indexOf(noah.id) + 1) % lista.length];

    if (!siguienteId || siguienteId === noah.id) return;
    const idxFam = familiares.findIndex((f) => f.id === siguienteId);
    if (idxFam === -1) return;

    cancelarAccionNoe();
    cerrarDialogoYCharla();
    propsRef.current.alCerrarDialogo?.();

    const destinoNPC = familiares[idxFam];
    familiares[idxFam] = crearFamiliarDesdeJugador(noah, estado.pisoActual);

    noah.id = destinoNPC.id;
    noah.nombre = destinoNPC.nombre;
    noah.icono = destinoNPC.icono;
    noah.x = destinoNPC.x;
    noah.y = destinoNPC.y;
    noah.facingLeft = Boolean(destinoNPC.facingLeft);
    noah.carrying = destinoNPC.carrying || null;
    noah.ruta = [];
    noah.moving = false;

    if (estado.pisoActual !== destinoNPC.piso) {
      estado.pisoActual = destinoNPC.piso;
      estado.transicionAlpha = 0.35;
      propsRef.current.alCambiarPiso?.(estado.pisoActual);
    }

    iniciarAccionNoe('saludar', 1.4);
    audio.chime();
    propsRef.current.alCambiarCarga?.(noah.carrying);
    propsRef.current.alCambiarPersonaje?.({ id: noah.id, nombre: noah.nombre, icono: noah.icono });
    mostrarToast(`✨ Ahora controlas a ${noah.nombre}`);
  };

  const setDireccion = (direccion, activa) => {
    if (activa) {
      cancelarAccionNoe();
      if (estado.dialogoAbierto) {
        cerrarDialogoYCharla();
        propsRef.current.alCerrarDialogo?.();
      }
      noah.ruta = [];
      teclas.add(direccion);
    } else {
      teclas.delete(direccion);
    }
  };

  const moverNoe = (dt) => {
    const arriba = teclas.has('up');
    const abajo = teclas.has('down');
    const izquierda = teclas.has('left');
    const derecha = teclas.has('right');
    let dx = Number(derecha) - Number(izquierda);
    let dy = Number(abajo) - Number(arriba);
    let moviendose = dx !== 0 || dy !== 0;

    if (moviendose) {
      noah.ruta = [];
      const longitud = Math.hypot(dx, dy);
      dx = (dx / longitud) * noah.speed * dt;
      dy = (dy / longitud) * noah.speed * dt;
      noah.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 2 : 3) : (dy < 0 ? 1 : 0);
    } else if (noah.ruta.length > 0) {
      const destino = noah.ruta[0];
      const vx = destino.x - noah.x;
      const vy = destino.y - noah.y;
      const distancia = Math.hypot(vx, vy);
      const avance = noah.speed * dt;
      if (distancia <= avance) {
        noah.x = destino.x;
        noah.y = destino.y;
        noah.ruta.shift();
      } else {
        dx = (vx / distancia) * avance;
        dy = (vy / distancia) * avance;
        noah.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 2 : 3) : (dy < 0 ? 1 : 0);
      }
      moviendose = true;
    }

    if (dx || dy) {
      if (dx !== 0) noah.facingLeft = dx < 0;
      const nx = noah.x + dx;
      const ny = noah.y + dy;
      if (esPosicionValida(estado.pisoActual, nx, noah.y, noah.w, noah.h, assets.props)) noah.x = nx;
      if (esPosicionValida(estado.pisoActual, noah.x, ny, noah.w, noah.h, assets.props)) noah.y = ny;
    }

    noah.moving = moviendose;
    noah.animTimer += dt;
    if (moviendose && noah.animTimer >= 0.16) {
      noah.animTimer = 0;
      noah.frame = (noah.frame + 1) % 8;
    } else if (!moviendose) {
      noah.frame = 0;
    }
  };

  const actualizarAccionNoe = (dt) => {
    if (noah.esperandoCaricia) {
      noah.esperandoCaricia.timeout -= dt;
      const llegado = motor.instanciasAnimales.find(
        (i) => i.especieId === noah.esperandoCaricia.especieId && i.state === 'pet'
      );
      if (llegado) {
        const objetivoX = llegado.x;
        noah.esperandoCaricia = null;
        iniciarAccionNoe('acariciar', 4.2, objetivoX);
        audio.chime();
      } else if (noah.esperandoCaricia.timeout <= 0) {
        noah.esperandoCaricia = null;
      }
    }

    if (!noah.accion) return;

    noah.accionAnimTimer += dt;
    const pasoAnim = noah.accion === 'dormir'
      ? (noah.accionFrame < 4 ? 0.35 : 0.48)
      : (noah.accion === 'comiendo' ? 0.28 : (noah.accion === 'hablar' ? 0.22 : 0.19));
    if (noah.accionAnimTimer >= pasoAnim) {
      noah.accionAnimTimer = 0;
      if (noah.accion === 'dormir') {
        if (noah.id === 'noe' && noah.accionFrame === 1) noah.accionFrame = 3;
        else if (noah.accionFrame < 4) noah.accionFrame += 1;
        else noah.accionFrame = 4 + ((noah.accionFrame - 4 + 1) % 4);
      } else {
        noah.accionFrame = (noah.accionFrame + 1) % 8;
      }
    }

    if (noah.accionTimer > 0) noah.accionTimer -= dt;
    const mantenerHablando = noah.accion === 'hablar' && estado.dialogoAbierto;
    if (noah.accionTimer <= 0 && !mantenerHablando) {
      cancelarAccionNoe(false);
    }
  };

  return {
    lanzarParticulas,
    iniciarAccionNoe,
    cancelarAccionNoe,
    cerrarDialogoYCharla,
    cambiarPiso,
    obtenerFamiliaresVisibles,
    personajesJugables,
    cambiarPersonaje,
    setDireccion,
    moverNoe,
    actualizarAccionNoe
  };
}
