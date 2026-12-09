// src/juego/iaLupislupis.js
import { ESCALERAS_POR_PISO, HABITACIONES_PISO_3 } from './mapaArca';
import { buscarRutaAStar } from './iaEntidades';

const DURACION_SUENO_LUPIS = 300; // 5 minutos durmiendo en habitación familiar

const PUNTOS_LUPISLUPIS = {
  1: [
    { x: 180, y: 138, accion: 'jugar', tarea: 'Jugando con una mariposa (P1)' },
    { x: 860, y: 446, accion: 'comer', tarea: 'Comiendo su zanahoria (P1)' },
    { x: 996, y: 448, accion: 'beber', tarea: 'Bebiendo agua fresca (P1)' },
    { x: 640, y: 710, accion: 'limpiarse', tarea: 'Acicalándose en el pasillo (P1)' },
    { x: 1620, y: 420, accion: 'orejas', tarea: 'Moviendo sus orejitas (P1)' }
  ],
  2: [
    { x: 240, y: 420, accion: 'jugar', tarea: 'Persiguiendo una mariposa (P2)' },
    { x: 716, y: 132, accion: 'comer', tarea: 'Mordisqueando zanahoria (P2)' },
    { x: 996, y: 448, accion: 'beber', tarea: 'Tomando agua fresca (P2)' },
    { x: 1120, y: 710, accion: 'limpiarse', tarea: 'Limpiándose las orejas (P2)' },
    { x: 1620, y: 138, accion: 'orejas', tarea: 'Curioseando en el Piso 2' }
  ],
  3: [
    { x: 560, y: 294, accion: 'comer', tarea: 'Comiendo zanahoria en el comedor' },
    { x: 1176, y: 438, accion: 'beber', tarea: 'Bebiendo agua en el Piso 3' },
    { x: 560, y: 126, accion: 'orejas', tarea: 'Escuchando la lluvia en el ventanal' },
    { x: 1524, y: 420, accion: 'jugar', tarea: 'Jugando con una mariposa (P3)' },
    { x: 1140, y: 690, accion: 'limpiarse', tarea: 'Acicalándose en la cubierta superior' }
  ]
};

function puntoSuenoHabitacion(hab) {
  // Zona libre sobre la alfombra interior de cada habitación familiar
  return {
    x: Math.round(hab.x + hab.w / 2 - 12),
    y: hab.doorTop ? hab.y + 52 : hab.y + hab.h - 72
  };
}

function planificarViajeADormir(lupis, grids) {
  if (!lupis.habitacionSueno) {
    lupis.habitacionSueno = HABITACIONES_PISO_3[Math.floor(Math.random() * HABITACIONES_PISO_3.length)];
  }
  const hab = lupis.habitacionSueno;
  const nombreCorto = hab.nombre.replace('Habitación de ', '');

  if (lupis.piso < 3) {
    const escaleras = ESCALERAS_POR_PISO[lupis.piso];
    const escSubir = escaleras.find((e) => e.destino > lupis.piso) || escaleras[0];
    lupis.escaleraPendiente = escSubir;
    lupis.accionPendiente = null;
    lupis.actividad = `Subiendo al Piso ${escSubir.destino} para dormir`;
    lupis.ruta = buscarRutaAStar(grids[lupis.piso], lupis.x, lupis.y, escSubir.x + escSubir.w / 2 - 12, escSubir.y + escSubir.h + 4);
    return;
  }

  const dest = puntoSuenoHabitacion(hab);
  lupis.escaleraPendiente = null;
  lupis.accionPendiente = { accion: 'durmiendo', tarea: `Durmiendo en cuarto de ${nombreCorto}` };
  lupis.actividad = `Yendo a dormir al cuarto de ${nombreCorto}`;
  lupis.ruta = buscarRutaAStar(grids[3], lupis.x, lupis.y, dest.x, dest.y);
}

