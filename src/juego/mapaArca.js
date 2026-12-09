// src/juego/mapaArca.js
import { LISTA_ANIMALES } from '../utilidades/animalitos';

export const WORLD_W = 1920;
export const WORLD_H = 840;
export const SPRITE_SIZE = 32;

export const ZOOM_LEVELS = [
  { label: 'Lejos', viewW: 1152, viewH: 720 },
  { label: 'Media', viewW: 768, viewH: 480 },
  { label: 'Cerca', viewW: 512, viewH: 320 }
];

export const PISOS_INFO = {
  1: 'Piso 1 • Cubierta Inferior (12 Corrales — Animales Grandes)',
  2: 'Piso 2 • Cubierta Media (12 Corrales — Bosque y Pradera)',
  3: 'Piso 3 • Cubierta Superior (Familia a la Izquierda • 4 Corrales a la Derecha)'
};

// 12 corrales amplios para P1 y P2 (pasillos de 48-120px garantizados)
export const CORRALES_12 = [
  { x: 64,   y: 184, w: 240, h: 202 },
  { x: 352,  y: 184, w: 240, h: 202 },
  { x: 640,  y: 184, w: 240, h: 202 },
  { x: 1000, y: 184, w: 240, h: 202 },
  { x: 1288, y: 184, w: 240, h: 202 },
  { x: 1576, y: 184, w: 240, h: 202 },
  { x: 64,   y: 474, w: 240, h: 202 },
  { x: 352,  y: 474, w: 240, h: 202 },
  { x: 640,  y: 474, w: 240, h: 202 },
  { x: 1000, y: 474, w: 240, h: 202 },
  { x: 1288, y: 474, w: 240, h: 202 },
  { x: 1576, y: 474, w: 240, h: 202 }
];

// 4 corrales en el ala derecha del Piso 3
export const CORRALES_P3_4 = [
  { x: 1264, y: 184, w: 240, h: 202 },
  { x: 1568, y: 184, w: 240, h: 202 },
  { x: 1264, y: 474, w: 240, h: 202 },
  { x: 1568, y: 474, w: 240, h: 202 }
];

export function obtenerCorralAnimal(animal) {
  if (animal.piso === 3) return CORRALES_P3_4[animal.corralIdx] || CORRALES_P3_4[0];
  return CORRALES_12[animal.corralIdx] || CORRALES_12[0];
}

// Ala izquierda del Piso 3: 4 habitaciones + comedor + bitácora
export const HABITACIONES_PISO_3 = [
  {
    id: 'noe', nombre: 'Habitación de Noé y su Esposa',
    x: 64, y: 184, w: 268, h: 202, doorX: 168, doorW: 60, doorTop: false,
    manta: '#881337', mantaH: '#be123c', bordeManta: '#f59e0b', alfombra: '#7f1d1d',
    cama: { x: 90, y: 224, w: 96, h: 68 },
    mesaNoche: { x: 194, y: 228, w: 30, h: 28 },
    baul: { x: 256, y: 228, w: 48, h: 32 },
    esCamaNoe: true
  },
  {
    id: 'sem', nombre: 'Habitación de Sem y su Esposa',
    x: 820, y: 184, w: 268, h: 202, doorX: 924, doorW: 60, doorTop: false,
    manta: '#1e3a8a', mantaH: '#2563eb', bordeManta: '#93c5fd', alfombra: '#1e3a5f',
    cama: { x: 966, y: 224, w: 96, h: 68 },
    mesaNoche: { x: 926, y: 228, w: 30, h: 28 },
    baul: { x: 848, y: 228, w: 48, h: 32 },
    esCamaNoe: false
  },
  {
    id: 'cam', nombre: 'Habitación de Cam y su Esposa',
    x: 64, y: 474, w: 268, h: 202, doorX: 168, doorW: 60, doorTop: true,
    manta: '#065f46', mantaH: '#10b981', bordeManta: '#a7f3d0', alfombra: '#064e3b',
    cama: { x: 90, y: 584, w: 96, h: 68 },
    mesaNoche: { x: 194, y: 614, w: 30, h: 28 },
    baul: { x: 256, y: 610, w: 48, h: 32 },
    esCamaNoe: false
  },
  {
    id: 'jafet', nombre: 'Habitación de Jafet y su Esposa',
    x: 820, y: 474, w: 268, h: 202, doorX: 924, doorW: 60, doorTop: true,
    manta: '#9a3412', mantaH: '#ea580c', bordeManta: '#fdba74', alfombra: '#7c2d12',
    cama: { x: 966, y: 584, w: 96, h: 68 },
    mesaNoche: { x: 926, y: 614, w: 30, h: 28 },
    baul: { x: 848, y: 610, w: 48, h: 32 },
    esCamaNoe: false
  }
];

