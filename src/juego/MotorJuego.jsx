// src/juego/MotorJuego.jsx
import { useEffect, useRef } from 'react';
import { LISTA_ANIMALES, SPRITES_FAMILIA } from '../utilidades/animalitos';
import {
  WORLD_W, WORLD_H, ZOOM_LEVELS,
  buscarObjetivoInteraccion, esPosicionValida, obtenerCorralAnimal
} from './mapaArca';
import {
  construirGridsTransitables, buscarRutaAStar, crearInstanciasAnimales,
  actualizarIAAnimales, acariciarPareja, llamarParejaAComer,
  crearFamiliares, actualizarIAFamiliares, crearFamiliarDesdeJugador,
  pausarFamiliarCharla, terminarCharlaFamiliares
} from './iaEntidades';
import { obtenerCharlaFamiliar } from './ia/dialogosFamilia';
import {
  crearLupislupis, actualizarIALupislupis, acariciarLupislupis
} from './iaLupislupis';
import { generarAssetsIniciales } from './cargadorSprites';
import { renderizarEscenaArca } from './renderizadorArca';
import { crearAudioArca } from './audioArca';
import './EstilosJuego.css';

const SPAWNS_POR_PISO = {
  1: { x: 928, y: 416 },
  2: { x: 928, y: 416 },
  3: { x: 560, y: 294 }
};

const TECLAS_DIRECCION = {
  ArrowUp: 'up', w: 'up',
  ArrowDown: 'down', s: 'down',
  ArrowLeft: 'left', a: 'left',
  ArrowRight: 'right', d: 'right'
};

function calcularVistaResponsiva(zoomBase, canvas) {
  const rect = canvas.getBoundingClientRect();
  const aspect = rect.width > 0 && rect.height > 0
    ? rect.width / rect.height
    : (zoomBase.viewW / zoomBase.viewH);
  const viewH = Math.min(WORLD_H, zoomBase.viewH);
  const viewW = Math.min(WORLD_W, Math.max(220, Math.round(viewH * aspect)));
  return { label: zoomBase.label, viewW, viewH };
}