function elegirSiguienteDestino(lupis, grids) {
  if (lupis.quiereDormir || lupis.sleepCooldown <= 0) {
    lupis.quiereDormir = true;
    planificarViajeADormir(lupis, grids);
    return;
  }

  // 32% de probabilidad de cambiar de piso a explorar
  if (Math.random() < 0.32) {
    const escaleras = ESCALERAS_POR_PISO[lupis.piso];
    const esc = escaleras[Math.floor(Math.random() * escaleras.length)];
    lupis.escaleraPendiente = esc;
    lupis.accionPendiente = null;
    lupis.actividad = esc.destino > lupis.piso ? `Subiendo al Piso ${esc.destino}` : `Bajando al Piso ${esc.destino}`;
    lupis.ruta = buscarRutaAStar(grids[lupis.piso], lupis.x, lupis.y, esc.x + esc.w / 2 - 12, esc.y + esc.h + 4);
    return;
  }

  const puntos = PUNTOS_LUPISLUPIS[lupis.piso];
  const p = puntos[Math.floor(Math.random() * puntos.length)];
  lupis.escaleraPendiente = null;
  lupis.accionPendiente = { accion: p.accion, tarea: p.tarea };
  lupis.actividad = `Saltando por el Piso ${lupis.piso}`;
  lupis.ruta = buscarRutaAStar(grids[lupis.piso], lupis.x, lupis.y, p.x, p.y);
}

function entrarEnAccion(lupis, accion, tarea) {
  lupis.estado = accion;
  lupis.frame = 0;
  lupis.animTimer = 0;
  lupis.actividad = tarea || lupis.actividad;

  if (accion === 'durmiendo') {
    lupis.espera = DURACION_SUENO_LUPIS;
    lupis.quiereDormir = false;
  } else if (accion === 'comer') {
    lupis.espera = 3.8;
  } else if (accion === 'beber') {
    lupis.espera = 3.6;
  } else if (accion === 'jugar') {
    lupis.espera = 3.2;
  } else if (accion === 'limpiarse') {
    lupis.espera = 3.0;
  } else {
    lupis.espera = 2.6;
  }
}

export function crearLupislupis() {
  return {
    id: 'lupislupis',
    nombre: 'Lupislupis',
    icono: '🐰',
    piso: 1,
    x: 860,
    y: 446,
    facingLeft: false,
    moviendoArriba: false,
    estado: 'orejas',
    frame: 0,
    animTimer: 0,
    ruta: [],
    espera: 2.0,
    sleepCooldown: 45, // A los ~45s sube a una habitación familiar a dormir
    quiereDormir: false,
    habitacionSueno: null,
    accionPendiente: null,
    escaleraPendiente: null,
    speed: 82,
    actividad: 'Moviendo sus orejitas (P1)',
    dialogo: '¡Lupislupis mueve su naricita feliz y acomoda su bufanda roja! Le encanta pasear por los 3 pisos, jugar con mariposas y dormir la siesta en las habitaciones de la familia.'
  };
}