export const MESA_COMEDOR = { x: 466, y: 344, w: 220, h: 82 };
export const MESA_BITACORA = { x: 518, y: 564, w: 116, h: 64 };
export const VENTANAL_PISO_3 = { x: 410, y: 14, w: 332, h: 70 };

export const FAMILIARES_BASE = [
  {
    id: 'esposa_noe', nombre: 'Esposa de Noé', icono: '👩', pisoInicial: 3, x: 490, y: 294,
    tunica: '#9d174d', manto: '#fbcfe8', cabello: '#cbd5e1',
    dialogo: '¡Qué paz se respira hoy en el Arca! Preparé pan recién horneado y agua fresca en la mesa para cuando gustes comer.'
  },
  {
    id: 'sem', nombre: 'Sem', icono: '🧔', pisoInicial: 1, x: 928, y: 416,
    tunica: '#1d4ed8', manto: '#93c5fd', cabello: '#451a03',
    dialogo: 'Acabo de revisar los bebederos del Piso 1 y el heno está bien seco. ¡Los animales grandes están muy contentos!'
  },
  {
    id: 'esposa_sem', nombre: 'Esposa de Sem', icono: '👩', pisoInicial: 3, x: 640, y: 294,
    tunica: '#1e40af', manto: '#dbeafe', cabello: '#3f2e26',
    dialogo: 'Estoy ordenando las hierbas secas y ayudando a revisar que no falte alimento en ningún piso.'
  },
  {
    id: 'cam', nombre: 'Cam', icono: '🧔', pisoInicial: 2, x: 928, y: 416,
    tunica: '#047857', manto: '#6ee7b7', cabello: '#27272a',
    dialogo: 'En el Piso 2 los zorros y koalas disfrutan sus corrales. Da gusto verlos tan sanos.'
  },
  {
    id: 'esposa_cam', nombre: 'Esposa de Cam', icono: '👩', pisoInicial: 2, x: 540, y: 416,
    tunica: '#065f46', manto: '#a7f3d0', cabello: '#1f2937',
    dialogo: 'Cuidamos las verduras y semillas de la cubierta media; a las ardillas y tortugas les encantan.'
  },
  {
    id: 'jafet', nombre: 'Jafet', icono: '🧔', pisoInicial: 3, x: 1170, y: 416,
    tunica: '#c2410c', manto: '#fdba74', cabello: '#78350f',
    dialogo: 'También acondicionamos 4 corrales en el ala derecha de este piso, cerca de la luz del ventanal.'
  },
  {
    id: 'esposa_jafet', nombre: 'Esposa de Jafet', icono: '👩', pisoInicial: 1, x: 1260, y: 416,
    tunica: '#9a3412', manto: '#fed7aa', cabello: '#451a03',
    dialogo: 'Traigo agua fresca para los corrales. ¡Ver a todas las parejas en paz alegra el corazón!'
  }
];

// Spawns en y=128 (hitbox 146..158): 40px bajo escalera y 26px arriba del corral (y=184) -> imposible trabarse
export const ESCALERAS_POR_PISO = {
  1: [
    { x: 904, y: 74, w: 72, h: 46, destino: 2, label: '▲ SUBIR PISO 2', spawnX: 460, spawnY: 128 }
  ],
  2: [
    { x: 436, y: 74, w: 72, h: 46, destino: 1, label: '▼ BAJAR PISO 1', spawnX: 928, spawnY: 128 },
    { x: 1388, y: 74, w: 72, h: 46, destino: 3, label: '▲ SUBIR PISO 3', spawnX: 300, spawnY: 128 }
  ],
  3: [
    { x: 276, y: 74, w: 72, h: 46, destino: 2, label: '▼ BAJAR PISO 2', spawnX: 1412, spawnY: 128 }
  ]
};

