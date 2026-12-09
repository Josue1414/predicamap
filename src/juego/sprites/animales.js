import { SPRITE_SIZE } from '../mapaArca';
import { cargarImagenCache } from './cacheAssets';
import { crearOffscreen, px, sombraOval } from './canvas';

const PALETAS_ESPECIES = {
  leones: { arch: 'lion', c1: '#fae19c', c2: '#ebb54b', c3: '#c98724', c4: '#8f5212', belly: '#fff2cc', mane: '#7c2d12', maneH: '#b45309' },
  elefantes: { arch: 'heavy', c1: '#cbd5e1', c2: '#94a3b8', c3: '#64748b', c4: '#475569', belly: '#e2e8f0', trunk: true },
  jirafas: { arch: 'giraffe', c1: '#fef08a', c2: '#f5be49', c3: '#d48d22', c4: '#9c5a12', belly: '#fffbeb', spot: '#78350f' },
  rinocerontes: { arch: 'heavy', c1: '#b4bec9', c2: '#808b99', c3: '#5a6470', c4: '#3c444f', belly: '#cbd5e1', horn: true },
  osos: { arch: 'chubby', c1: '#b8764b', c2: '#8c4f28', c3: '#663416', c4: '#421f0c', belly: '#dfb089' },
  ciervos: { arch: 'deer', c1: '#e6a36e', c2: '#c2743c', c3: '#944f20', c4: '#633110', belly: '#fce7cf' },
  pandas: { arch: 'chubby', c1: '#ffffff', c2: '#f1f5f9', c3: '#cbd5e1', c4: '#94a3b8', belly: '#ffffff', patch: '#1f1b24' },
  ovejas: { arch: 'fluffy', c1: '#ffffff', c2: '#f5f0e6', c3: '#d6cdc0', c4: '#a89f91', belly: '#ffffff', face: '#524b47' },
  zorros: { arch: 'fox', c1: '#fdba74', c2: '#f97316', c3: '#c2410c', c4: '#7c2d12', belly: '#fff7ed', tailTip: '#ffffff' },
  pandas_rojos: { arch: 'redpanda', c1: '#fca568', c2: '#e05a26', c3: '#a83412', c4: '#471a14', belly: '#fff3e0', darkLegs: '#29171c' },
  mapaches: { arch: 'raccoon', c1: '#cbd5e1', c2: '#8e97a4', c3: '#5f6775', c4: '#3b404d', belly: '#e2e8f0', mask: '#241e29' },
  ardillas: { arch: 'squirrel', c1: '#fcd095', c2: '#d98a45', c3: '#a85a20', c4: '#6e3510', belly: '#ffedd5' },
  tortugas: { arch: 'turtle', c1: '#86efac', c2: '#4ade80', c3: '#16a34a', c4: '#14532d', belly: '#fef08a', shellF: '#a85228' },
  koalas: { arch: 'chubby', c1: '#e2e8f0', c2: '#a8b3c2', c3: '#737f91', c4: '#4b5563', belly: '#f8fafc', nose: '#1f1621' },
  lobos: { arch: 'wolf', c1: '#6b7280', c2: '#3f4454', c3: '#262936', c4: '#171821', belly: '#9ca3af' },
  buhos: { arch: 'owl', c1: '#ffffff', c2: '#fef08a', c3: '#f59e0b', c4: '#b45309', belly: '#ffffff' },
  caballos: { arch: 'deer', c1: '#c08457', c2: '#92542b', c3: '#6b3818', c4: '#42200a', belly: '#e6c29f' },
  camellos: { arch: 'heavy', c1: '#f5d796', c2: '#d4a353', c3: '#a67428', c4: '#6e4912', belly: '#fef3c7' },
  cebras: { arch: 'deer', c1: '#ffffff', c2: '#e2e8f0', c3: '#94a3b8', c4: '#1f1621', belly: '#ffffff', patch: '#1f1621' },
  hipopotamos: { arch: 'heavy', c1: '#c4b5fd', c2: '#8b7da8', c3: '#64587d', c4: '#423954', belly: '#ddd6fe' },
  canguros: { arch: 'fox', c1: '#e6a875', c2: '#bf7943', c3: '#8f5223', c4: '#5c3210', belly: '#fde6c8' },
  pinguinos: { arch: 'owl', c1: '#334155', c2: '#1e293b', c3: '#0f172a', c4: '#020617', belly: '#ffffff' },
  erizos: { arch: 'chubby', c1: '#a89078', c2: '#78604a', c3: '#523f2e', c4: '#332519', belly: '#f5e6d3' },
  nutrias: { arch: 'fox', c1: '#b88863', c2: '#8c5e3c', c3: '#613c22', c4: '#3b2210', belly: '#e8ccb3' },
  aguilas: { arch: 'owl', c1: '#92400e', c2: '#78350f', c3: '#451a03', c4: '#290f02', belly: '#fef3c7' },
  pavos_reales: { arch: 'owl', c1: '#2dd4bf', c2: '#0d9488', c3: '#1d4ed8', c4: '#1e3a8a', belly: '#ccfbf1' },
  alpacas: { arch: 'fluffy', c1: '#fffbeb', c2: '#fde68a', c3: '#d97706', c4: '#92400e', belly: '#ffffff' },
  flamencos: { arch: 'owl', c1: '#fbcfe8', c2: '#f472b6', c3: '#db2777', c4: '#9d174d', belly: '#fce7f3' }
};

