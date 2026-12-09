// src/juego/ia/familiares.js
import { ESCALERAS_POR_PISO, FAMILIARES_BASE } from '../mapaArca';
import { buscarRutaAStar } from './pathfinding';

const PUNTOS_INTERES_FAMILIA = {
  1: [
    { x: 200, y: 420, tarea: 'Revisando corrales oeste (P1)' },
    { x: 640, y: 420, tarea: 'Cuidando animales grandes' },
    { x: 928, y: 420, tarea: 'Revisando cisterna y heno' },
    { x: 1320, y: 420, tarea: 'Alimentando en ala este (P1)' },
    { x: 1680, y: 420, tarea: 'Verificando bebederos (P1)' }
  ],
  2: [
    { x: 220, y: 420, tarea: 'Revisando corrales oeste (P2)' },
    { x: 660, y: 420, tarea: 'Cuidando huerto y semillas' },
    { x: 928, y: 420, tarea: 'Organizando provisiones' },
    { x: 1320, y: 420, tarea: 'Acariciando animales (P2)' },
    { x: 1680, y: 420, tarea: 'Revisando aves y bosque' }
  ],
  3: [
    { x: 480, y: 294, tarea: 'Charlando en sala-comedor' },
    { x: 620, y: 294, tarea: 'Preparando pan y fruta' },
    { x: 560, y: 472, tarea: 'Revisando la bitácora' },
    { x: 560, y: 126, tarea: 'Mirando el Gran Ventanal' },
    { x: 1170, y: 420, tarea: 'Llevando alimento al ala este' },
    { x: 1524, y: 420, tarea: 'Cuidando corrales del Piso 3' }
  ]
};

const PERFIL_NOE_BASE = {
  id: 'noe',
  nombre: 'Noé',
  icono: '🧔',
  pisoInicial: 1,
  tunica: '#9c5a32',
  manto: '#1e3a5f',
  cabello: '#e2e8f0',
  dialogo: '¡Qué alegría verte recorriendo el Arca! Todos los animales están en paz.'
};

export function crearFamiliares({ incluirNoe = false, pisoNoe = 1 } = {}) {
  const perfiles = incluirNoe
    ? [...FAMILIARES_BASE, { ...PERFIL_NOE_BASE, pisoInicial: pisoNoe, x: 928, y: 416 }]
    : FAMILIARES_BASE;
  return perfiles.map((f, idx) => ({
    ...f,
    piso: f.pisoInicial,
    ruta: [],
    espera: 1.5 + idx * 0.9,
    actividad: PUNTOS_INTERES_FAMILIA[f.pisoInicial][0].tarea,
    escaleraPendiente: null,
    speed: 62 + (idx % 3) * 6,
    bobFase: idx * 1.1,
    facingLeft: false,
    moviendoArriba: false,
    carrying: null,
    accion: 'saludar',
    accionPendiente: 'saludar',
    enCharla: false,
    indiceSaludo: 0,
    frame: 0,
    animTimer: 0
  }));
}

export function crearFamiliarDesdeJugador(jugador, pisoActual) {
  const base = jugador.id === 'noe'
    ? PERFIL_NOE_BASE
    : (FAMILIARES_BASE.find((f) => f.id === jugador.id) || PERFIL_NOE_BASE);

  return {
    ...base,
    piso: pisoActual,
    x: jugador.x,
    y: jugador.y,
    ruta: [],
    espera: 2.0,
    actividad: `Recorriendo el Piso ${pisoActual}`,
    escaleraPendiente: null,
    speed: 66,
    bobFase: 0.4,
    facingLeft: Boolean(jugador.facingLeft),
    moviendoArriba: false,
    carrying: jugador.carrying || null,
    accion: 'saludar',
    accionPendiente: 'saludar',
    enCharla: false,
    indiceSaludo: 0,
    frame: 0,
    animTimer: 0
  };
}

export function pausarFamiliarCharla(fam, jugadorCentroX) {
  if (!fam) return;
  fam.enCharla = true;
  fam.ruta = [];
  fam.escaleraPendiente = null;
  fam.moviendoArriba = false;
  fam.accion = 'hablar';
  fam.frame = 0;
  fam.animTimer = 0;
  if (typeof jugadorCentroX === 'number') {
    fam.facingLeft = jugadorCentroX < (fam.x + 12);
  }
}

export function terminarCharlaFamiliares(familiares) {
  familiares.forEach((fam) => {
    if (fam.enCharla) {
      fam.enCharla = false;
      fam.accion = 'saludar';
      fam.espera = 1.8;
      fam.frame = 0;
    }
  });
}

