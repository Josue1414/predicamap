import {
  construirGridsTransitables,
  crearFamiliares,
  crearInstanciasAnimales
} from '../iaEntidades';
import { crearLupislupis } from '../iaLupislupis';
import { ZOOM_LEVELS } from '../mapaArca';
import { generarAssetsIniciales } from '../cargadorSprites';
import { crearAudioArca } from '../audioArca';
import { SPAWNS_POR_PISO } from './configuracion';

export function crearMundo({ canvas, contextoCanvas, controlRef, propsRef, pisoInicial, personajeInicial, incluirNoeNpc }) {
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
  const zoom = ZOOM_LEVELS[0];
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
    esperandoCaricia: null,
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

  canvas.width = zoom.viewW;
  canvas.height = zoom.viewH;
  propsRef.current.alAssetsListos?.(assets);
  propsRef.current.alCambiarPiso?.(pisoInicio);
  propsRef.current.alCambiarPersonaje?.({
    id: noah.id, nombre: noah.nombre, icono: noah.icono
  });

  return {
    canvas,
    contextoCanvas,
    controlRef,
    propsRef,
    assets,
    grids,
    audio,
    desbloqueadosSet,
    instanciasAnimales,
    familiares,
    lupislupis,
    noah,
    estado,
    teclas: new Set(),
    zoomIndex: 0,
    zoom,
    palomaLista: false,
    ultimaFamiliaSnapshot: ''
  };
}