function dibujarCola(g, ox, oy, pal, bob, f, fast) {
  const wag = (f % 2 === 1 ? -1 : 0) * (fast ? 2 : 1);
  const out = '#1f1621';
  if (['fox', 'redpanda', 'raccoon', 'squirrel', 'wolf'].includes(pal.arch)) {
    px(g, ox + 3, oy + 14 + bob + wag, 9, 10, out);
    px(g, ox + 4, oy + 15 + bob + wag, 7, 8, pal.c2);
    px(g, ox + 4, oy + 15 + bob + wag, 5, 3, pal.c1);
    px(g, ox + 6, oy + 20 + bob + wag, 5, 3, pal.c3);
    if (pal.tailTip) px(g, ox + 4, oy + 15 + bob + wag, 3, 4, pal.tailTip);
    if (pal.arch === 'raccoon' || pal.arch === 'redpanda') {
      px(g, ox + 5, oy + 17 + bob + wag, 5, 2, pal.c4);
      px(g, ox + 5, oy + 21 + bob + wag, 5, 2, pal.c4);
    }
  } else if (pal.arch !== 'owl' && pal.arch !== 'turtle') {
    px(g, ox + 5, oy + 18 + bob + wag, 4, 5, out);
    px(g, ox + 6, oy + 19 + bob + wag, 2, 3, pal.c3);
  }
}

function dibujarBuho32(g, ox, oy, pal, esMacho, bob, headDip, eyesHappy, stepA, stepB, out) {
  px(g, ox + 11, oy + 25 + Math.max(0, stepA), 3, 3, '#c2410c');
  px(g, ox + 18, oy + 25 + Math.max(0, stepB), 3, 3, '#c2410c');
  px(g, ox + 8, oy + 7 + bob + headDip, 16, 19, out);
  px(g, ox + 9, oy + 8 + bob + headDip, 14, 17, pal.c1);
  px(g, ox + 9, oy + 14 + bob + headDip, 3, 9, pal.c2);
  px(g, ox + 9, oy + 18 + bob + headDip, 3, 5, pal.c3);
  px(g, ox + 20, oy + 14 + bob + headDip, 3, 9, pal.c2);
  px(g, ox + 20, oy + 18 + bob + headDip, 3, 5, pal.c3);
  px(g, ox + 15, oy + 13 + bob + headDip, 2, 3, '#ea580c');
  if (eyesHappy) {
    px(g, ox + 11, oy + 12 + bob + headDip, 3, 1, out);
    px(g, ox + 18, oy + 12 + bob + headDip, 3, 1, out);
  } else {
    px(g, ox + 11, oy + 11 + bob + headDip, 2, 2, out);
    px(g, ox + 11, oy + 11 + bob + headDip, 1, 1, '#ffffff');
    px(g, ox + 19, oy + 11 + bob + headDip, 2, 2, out);
    px(g, ox + 19, oy + 11 + bob + headDip, 1, 1, '#ffffff');
  }
  if (!esMacho) {
    px(g, ox + 19, oy + 7 + bob + headDip, 3, 3, '#f472b6');
    px(g, ox + 20, oy + 8 + bob + headDip, 1, 1, '#fef08a');
  }
}