function moverPorRutaMultiPiso(entidad, grids, dt, elegirDestinoFn) {
  if (entidad.enCharla) {
    entidad.animTimer = (entidad.animTimer || 0) + dt;
    if (entidad.animTimer >= 0.22) {
      entidad.animTimer = 0;
      entidad.frame = ((entidad.frame || 0) + 1) % 8;
    }
    return;
  }

  if (entidad.ruta.length > 0) {
    const next = entidad.ruta[0];
    const dx = next.x - entidad.x;
    const dy = next.y - entidad.y;
    const dist = Math.hypot(dx, dy);

    entidad.moviendoArriba = dy < -1 && Math.abs(dy) >= Math.abs(dx) * 0.7;
    if (Math.abs(dx) > 0.5) entidad.facingLeft = dx < 0;

    entidad.animTimer = (entidad.animTimer || 0) + dt;
    if (entidad.animTimer >= 0.14) {
      entidad.animTimer = 0;
      entidad.frame = ((entidad.frame || 0) + 1) % 8;
    }

    if (dist < 6) {
      entidad.x = next.x;
      entidad.y = next.y;
      entidad.ruta.shift();
      if (entidad.ruta.length === 0) {
        entidad.moviendoArriba = false;
        entidad.frame = 0;
        if (entidad.escaleraPendiente) {
          const esc = entidad.escaleraPendiente;
          entidad.piso = esc.destino;
          entidad.x = esc.spawnX;
          entidad.y = esc.spawnY;
          entidad.escaleraPendiente = null;
          entidad.accion = 'saludar';
          entidad.espera = 1.4;
        } else {
          entidad.carrying = null;
          entidad.accion = entidad.accionPendiente || 'saludar';
          entidad.espera = 4.5 + Math.random() * 4.5;
        }
      }
    } else {
      entidad.x += (dx / dist) * entidad.speed * dt;
      entidad.y += (dy / dist) * entidad.speed * dt;
    }
  } else {
    entidad.animTimer = (entidad.animTimer || 0) + dt;
    if (entidad.animTimer >= 0.24) {
      entidad.animTimer = 0;
      entidad.frame = ((entidad.frame || 0) + 1) % 8;
    }
    entidad.espera -= dt;
    if (entidad.espera <= 0) {
      elegirDestinoFn(entidad, grids);
      if (entidad.ruta.length === 0) entidad.espera = 2.2;
    }
  }
}

function elegirTareaFamiliar(fam, grids) {
  if (Math.random() < 0.35) {
    const escaleras = ESCALERAS_POR_PISO[fam.piso];
    const esc = escaleras[Math.floor(Math.random() * escaleras.length)];
    fam.escaleraPendiente = esc;
    fam.carrying = null;
    fam.accionPendiente = 'saludar';
    fam.actividad = esc.destino > fam.piso ? `Subiendo al Piso ${esc.destino}` : `Bajando al Piso ${esc.destino}`;
    fam.ruta = buscarRutaAStar(grids[fam.piso], fam.x, fam.y, esc.x + esc.w / 2 - 12, esc.y + esc.h + 4);
    return;
  }
  const puntos = PUNTOS_INTERES_FAMILIA[fam.piso];
  const p = puntos[Math.floor(Math.random() * puntos.length)];
  fam.escaleraPendiente = null;
  fam.actividad = p.tarea;

  const txt = p.tarea.toLowerCase();
  if (txt.includes('bebedero') || txt.includes('cisterna')) {
    fam.carrying = 'water'; fam.accionPendiente = 'acariciar';
  } else if (txt.includes('aliment') || txt.includes('alimento')) {
    fam.carrying = 'hay'; fam.accionPendiente = 'acariciar';
  } else if (txt.includes('pan') || txt.includes('comedor')) {
    fam.carrying = null; fam.accionPendiente = Math.random() < 0.5 ? 'comiendo' : 'hablar';
  } else if (txt.includes('acariciando') || txt.includes('corrales')) {
    fam.carrying = null; fam.accionPendiente = 'acariciar';
  } else {
    fam.carrying = null; fam.accionPendiente = 'hablar';
  }

  fam.ruta = buscarRutaAStar(grids[fam.piso], fam.x, fam.y, p.x, p.y);
}

export function actualizarIAFamiliares(familiares, grids, dt) {
  familiares.forEach((fam) => moverPorRutaMultiPiso(fam, grids, dt, elegirTareaFamiliar));
}