export function actualizarIALupislupis(lupis, grids, dt) {
  if (lupis.estado !== 'durmiendo' && lupis.estado !== 'acariciando') {
    lupis.sleepCooldown -= dt;
  }

  // 1. Si está siendo acariciada por Noé
  if (lupis.estado === 'acariciando') {
    lupis.espera -= dt;
    lupis.animTimer += dt;
    if (lupis.animTimer >= 0.24) {
      lupis.animTimer = 0;
      lupis.frame = (lupis.frame + 1) % 8;
    }
    if (lupis.espera <= 0) {
      lupis.estado = 'orejas';
      lupis.frame = 0;
      lupis.espera = 1.0;
    }
    return;
  }

  // 2. Si está caminando por una ruta A*
  if (lupis.ruta.length > 0) {
    const next = lupis.ruta[0];
    const dx = next.x - lupis.x;
    const dy = next.y - lupis.y;
    const dist = Math.hypot(dx, dy);

    lupis.moviendoArriba = dy < -1 && Math.abs(dy) >= Math.abs(dx) * 0.7;
    if (Math.abs(dx) > 0.5) lupis.facingLeft = dx < 0;

    lupis.animTimer += dt;
    if (lupis.animTimer >= 0.11) {
      lupis.animTimer = 0;
      lupis.frame = (lupis.frame + 1) % 8;
    }

    if (dist < 6) {
      lupis.x = next.x;
      lupis.y = next.y;
      lupis.ruta.shift();

      if (lupis.ruta.length === 0) {
        lupis.moviendoArriba = false;
        if (lupis.escaleraPendiente) {
          const esc = lupis.escaleraPendiente;
          lupis.piso = esc.destino;
          lupis.x = esc.spawnX;
          lupis.y = esc.spawnY;
          lupis.escaleraPendiente = null;
          if (lupis.quiereDormir) {
            planificarViajeADormir(lupis, grids);
          } else {
            entrarEnAccion(lupis, 'orejas', `Explorando el Piso ${lupis.piso}`);
            lupis.espera = 1.2;
          }
        } else if (lupis.accionPendiente) {
          const pend = lupis.accionPendiente;
          lupis.accionPendiente = null;
          entrarEnAccion(lupis, pend.accion, pend.tarea);
        } else {
          const pausa = Math.random() < 0.5 ? 'orejas' : 'limpiarse';
          entrarEnAccion(lupis, pausa, pausa === 'orejas' ? `Moviendo sus orejitas (P${lupis.piso})` : `Acicalándose (P${lupis.piso})`);
        }
      }
    } else {
      lupis.x += (dx / dist) * lupis.speed * dt;
      lupis.y += (dy / dist) * lupis.speed * dt;
    }
    return;
  }

  // 3. Animando una acción quieta (durmiendo, comer, beber, jugar, limpiarse, orejas)
  lupis.animTimer += dt;
  const intervalo = lupis.estado === 'durmiendo'
    ? (lupis.frame < 4 ? 0.38 : 0.48)
    : (lupis.estado === 'jugar' ? 0.16 : 0.23);

  if (lupis.animTimer >= intervalo) {
    lupis.animTimer = 0;
    if (lupis.estado === 'durmiendo') {
      // Cuadros 0..3: bostezar y acostarse una sola vez; cuadros 4..7: ciclo respirando con zZ
      lupis.frame = lupis.frame < 4 ? lupis.frame + 1 : 4 + ((lupis.frame - 4 + 1) % 4);
    } else {
      lupis.frame = (lupis.frame + 1) % 8;
    }
  }

  lupis.espera -= dt;
  if (lupis.espera <= 0) {
    if (lupis.estado === 'durmiendo') {
      lupis.sleepCooldown = 140 + Math.random() * 100;
      lupis.habitacionSueno = null;
      lupis.estado = 'orejas';
    }
    elegirSiguienteDestino(lupis, grids);
    if (lupis.ruta.length === 0 && lupis.estado !== 'durmiendo') {
      lupis.espera = 2.0;
    }
  }
}

export function acariciarLupislupis(lupis, noeCentroX = null) {
  // En acariciando.png la mano entra desde la izquierda:
  // si Noé está a la derecha, volteamos el sprite para que la mano entre desde su lado.
  if (noeCentroX !== null) {
    lupis.facingLeft = noeCentroX > (lupis.x + 12);
  }
  lupis.estado = 'acariciando';
  lupis.frame = 0;
  lupis.animTimer = 0;
  lupis.espera = 2.8;
  lupis.ruta = [];
  lupis.escaleraPendiente = null;
  lupis.accionPendiente = null;
  lupis.quiereDormir = false;
  lupis.habitacionSueno = null;
  lupis.sleepCooldown = 90 + Math.random() * 60;
  lupis.actividad = `Recibiendo caricias (P${lupis.piso})`;
}