function dibujarTortuga32(g, ox, oy, pal, esMacho, bob, headDip, eyesHappy, stepA, stepB, out) {
  px(g, ox + 8, oy + 23 + Math.max(0, stepA), 4, 4, out);
  px(g, ox + 9, oy + 23 + Math.max(0, stepA), 2, 3, pal.c2);
  px(g, ox + 18, oy + 23 + Math.max(0, stepB), 4, 4, out);
  px(g, ox + 19, oy + 23 + Math.max(0, stepB), 2, 3, pal.c2);
  const shellMain = esMacho ? pal.c3 : pal.shellF;
  const shellHi = esMacho ? pal.c2 : '#d97745';
  px(g, ox + 6, oy + 13 + bob, 16, 11, out);
  px(g, ox + 7, oy + 14 + bob, 14, 9, shellMain);
  px(g, ox + 9, oy + 14 + bob, 10, 4, shellHi);
  px(g, ox + 7, oy + 21 + bob, 14, 2, pal.belly);
  px(g, ox + 19, oy + 13 + bob + headDip, 9, 8, out);
  px(g, ox + 20, oy + 14 + bob + headDip, 7, 6, pal.c2);
  px(g, ox + 21, oy + 14 + bob + headDip, 5, 2, pal.c1);
  if (eyesHappy) {
    px(g, ox + 23, oy + 16 + bob + headDip, 3, 1, out);
  } else {
    px(g, ox + 24, oy + 15 + bob + headDip, 2, 2, out);
    px(g, ox + 24, oy + 15 + bob + headDip, 1, 1, '#ffffff');
  }
  if (esMacho) px(g, ox + 20, oy + 20 + bob + headDip, 5, 2, '#ef4444');
  else px(g, ox + 21, oy + 12 + bob + headDip, 3, 3, '#f472b6');
}