export const PROPS_POR_PISO = {
  1: [
    { tipo: 'hay_station', x: 856, y: 410, accion: 'hay', msg: 'Estación de Heno: Toma un fardo para llevar a cualquier corral.' },
    { tipo: 'water_station', x: 988, y: 410, accion: 'water', msg: 'Cisterna y Estación de Agua: Toma un balde de agua fresca.' },
    { tipo: 'barrel', x: 72, y: 92, msg: 'Barriles de roble sellados con brea, llenos de agua dulce.' },
    { tipo: 'jar_large', x: 104, y: 94, msg: 'Ánfora de terracota con aceite de oliva para las lámparas.' },
    { tipo: 'hay_bale', x: 244, y: 94, msg: 'Pacas de heno dorado listas para los animales grandes.' },
    { tipo: 'crates', x: 600, y: 92, msg: 'Cajas de herramientas de carpintería y cuerdas.' },
    { tipo: 'sack', x: 1120, y: 94, msg: 'Sacos de trigo y cebada bien protegidos.' },
    { tipo: 'jar_large', x: 1460, y: 94, msg: 'Gran jarrón de barro pintado a mano.' },
    { tipo: 'barrel', x: 1780, y: 92, msg: 'Barril reforzado con aros de hierro.' },
    { tipo: 'trough', x: 312, y: 416, accion: 'water', msg: 'Bebedero comunal de la cubierta inferior.' },
    { tipo: 'jar_large', x: 1252, y: 414, msg: 'Ánfora de barro junto al pasillo este.' },
    { tipo: 'hay_bale', x: 1796, y: 416, msg: 'Paca de paja lista para los corrales.' },
    { tipo: 'crates', x: 96, y: 724, msg: 'Cajas apiladas con provisiones de fruta seca.' },
    { tipo: 'hay_bale', x: 640, y: 726, msg: 'Fardo de paja dorada.' },
    { tipo: 'jar_large', x: 1240, y: 724, msg: 'Ánfora grande de agua.' },
    { tipo: 'barrel', x: 1760, y: 724, msg: 'Barril de provisiones bien sujeto.' }
  ],
  2: [
    { tipo: 'hay_station', x: 856, y: 410, accion: 'hay', msg: 'Estación de Heno: Toma alimento fresco para el Piso 2.' },
    { tipo: 'water_station', x: 988, y: 410, accion: 'water', msg: 'Estación de Agua: Lleva un balde de agua fresca a cualquier corral.' },
    { tipo: 'jar_large', x: 84, y: 94, msg: 'Ánfora de terracota con agua purificada.' },
    { tipo: 'hay_bale', x: 116, y: 94, msg: 'Paca de heno suave para el bosque interior.' },
    { tipo: 'crates', x: 680, y: 92, msg: 'Cajas con hojas de eucalipto, bayas y semillas.' },
    { tipo: 'food_bundle', x: 714, y: 98, msg: 'Puesto de verduras frescas: lechuga, zanahorias y frutas.' },
    { tipo: 'sack', x: 1080, y: 94, msg: 'Saco de granos y semillas.' },
    { tipo: 'barrel', x: 1780, y: 92, msg: 'Barril de agua fresca.' },
    { tipo: 'trough', x: 312, y: 416, accion: 'water', msg: 'Bebedero de madera de la cubierta media.' },
    { tipo: 'bucket', x: 1252, y: 416, msg: 'Cubeta de madera.' },
    { tipo: 'jar_small', x: 1806, y: 416, msg: 'Pequeña vasija de barro.' },
    { tipo: 'crates', x: 104, y: 724, msg: 'Provisiones de la cubierta media.' },
    { tipo: 'jar_large', x: 920, y: 724, msg: 'Ánfora decorativa de terracota.' },
    { tipo: 'barrel', x: 1520, y: 724, msg: 'Barril de roble.' }
  ],
  3: [
    { tipo: 'hay_station', x: 1126, y: 398, accion: 'hay', msg: 'Estación de Heno: Toma un fardo para los animales del Piso 3.' },
    { tipo: 'water_station', x: 1174, y: 400, accion: 'water', msg: 'Estación de Agua: Lleva agua fresca al ala derecha.' },
    { tipo: 'jar_large', x: 382, y: 264, msg: 'Ánfora de agua fresca junto a la sala familiar.' },
    { tipo: 'jar_small', x: 760, y: 268, msg: 'Vasija de barro con flores secas.' },
    { tipo: 'barrel', x: 756, y: 584, msg: 'Barril de reserva de la cubierta superior.' },
    { tipo: 'crates', x: 376, y: 584, msg: 'Cajas de mantas limpias y pergaminos.' },
    { tipo: 'sack', x: 1526, y: 94, msg: 'Saco de semillas selectas para las aves.' },
    { tipo: 'barrel', x: 1780, y: 724, msg: 'Barril de agua limpia.' }
  ]
};