export default function MotorJuego({
  controlRef, desbloqueadosIds = [], pisoInicial = 1, personajeInicial = 'noe',
  incluirNoeNpc = false, familiaresVisiblesIds = null, modalBloqueante = false,
  alCambiarPiso, alCambiarZoom, alCambiarCarga, alCambiarPersonaje,
  alMostrarDialogo, alAvanzarDialogo, alCerrarDialogo, alMostrarToast,
  alAbrirColeccion, alAbrirBitacora, alActualizarFamilia, alCambiarObjetivo,
  alAssetsListos
}) {
  const canvasRef = useRef(null);
  const propsRef = useRef({});

  useEffect(() => {
    propsRef.current = {
      desbloqueadosIds, modalBloqueante, alCambiarPiso, alCambiarZoom,
      familiaresVisiblesIds,
      alCambiarCarga, alCambiarPersonaje, alMostrarDialogo, alCerrarDialogo,
      alAvanzarDialogo, alMostrarToast, alAbrirColeccion, alAbrirBitacora,
      alActualizarFamilia, alCambiarObjetivo, alAssetsListos
    };
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return undefined;

    const assets = generarAssetsIniciales();
    const grids = construirGridsTransitables(assets.props);
    const audio = crearAudioArca();
    const desbloqueadosSet = new Set(propsRef.current.desbloqueadosIds);
    const instanciasAnimales = crearInstanciasAnimales();
    const pisoInicio = SPAWNS_POR_PISO[pisoInicial] ? pisoInicial : 1;
    const familiares = crearFamiliares({ incluirNoe: incluirNoeNpc, pisoNoe: pisoInicio });
    const personajeInicialFamiliar = familiares.find((f) => f.id === personajeInicial);
    if (personajeInicialFamiliar) {
      familiares.splice(familiares.indexOf(personajeInicialFamiliar), 1);
    }
    const lupislupis = crearLupislupis();
    const zoomInicial = ZOOM_LEVELS[0];
    const spawnInicial = personajeInicial === 'esposa_noe'
      ? { x: 1388, y: 400 }
      : SPAWNS_POR_PISO[pisoInicio];

    const noah = {
      id: personajeInicialFamiliar?.id || 'noe',
      nombre: personajeInicialFamiliar?.nombre || 'Noé',
      icono: personajeInicialFamiliar?.icono || '🧔',
      x: spawnInicial.x, y: spawnInicial.y, w: 24, h: 30, speed: 165,
      dir: 0, facingLeft: false, frame: 0, animTimer: 0, moving: false,
      ruta: [], carrying: null,
      posAntesDormir: null,
      esperandoCaricia: null, // { especieId, lookX, timeout }
      accion: 'saludar',
      accionTimer: 1.8,
      accionFrame: 0,
      accionAnimTimer: 0
    };

    const estado = {
      pisoActual: pisoInicio, tiempo: 0, camX: 0, camY: 0,
      particulas: [], transicionAlpha: 0, dialogoAbierto: false,
      objetivoInteraccion: null, descansoTimer: 0,
      palomaEvento: { activo: false, t: 0 }
    };

    const teclas = new Set();
    let zoomIndex = 0;
    let zoom = zoomInicial;
    let rafId;
    let ultimoFrame = 0;
    let palomaLista = false;
    let ultimaFamiliaSnapshot = '';

    canvas.width = zoom.viewW;
    canvas.height = zoom.viewH;
    propsRef.current.alAssetsListos?.(assets);
    propsRef.current.alCambiarPiso?.(pisoInicio);
    propsRef.current.alCambiarPersonaje?.({
      id: noah.id, nombre: noah.nombre, icono: noah.icono
    });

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

    const ejecutarAccion = () => {
      if (estado.dialogoAbierto) {
        if (propsRef.current.alAvanzarDialogo) {
          propsRef.current.alAvanzarDialogo();
        } else {
          cerrarDialogoYCharla();
          propsRef.current.alCerrarDialogo?.();
        }
        return;
      }

      const objetivo = estado.objetivoInteraccion;
      if (!objetivo) return;

      if (objetivo.tipo === 'escalera') {
        cambiarPiso(objetivo.data.destino, {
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
        iniciarAccionNoe('comiendo', 2.8);
        lanzarParticulas(noah.x + 12, noah.y - 10, 6);
        audio.chime();
        mostrarToast(`🍞 ¡${noah.nombre} disfruta pan recién horneado y agua fresca!`);
        return;
      }

      if (objetivo.tipo === 'ventanal') {
        estado.palomaEvento = { activo: true, t: 0 };
        iniciarAccionNoe('hablar', 2.4);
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
        iniciarAccionNoe('dormir', 15);
        audio.chime();
        mostrarToast(`💤 ${noah.nombre} sube a la cama a descansar... (muévete para despertar)`);
        return;
      }

      if (objetivo.tipo === 'npc') {
        const familiar = objetivo.data;
        const charla = obtenerCharlaFamiliar(familiar);
        pausarFamiliarCharla(familiar, noah.x + noah.w / 2);
        iniciarAccionNoe('hablar', 999, familiar.x + 12);
        propsRef.current.alMostrarDialogo?.({
          npcId: familiar.id,
          titulo: familiar.nombre,
          icono: familiar.icono,
          badge: familiar.actividad || 'A bordo',
          texto: charla.texto,
          temas: charla.temas,
          esJugable: personajesJugables().includes(familiar.id),
          meta: `Platicando en el Piso ${familiar.piso}.`
        });
        estado.dialogoAbierto = true;
        audio.pop();
        return;
      }

      if (objetivo.tipo === 'lupislupis') {
        iniciarAccionNoe('acariciar', 2.6, objetivo.data.x + 12);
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
          iniciarAccionNoe('hablar', 2.4, prop.x);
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
          iniciarAccionNoe('hablar', 2.4, corral.x + corral.w / 2);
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
          iniciarAccionNoe('acariciar', 2.0, corral.x + corral.w / 2);
          llamarParejaAComer(instanciasAnimales, animal.id);
          mostrarToast(carga === 'hay'
            ? `🌾 ${noah.nombre} dejó heno fresco para ${animal.nombre}.`
            : `💧 ${noah.nombre} llenó el bebedero de ${animal.nombre}.`);
          audio.chime();
          return;
        }

        // Llama a la pareja al borde de la cerca y espera a que lleguen para iniciar la animación de acariciar
        acariciarPareja(instanciasAnimales, animal.id, jx, jy);
        const yaJuntoACerca = instanciasAnimales.find(
          (i) => i.especieId === animal.id && i.state === 'pet'
        );

        if (yaJuntoACerca) {
          noah.esperandoCaricia = null;
          iniciarAccionNoe('acariciar', 4.2, yaJuntoACerca.x);
        } else {
          // Breve saludo para llamarlos; se queda esperando hasta que lleguen a la cerca
          noah.esperandoCaricia = {
            especieId: animal.id,
            lookX: corral.x + corral.w / 2,
            timeout: 11.0
          };
          iniciarAccionNoe('saludar', 0.9, corral.x + corral.w / 2);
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
      cancelarAccionNoe();
      iniciarAccionNoe('saludar', 1.4);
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
      zoomIndex = (zoomIndex + 1) % ZOOM_LEVELS.length;
      zoom = ZOOM_LEVELS[zoomIndex];
      canvas.width = zoom.viewW;
      canvas.height = zoom.viewH;
      propsRef.current.alCambiarZoom?.(zoom.label);
    };

    const api = {
      cambiarPiso: (piso) => { audio.pop(); cambiarPiso(piso); },
      cambiarPersonaje,
      obtenerPersonajesJugables: personajesJugables,
      reproducirPop: () => audio.pop(),
      siguienteZoom,
      llamarTodosAComer,
      alternarAudio,
      cerrarDialogoInterno: cerrarDialogoYCharla,
      soltarCarga,
      setDireccion,
      ejecutarAccion
    };
    if (controlRef) controlRef.current = api;
    propsRef.current.alCambiarZoom?.(zoom.label);
    propsRef.current.alCambiarPiso?.(estado.pisoActual);
    propsRef.current.alCambiarPersonaje?.({ id: noah.id, nombre: noah.nombre, icono: noah.icono });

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
      // Verifica si algún animal de la pareja ya llegó a la cerca para empezar a acariciar
      if (noah.esperandoCaricia) {
        noah.esperandoCaricia.timeout -= dt;
        const llegado = instanciasAnimales.find(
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
        cancelarAccionNoe(false); // Conserva esperandoCaricia si el saludo inicial terminó antes de que lleguen
      }
    };

    const actualizar = (dt) => {
      estado.tiempo += dt;
      const familiaresVisibles = obtenerFamiliaresVisibles();
      actualizarIAAnimales(instanciasAnimales, dt, desbloqueadosSet, estado.pisoActual, (x, y, cantidad) => {
        for (let i = 0; i < cantidad; i++) {
          estado.particulas.push({ x: x + Math.random() * 18, y: y + Math.random() * 12, esBrillo: false, vida: 0.7 });
        }
      });
      actualizarAccionNoe(dt);
      moverNoe(dt);
      actualizarIAFamiliares(familiaresVisibles, grids, dt);
      actualizarIALupislupis(lupislupis, grids, dt);
      estado.descansoTimer = Math.max(0, estado.descansoTimer - dt);
      estado.particulas = estado.particulas
        .map((particula) => ({ ...particula, vida: particula.vida - dt, y: particula.y - dt * 12 }))
        .filter((particula) => particula.vida > 0);
      if (estado.transicionAlpha > 0) estado.transicionAlpha = Math.max(0, estado.transicionAlpha - dt);
      if (estado.palomaEvento.activo) {
        estado.palomaEvento.t += dt;
        if (estado.palomaEvento.t > 4.4) {
          estado.palomaEvento = { activo: false, t: 0 };
          if (!palomaLista) {
            palomaLista = true;
            mostrarToast('La paloma regresó con una hoja de olivo. ¡Hay esperanza!');
          }
        }
      }

      const objetivo = buscarObjetivoInteraccion(
        estado.pisoActual, noah, desbloqueadosSet, familiaresVisibles, assets.props, lupislupis
      );
      if (objetivo?.label !== estado.objetivoInteraccion?.label) {
        estado.objetivoInteraccion = objetivo;
        propsRef.current.alCambiarObjetivo?.(objetivo?.label || '');
      } else {
        estado.objetivoInteraccion = objetivo;
      }

      const jugables = personajesJugables();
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
      if (familiaSnapshot !== ultimaFamiliaSnapshot) {
        ultimaFamiliaSnapshot = familiaSnapshot;
        propsRef.current.alActualizarFamilia?.(estadoFamilia);
      }

      estado.camX = Math.max(0, Math.min(WORLD_W - zoom.viewW, noah.x + noah.w / 2 - zoom.viewW / 2));
      estado.camY = Math.max(0, Math.min(WORLD_H - zoom.viewH, noah.y + noah.h / 2 - zoom.viewH / 2));
      renderizarEscenaArca({
        ctx, zoom, estado, noah, assets, instanciasAnimales, familiares: familiaresVisibles,
        lupislupis, desbloqueadosSet
      });
    };

    const frame = (timestamp) => {
      const dt = ultimoFrame ? Math.min((timestamp - ultimoFrame) / 1000, 0.05) : 0;
      ultimoFrame = timestamp;
      desbloqueadosSet.clear();
      propsRef.current.desbloqueadosIds.forEach((id) => desbloqueadosSet.add(id));
      const vista = calcularVistaResponsiva(ZOOM_LEVELS[zoomIndex], canvas);
      if (canvas.width !== vista.viewW || canvas.height !== vista.viewH) {
        zoom = vista;
        canvas.width = vista.viewW;
        canvas.height = vista.viewH;
      }
      if (!propsRef.current.modalBloqueante) actualizar(dt);
      else renderizarEscenaArca({
        ctx, zoom, estado, noah, assets, instanciasAnimales, familiares: obtenerFamiliaresVisibles(),
        lupislupis, desbloqueadosSet
      });
      rafId = requestAnimationFrame(frame);
    };

    const alPresionarTecla = (event) => {
      const input = event.target instanceof HTMLElement
        && (event.target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(event.target.tagName));
      if (input || propsRef.current.modalBloqueante) return;

      if (event.key === 'Tab') {
        event.preventDefault();
        cambiarPersonaje();
        return;
      }

      const direccion = TECLAS_DIRECCION[event.key] || TECLAS_DIRECCION[event.key.toLowerCase()];
      if (direccion) {
        event.preventDefault();
        cancelarAccionNoe();
        if (estado.dialogoAbierto) {
          cerrarDialogoYCharla();
          propsRef.current.alCerrarDialogo?.();
        }
        noah.ruta = [];
        teclas.add(direccion);
      } else if (event.key === ' ' || event.key.toLowerCase() === 'e') {
        event.preventDefault();
        ejecutarAccion();
      }
    };
    const alSoltarTecla = (event) => {
      const direccion = TECLAS_DIRECCION[event.key] || TECLAS_DIRECCION[event.key.toLowerCase()];
      if (direccion) teclas.delete(direccion);
    };
    const alPerderFoco = () => teclas.clear();
    const alHacerClick = (event) => {
      if (propsRef.current.modalBloqueante) return;
      cancelarAccionNoe();
      if (estado.dialogoAbierto) {
        cerrarDialogoYCharla();
        propsRef.current.alCerrarDialogo?.();
      }
      const rect = canvas.getBoundingClientRect();
      const destinoX = ((event.clientX - rect.left) / rect.width) * zoom.viewW + estado.camX;
      const destinoY = ((event.clientY - rect.top) / rect.height) * zoom.viewH + estado.camY;
      noah.ruta = buscarRutaAStar(grids[estado.pisoActual], noah.x, noah.y, destinoX - 12, destinoY - 24);
    };

    window.addEventListener('keydown', alPresionarTecla);
    window.addEventListener('keyup', alSoltarTecla);
    window.addEventListener('blur', alPerderFoco);
    canvas.addEventListener('pointerdown', alHacerClick);
    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', alPresionarTecla);
      window.removeEventListener('keyup', alSoltarTecla);
      window.removeEventListener('blur', alPerderFoco);
      canvas.removeEventListener('pointerdown', alHacerClick);
      if (controlRef?.current === api) controlRef.current = null;
    };
  }, [controlRef, incluirNoeNpc, personajeInicial, pisoInicial]);

  return (
    <canvas
      ref={canvasRef}
      className="block h-full w-full touch-none"
      aria-label="Juego interactivo del Arca de Noé"
      role="img"
    />
  );
}