function dibujarMamifero32(g, ox, oy, pal, esMacho, bob, headDip, eyesHappy, stepA, stepB, out) {
  const legColor = pal.darkLegs || pal.c3;
  const bodyY = pal.arch === 'giraffe' ? 14 : 15;
  const bodyH = pal.arch === 'heavy' ? 11 : 10;

  px(g, ox + 9, oy + 23 + Math.max(0, stepA), 5, 5, out);
  px(g, ox + 10, oy + 23 + Math.max(0, stepA), 3, 4, legColor);
  px(g, ox + 18, oy + 23 + Math.max(0, stepB), 5, 5, out);
  px(g, ox + 19, oy + 23 + Math.max(0, stepB), 3, 4, legColor);

  px(g, ox + 8, oy + bodyY + bob, 16, bodyH, out);
  px(g, ox + 9, oy + bodyY + 1 + bob, 14, bodyH - 2, pal.c2);
  px(g, ox + 10, oy + bodyY + 1 + bob, 12, 3, pal.c1);
  px(g, ox + 9, oy + bodyY + bodyH - 3 + bob, 14, 2, pal.c3);
  px(g, ox + 12, oy + bodyY + 3 + bob, 8, bodyH - 4, pal.belly);
  if (pal.arch === 'fluffy') {
    px(g, ox + 9, oy + bodyY + 2 + bob, 2, 2, '#ffffff');
    px(g, ox + 20, oy + bodyY + 3 + bob, 2, 2, '#ffffff');
  }
  if (pal.patch) {
    px(g, ox + 9, oy + bodyY + 1 + bob, 4, bodyH - 2, pal.patch);
    px(g, ox + 19, oy + bodyY + 4 + bob, 4, 4, pal.patch);
  }
  if (pal.spot) {
    px(g, ox + 10, oy + bodyY + 3 + bob, 2, 2, pal.spot);
    px(g, ox + 18, oy + bodyY + 4 + bob, 2, 2, pal.spot);
  }

  const hy = (pal.arch === 'giraffe' ? 3 : 6) + bob + headDip;
  const hx = 10;

  if (pal.arch === 'giraffe') {
    px(g, ox + 13, oy + 11 + bob + headDip, 6, 6, out);
    px(g, ox + 14, oy + 11 + bob + headDip, 4, 6, pal.c2);
    px(g, ox + 15, oy + 13 + bob + headDip, 2, 2, pal.spot);
  }
  if (pal.arch === 'lion' && esMacho) {
    px(g, ox + hx - 2, oy + hy - 2, 17, 15, out);
    px(g, ox + hx - 1, oy + hy - 1, 15, 13, pal.mane);
    px(g, ox + hx, oy + hy - 1, 13, 4, pal.maneH);
  }

  if (pal.arch === 'deer' && esMacho) {
    px(g, ox + hx + 1, oy + hy - 4, 2, 4, '#6b3e1b');
    px(g, ox + hx - 1, oy + hy - 4, 3, 1, '#6b3e1b');
    px(g, ox + hx + 10, oy + hy - 4, 2, 4, '#6b3e1b');
    px(g, ox + hx + 11, oy + hy - 4, 3, 1, '#6b3e1b');
  } else if (pal.trunk) {
    px(g, ox + hx - 3, oy + hy + 2, 4, 7, out);
    px(g, ox + hx - 2, oy + hy + 3, 3, 5, pal.c3);
    px(g, ox + hx + 12, oy + hy + 2, 4, 7, out);
    px(g, ox + hx + 12, oy + hy + 3, 3, 5, pal.c3);
  } else {
    px(g, ox + hx, oy + hy - 3, 4, 4, out);
    px(g, ox + hx + 1, oy + hy - 2, 2, 3, pal.patch || pal.c2);
    px(g, ox + hx + 9, oy + hy - 3, 4, 4, out);
    px(g, ox + hx + 10, oy + hy - 2, 2, 3, pal.patch || pal.c2);
    if (['fox', 'redpanda', 'wolf'].includes(pal.arch)) {
      px(g, ox + hx + 1, oy + hy - 2, 2, 2, '#fff7ed');
      px(g, ox + hx + 10, oy + hy - 2, 2, 2, '#fff7ed');
    }
  }

  px(g, ox + hx, oy + hy, 13, 11, out);
  px(g, ox + hx + 1, oy + hy + 1, 11, 9, pal.face || pal.c2);
  px(g, ox + hx + 2, oy + hy + 1, 9, 3, pal.face ? '#6e6560' : pal.c1);
  px(g, ox + hx + 2, oy + hy + 6, 9, 4, pal.belly);
  px(g, ox + hx + 6, oy + hy + 6, 2, 2, pal.nose || out);

  if (pal.mask) px(g, ox + hx + 2, oy + hy + 4, 9, 3, pal.mask);
  else if (pal.patch) {
    px(g, ox + hx + 2, oy + hy + 4, 3, 3, pal.patch);
    px(g, ox + hx + 8, oy + hy + 4, 3, 3, pal.patch);
  }

  if (pal.trunk) {
    px(g, ox + hx + 11, oy + hy + 5, 4, 7, out);
    px(g, ox + hx + 11, oy + hy + 6, 3, 5, pal.c2);
    if (esMacho) px(g, ox + hx + 10, oy + hy + 8, 2, 2, '#ffffff');
  } else if (pal.horn) {
    px(g, ox + hx + 12, oy + hy + 3, 3, 4, '#e2e8f0');
    px(g, ox + hx + 13, oy + hy + 2, 2, 2, '#ffffff');
  }

  if (eyesHappy) {
    px(g, ox + hx + 3, oy + hy + 5, 2, 1, out);
    px(g, ox + hx + 9, oy + hy + 5, 2, 1, out);
    px(g, ox + hx + 2, oy + hy + 7, 2, 1, '#fb7185');
    px(g, ox + hx + 10, oy + hy + 7, 2, 1, '#fb7185');
  } else {
    px(g, ox + hx + 3, oy + hy + 4, 2, 2, out);
    px(g, ox + hx + 3, oy + hy + 4, 1, 1, '#ffffff');
    px(g, ox + hx + 9, oy + hy + 4, 2, 2, out);
    px(g, ox + hx + 9, oy + hy + 4, 1, 1, '#ffffff');
  }

  if (!esMacho && pal.arch !== 'lion' && pal.arch !== 'deer') {
    px(g, ox + hx + 9, oy + hy - 1, 3, 3, '#f472b6');
    px(g, ox + hx + 10, oy + hy, 1, 1, '#fef08a');
  }
}