export function rectsColisionan(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function dimensionesProp(tipo, propsSprites) {
  if (tipo === 'trough') return { w: 34, h: 20, colH: 10 };
  if (tipo === 'water_station') return { w: 42, h: 28, colH: 14 };
  return propsSprites?.[tipo] || { w: 24, h: 24, colH: 10 };
}

export function esPosicionValida(piso, nx, ny, w = 24, h = 30, propsSprites = null) {
  const hitbox = { x: nx + 4, y: ny + 18, w: w - 8, h: h - 18 };
  if (hitbox.x < 38 || hitbox.x + hitbox.w > WORLD_W - 38) return false;
  if (hitbox.y < 78 || hitbox.y + hitbox.h > WORLD_H - 28) return false;

  // Corrales del piso (ahora Piso 3 también tiene 4 corrales en el ala derecha)
  for (const a of LISTA_ANIMALES) {
    if (a.piso === piso && rectsColisionan(hitbox, obtenerCorralAnimal(a))) return false;
  }

  if (piso === 3) {
    for (const hab of HABITACIONES_PISO_3) {
      const wallH = 14;
      if (rectsColisionan(hitbox, { x: hab.x, y: hab.y, w: 12, h: hab.h })) return false;
      if (rectsColisionan(hitbox, { x: hab.x + hab.w - 12, y: hab.y, w: 12, h: hab.h })) return false;
      if (hab.doorTop) {
        if (rectsColisionan(hitbox, { x: hab.x, y: hab.y, w: hab.doorX - hab.x, h: wallH })) return false;
        if (rectsColisionan(hitbox, { x: hab.doorX + hab.doorW, y: hab.y, w: (hab.x + hab.w) - (hab.doorX + hab.doorW), h: wallH })) return false;
      } else {
        if (rectsColisionan(hitbox, { x: hab.x, y: hab.y, w: hab.w, h: wallH })) return false;
      }
      if (!hab.doorTop) {
        if (rectsColisionan(hitbox, { x: hab.x, y: hab.y + hab.h - wallH, w: hab.doorX - hab.x, h: wallH })) return false;
        if (rectsColisionan(hitbox, { x: hab.doorX + hab.doorW, y: hab.y + hab.h - wallH, w: (hab.x + hab.w) - (hab.doorX + hab.doorW), h: wallH })) return false;
      } else {
        if (rectsColisionan(hitbox, { x: hab.x, y: hab.y + hab.h - wallH, w: hab.w, h: wallH })) return false;
      }
      if (rectsColisionan(hitbox, hab.cama)) return false;
      if (rectsColisionan(hitbox, hab.mesaNoche)) return false;
      if (rectsColisionan(hitbox, hab.baul)) return false;
    }
    if (rectsColisionan(hitbox, MESA_COMEDOR)) return false;
    if (rectsColisionan(hitbox, MESA_BITACORA)) return false;
  }

  for (const p of (PROPS_POR_PISO[piso] || [])) {
    const sp = dimensionesProp(p.tipo, propsSprites);
    if (rectsColisionan(hitbox, { x: p.x + 2, y: p.y + sp.h - sp.colH, w: sp.w - 4, h: sp.colH })) return false;
  }
  return true;
}

export function buscarObjetivoInteraccion(piso, noah, desbloqueadosSet, familiares, propsSprites, lupislupis = null) {
  const cx = noah.x + noah.w / 2;
  const cy = noah.y + noah.h / 2;

  for (const esc of ESCALERAS_POR_PISO[piso]) {
    if (Math.abs(cx - (esc.x + esc.w / 2)) < 46 && Math.abs(cy - (esc.y + esc.h / 2)) < 40) {
      return { tipo: 'escalera', data: esc, label: esc.label };
    }
  }

  if (lupislupis && lupislupis.piso === piso && Math.hypot(cx - (lupislupis.x + 12), cy - (lupislupis.y + 16)) < 46) {
    return { tipo: 'lupislupis', data: lupislupis, label: '🐰 Acariciar a Lupislupis' };
  }

  for (const fam of familiares) {
    if (fam.piso === piso && Math.hypot(cx - (fam.x + 12), cy - (fam.y + 16)) < 44) {
      return { tipo: 'npc', data: fam, label: `💬 Platicar con ${fam.nombre}` };
    }
  }

  if (piso === 3) {
    if (cx >= VENTANAL_PISO_3.x && cx <= VENTANAL_PISO_3.x + VENTANAL_PISO_3.w && cy < 134) {
      return { tipo: 'ventanal', label: '🕊️ Soltar la Paloma' };
    }
    const mc = MESA_COMEDOR;
    if (cx >= mc.x - 24 && cx <= mc.x + mc.w + 24 && cy >= mc.y - 26 && cy <= mc.y + mc.h + 26) {
      return { tipo: 'comedor', label: '🍞 Comer pan y beber agua' };
    }
    const m = MESA_BITACORA;
    if (cx >= m.x - 24 && cx <= m.x + m.w + 24 && cy >= m.y - 24 && cy <= m.y + m.h + 24) {
      return { tipo: 'bitacora', label: '📖 Abrir Bitácora y Colección' };
    }
    const camaNoe = HABITACIONES_PISO_3[0].cama;
    if (cx >= camaNoe.x - 26 && cx <= camaNoe.x + camaNoe.w + 26 && cy >= camaNoe.y - 26 && cy <= camaNoe.y + camaNoe.h + 26) {
      return { tipo: 'cama_noe', data: camaNoe, label: '🛏️ Subir a la cama y descansar' };
    }
  }

  // Corrales (en los 3 pisos) priorizados por dirección de mirada de Noé
  const dirVec = [
    { x: 0, y: 1 },
    { x: 0, y: -1 },
    { x: -1, y: 0 },
    { x: 1, y: 0 }
  ][noah.dir] || { x: 0, y: 1 };

  const margen = 32;
  let mejorCorral = null;
  let mejorScore = -Infinity;

  for (const a of LISTA_ANIMALES) {
    if (a.piso !== piso) continue;
    const r = obtenerCorralAnimal(a);
    if (cx < r.x - margen || cx > r.x + r.w + margen || cy < r.y - margen || cy > r.y + r.h + margen) continue;

    const nearX = Math.max(r.x, Math.min(cx, r.x + r.w));
    const nearY = Math.max(r.y, Math.min(cy, r.y + r.h));
    const vx = nearX - cx;
    const vy = nearY - cy;
    const dist = Math.hypot(vx, vy) || 1;
    const alineacion = (vx / dist) * dirVec.x + (vy / dist) * dirVec.y;
    const score = alineacion * 100 - dist;

    if (score > mejorScore) {
      mejorScore = score;
      mejorCorral = a;
    }
  }

  if (mejorCorral) {
    const activo = desbloqueadosSet.has(mejorCorral.id);
    let label = activo ? `💛 Acariciar y dar comida a ${mejorCorral.nombre}` : '🔒 Corral Bloqueado';
    if (activo && noah.carrying === 'hay') label = `🌾 Dar heno a ${mejorCorral.nombre}`;
    if (activo && noah.carrying === 'water') label = `💧 Dar agua a ${mejorCorral.nombre}`;
    return { tipo: 'corral', data: mejorCorral, label };
  }

  for (const p of (PROPS_POR_PISO[piso] || [])) {
    const sp = dimensionesProp(p.tipo, propsSprites);
    if (Math.hypot(cx - (p.x + sp.w / 2), cy - (p.y + sp.h / 2)) < 38) {
      let label = 'Inspeccionar';
      if (p.accion === 'hay') label = '🌾 Tomar fardo de heno';
      if (p.accion === 'water') label = '💧 Tomar balde de agua';
      return { tipo: 'prop', data: p, label };
    }
  }

  return null;
}