export function generarSpriteSheetAnimal(especieId, genero) {
  const { canvas: c, ctx: g } = crearOffscreen(SPRITE_SIZE * 4, SPRITE_SIZE * 3);
  const pal = PALETAS_ESPECIES[especieId] || PALETAS_ESPECIES.ovejas;
  const esMacho = genero === 'M';
  const out = '#1f1621';

  for (let row = 0; row < 3; row++) {
    for (let f = 0; f < 4; f++) {
      const ox = f * SPRITE_SIZE;
      const oy = row * SPRITE_SIZE;
      const isWalk = row === 0;
      const isApproach = row === 1;
      const isEat = row === 2;

      const bob = isWalk ? (f % 2 === 1 ? -1 : 0) : isApproach ? (f % 2 === 1 ? -2 : 0) : (f === 1 || f === 2 ? 1 : 0);
      const stepA = (isWalk || isApproach) ? (f === 1 ? -2 : (f === 3 ? 1 : 0)) : 0;
      const stepB = (isWalk || isApproach) ? (f === 3 ? -2 : (f === 1 ? 1 : 0)) : 0;
      const headDip = isEat ? (f === 1 ? 3 : (f === 2 ? 2 : 1)) : (isApproach && f % 2 === 1 ? -1 : 0);
      const eyesHappy = isEat && (f === 2 || f === 3);

      sombraOval(g, ox + 16, oy + 28, 9, 2.5);
      dibujarCola(g, ox, oy, pal, bob, f, isApproach);

      if (pal.arch === 'owl') dibujarBuho32(g, ox, oy, pal, esMacho, bob, headDip, eyesHappy, stepA, stepB, out);
      else if (pal.arch === 'turtle') dibujarTortuga32(g, ox, oy, pal, esMacho, bob, headDip, eyesHappy, stepA, stepB, out);
      else dibujarMamifero32(g, ox, oy, pal, esMacho, bob, headDip, eyesHappy, stepA, stepB, out);

      if (isEat && (f === 1 || f === 2)) {
        px(g, ox + 22, oy + 24 + (f % 2), 2, 2, '#fde047');
        px(g, ox + 25, oy + 22, 2, 2, '#4ade80');
      }
    }
  }
  return c;
}

const MAPA_ESTADO_ACCION = {
  walk: 'caminar',
  pause: 'idle',
  approach: 'caminar',
  approach_water: 'caminar',
  approach_pet: 'caminar',
  eat: 'comer',
  drink: 'beber',
  play: 'jugar',
  sleep: 'dormir',
  pet: 'acariciar'
};

function dibujarRecortePNG(ctx, img, col, row, cols, rows, dx, dy, cfg, flip) {
  const fw = img.width / cols;
  const fh = img.height / rows;
  const escala = cfg.escala || 1.6;
  const offsetY = cfg.offsetY || 0;
  const drawW = Math.round(32 * escala);
  const drawH = Math.round((fh / fw) * drawW);
  const usarSuavizado = cfg.suavizado !== undefined ? cfg.suavizado : fw > 96;

  ctx.save();
  ctx.imageSmoothingEnabled = usarSuavizado;
  if (usarSuavizado) ctx.imageSmoothingQuality = 'high';
  ctx.translate(dx, dy + offsetY);
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(img, col * fw, row * fh, fw, fh, -drawW / 2, -drawH + 22, drawW, drawH);
  ctx.restore();
}

function resolverEntradaAccion(cfg, genero, accion) {
  const setGenero = cfg[genero];
  const setMacho = cfg.M;
  const url = (setGenero && typeof setGenero === 'object' ? setGenero[accion] : null)
    || (setMacho && typeof setMacho === 'object' ? setMacho[accion] : null);
  if (!url) return null;
  const entrada = cargarImagenCache(url);
  return entrada?.lista && !entrada.error ? entrada : null;
}

export function dibujarSpriteAnimal(ctx, inst, especie, spritesProcedurales) {
  const dx = Math.round(inst.x);
  const dy = Math.round(inst.y);
  const cfg = especie?.sprites;
  const flip = cfg?.flipX !== false && inst.facingLeft;

  if (cfg) {
    const setGenero = cfg[inst.genero] || cfg.M;

    if (typeof setGenero === 'string') {
      const entrada = cargarImagenCache(setGenero);
      if (entrada?.lista && !entrada.error) {
        const row = (inst.state === 'approach' || inst.state === 'approach_water' || inst.state === 'approach_pet' || inst.state === 'play')
          ? 1
          : (inst.state === 'eat' || inst.state === 'drink' || inst.state === 'pet' ? 2 : 0);
        const col = inst.state === 'pause' || inst.state === 'sleep' ? 0 : (inst.frame % 4);
        dibujarRecortePNG(ctx, entrada.img, col, row, 4, 3, dx, dy, cfg, flip);
        return { usoPNG: true, tieneAccion: false };
      }
    } else if (setGenero && typeof setGenero === 'object') {
      const cols = cfg.cols || 4;
      const rows = cfg.rows || 2;
      const accion = MAPA_ESTADO_ACCION[inst.state] || 'caminar';

      // 1) Intenta la acción exacta (ej. dormir, comer, acariciar, jugar, beber, idle)
      const entradaExacta = resolverEntradaAccion(cfg, inst.genero, accion);
      if (entradaExacta) {
        const fIdx = inst.frame % (cols * rows);
        dibujarRecortePNG(ctx, entradaExacta.img, fIdx % cols, Math.floor(fIdx / cols), cols, rows, dx, dy, cfg, flip);
        return { usoPNG: true, tieneAccion: true };
      }

      // 2) Si falta una acción opcional (ej. idle o beber), usa su propio `caminar` PNG en vez del procedural
      const entradaCaminar = resolverEntradaAccion(cfg, inst.genero, 'caminar');
      if (entradaCaminar) {
        const quieto = inst.state === 'pause' || inst.state === 'sleep' || inst.state === 'drink';
        const fIdx = quieto ? 0 : (inst.frame % (cols * rows));
        dibujarRecortePNG(ctx, entradaCaminar.img, fIdx % cols, Math.floor(fIdx / cols), cols, rows, dx, dy, cfg, flip);
        return { usoPNG: true, tieneAccion: false };
      }

      // 3) Respaldo opcional si se usa hoja base_3x4
      const entradaBase = resolverEntradaAccion(cfg, inst.genero, 'base_3x4');
      if (entradaBase) {
        const row = (inst.state === 'approach' || inst.state === 'approach_water' || inst.state === 'approach_pet' || inst.state === 'play')
          ? 1
          : (inst.state === 'eat' || inst.state === 'drink' || inst.state === 'pet' ? 2 : 0);
        const col = inst.state === 'pause' || inst.state === 'sleep' ? 0 : (inst.frame % 4);
        dibujarRecortePNG(ctx, entradaBase.img, col, row, 4, 3, dx, dy, cfg, flip);
        return { usoPNG: true, tieneAccion: false };
      }
    }
  }

  // 4) Respaldo procedural 16-bit para animales sin PNG aún
  const sheet = spritesProcedurales[inst.especieId]?.[inst.genero];
  if (!sheet) return { usoPNG: false, tieneAccion: false };
  const row = (inst.state === 'approach' || inst.state === 'approach_water' || inst.state === 'approach_pet' || inst.state === 'play')
    ? 1
    : (inst.state === 'eat' || inst.state === 'drink' || inst.state === 'pet' ? 2 : 0);
  const frame = inst.state === 'sleep' || inst.state === 'pause' ? 0 : (inst.frame % 4);
  const drawSize = 52;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(dx, dy);
  if (inst.facingLeft) ctx.scale(-1, 1);
  ctx.drawImage(sheet, frame * SPRITE_SIZE, row * SPRITE_SIZE, SPRITE_SIZE, SPRITE_SIZE, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
  ctx.restore();
  return { usoPNG: false, tieneAccion: false };
}
