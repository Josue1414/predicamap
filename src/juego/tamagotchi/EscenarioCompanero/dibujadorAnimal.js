// src/juego/tamagotchi/EscenarioCompanero/dibujadorAnimal.js
import { LISTA_ANIMALES } from '../../../utilidades/animalitos';
import { cargarImagenCache } from '../../sprites/cacheAssets';
import { ESCENARIO_TAMAGOTCHI, obtenerConfigTamagotchi } from '../catalogoTamagotchi';
import {
  BASE_DRAW_H,
  BASE_FILAS_4,
  BASE_FILAS_6,
  STAGE_W,
  clamp,
  imgLista,
  obtenerMargenInferiorSprite
} from './escenarioUtils';

// Acciones que siempre deben mantener patas/base pegadas al suelo frame por frame
const ACCIONES_EN_SUELO = new Set([
  'idle', 'caminar', 'correr', 'comer', 'beber', 'sucio', 'triste', 'dormir', 'arropar'
]);

const MANCHAS_SUCIEDAD = [
  { rx: -0.09, ry: 0.62, w: 7, h: 4.5, rot: 0.3, nivel: 1 },
  { rx: 0.08, ry: 0.68, w: 6, h: 4, rot: -0.2, nivel: 1 },
  { rx: -0.02, ry: 0.75, w: 5.5, h: 3.5, rot: 0.1, nivel: 1 },
  { rx: 0.05, ry: 0.54, w: 5, h: 3.2, rot: -0.4, nivel: 1 },
  { rx: -0.12, ry: 0.52, w: 8.5, h: 5.5, rot: -0.25, nivel: 2 },
  { rx: 0.11, ry: 0.60, w: 8, h: 5, rot: 0.35, nivel: 2 },
  { rx: -0.05, ry: 0.46, w: 6.5, h: 4.2, rot: 0.15, nivel: 2 },
  { rx: 0.02, ry: 0.72, w: 9, h: 5, rot: -0.15, nivel: 2 }
];

function dibujarManchasCuerpo(ctx, { higiene, drawW, drawH, drawY, escala, accionActual, dentroDeTina, esArropar }) {
  if (dentroDeTina || esArropar || higiene >= 80) return;
  if (accionActual === 'sucio' && higiene <= 30) return;

  const nivel = higiene <= 30 ? 3 : higiene <= 54 ? 2 : 1;
  const alpha = nivel === 3 ? 0.68 : nivel === 2 ? 0.56 : 0.36;

  ctx.save();
  MANCHAS_SUCIEDAD.forEach((m, i) => {
    if (m.nivel > nivel) return;
    const mx = m.rx * drawW;
    const my = drawY + m.ry * drawH;
    const mw = m.w * escala * (nivel === 3 ? 1.15 : 1);
    const mh = m.h * escala * (nivel === 3 ? 1.15 : 1);

    ctx.fillStyle = i % 2 === 0
      ? `rgba(88, 56, 28, ${alpha})`
      : `rgba(116, 82, 46, ${(alpha * 0.85).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(mx, my, mw, mh, m.rot, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

function dibujarEfectosHigiene(ctx, { higiene, pos, drawH, escala, tiempo, accionActual, dentroDeTina }) {
  if (dentroDeTina) return;
  const centroY = pos.y - drawH * 0.52;

  if (higiene >= 98 && accionActual !== 'dormir') {
    ctx.save();
    [[-34, -26, 0], [32, -14, 1.8], [6, -48, 3.2]].forEach(([ox, oy, fase]) => {
      const pulso = Math.max(0, Math.sin(tiempo * 3.2 + fase));
      if (pulso < 0.25) return;
      const r = (3 + pulso * 3.5) * escala;
      const sx = pos.x + ox * escala;
      const sy = centroY + oy * escala;
      ctx.fillStyle = `rgba(224, 248, 255, ${(pulso * 0.85).toFixed(2)})`;
      ctx.beginPath();
      ctx.moveTo(sx, sy - r);
      ctx.lineTo(sx + r * 0.32, sy - r * 0.32);
      ctx.lineTo(sx + r, sy);
      ctx.lineTo(sx + r * 0.32, sy + r * 0.32);
      ctx.lineTo(sx, sy + r);
      ctx.lineTo(sx - r * 0.32, sy + r * 0.32);
      ctx.lineTo(sx - r, sy);
      ctx.lineTo(sx - r * 0.32, sy - r * 0.32);
      ctx.closePath();
      ctx.fill();
    });
    ctx.restore();
    return;
  }

  if (higiene <= 54 || (higiene <= 79 && (accionActual === 'caminar' || accionActual === 'correr'))) {
    ctx.save();
    const cant = higiene <= 54 ? 4 : 2;
    for (let i = 0; i < cant; i++) {
      const progreso = (tiempo * 0.8 + i * 0.27) % 1;
      const px = pos.x + Math.sin(tiempo * 2 + i * 2.1) * (28 * escala);
      const py = (higiene <= 54 ? centroY + 18 : pos.y - 8) - progreso * 26 * escala;
      ctx.fillStyle = `rgba(148, 114, 78, ${((1 - progreso) * 0.45).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(px, py, (2.2 + (i % 2)) * escala, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  if (higiene <= 30) {
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const ang = tiempo * (2.6 + i * 0.45) + i * 2.1;
      const fx = pos.x + Math.cos(ang) * (44 + i * 7) * escala;
      const fy = centroY - 12 * escala + Math.sin(ang * 1.7) * (16 + i * 4) * escala;
      const aleteo = Math.sin(tiempo * 34 + i) * 1.8;

      ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
      ctx.beginPath();
      ctx.ellipse(fx - 2.2, fy - 2 + aleteo * 0.4, 2.4, 1.3, -0.5, 0, Math.PI * 2);
      ctx.ellipse(fx + 2.2, fy - 2 - aleteo * 0.4, 2.4, 1.3, 0.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#1c1917';
      ctx.beginPath();
      ctx.arc(fx, fy, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

export function dibujarAnimal(ctx, {
  mascota,
  accionActual,
  pos,
  escalaActual,
  facing,
  enEstacionActual,
  tiempo,
  tiempoAccion = 0,
  frameIdx,
  layout,
  areaCaminable,
  reportarError
}) {
  const cfg = obtenerConfigTamagotchi(mascota.especieId);
  if (cfg?.hojas) {
    Object.values(cfg.hojas).forEach((hoja) => reportarError(cargarImagenCache(hoja.url), hoja.url));
  }

  const spec = cfg?.acciones?.[accionActual] || cfg?.acciones?.idle;
  const hojaDef = spec ? cfg.hojas[spec.hoja] : null;
  const entrada = hojaDef ? cargarImagenCache(hojaDef.url) : null;
  const entradaLista = imgLista(entrada);
  const hojaBase = cfg?.hojas?.base;
  const entradaBase = hojaBase && hojaDef?.url !== hojaBase.url ? cargarImagenCache(hojaBase.url) : entrada;
  const baseLista = imgLista(entradaBase);
  const hojaUsada = entradaLista ? hojaDef : baseLista ? hojaBase : null;
  const entradaUsada = entradaLista ? entrada : baseLista ? entradaBase : null;

  const estDormir = layout.estaciones?.dormir;
  const estaEnHeno = Boolean(mascota?.durmiendo)
    || enEstacionActual === 'dormir'
    || (estDormir && Math.hypot(pos.x - estDormir.x, pos.y - estDormir.y) < 72);
  const dentroDeTina = accionActual === 'banar'
    || (enEstacionActual === 'banar' && accionActual !== 'caminar' && accionActual !== 'correr');
  const esArropar = accionActual === 'arropar' && entradaLista;

  const factorY = clamp((pos.y - areaCaminable.minY) / (areaCaminable.maxY - areaCaminable.minY), 0, 1);
  const escala = (0.86 + factorY * 0.22) * escalaActual;

  // Sombra centrada justo debajo del punto de apoyo real
  if (!dentroDeTina) {
    const enNido = accionActual === 'dormir' || (accionActual === 'arropar' && estaEnHeno);
    ctx.save();
    ctx.fillStyle = enNido ? 'rgba(26,14,6,0.16)' : 'rgba(26,14,6,0.30)';
    ctx.beginPath();
    ctx.ellipse(
      pos.x,
      pos.y - (enNido ? 2 : 3),
      (enNido ? 58 : 56) * escala,
      (enNido ? 11 : 12) * escala,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.restore();
  }

  if (hojaUsada && entradaUsada) {
    let rows = hojaUsada.rows;
    let fila = entradaLista ? spec.fila : 0;
    if (hojaUsada === hojaBase) {
      const esHoja6 = (entradaUsada.img.naturalHeight / entradaUsada.img.naturalWidth) > 1.25;
      rows = esHoja6 ? 6 : 4;
      fila = (esHoja6 ? BASE_FILAS_6 : BASE_FILAS_4)[accionActual] ?? 0;
    }

    let col = frameIdx % hojaUsada.cols;
    let respiracionY = 1;
    const totalFrames = entradaLista && spec?.frames
      ? Math.min(spec.frames, hojaUsada.cols * rows)
      : hojaUsada.cols;

    if (esArropar) {
      if (estaEnHeno) {
        col = 3;
        respiracionY = 1 + Math.sin(tiempo * 2.2) * 0.018;
      } else {
        col = tiempoAccion < 0.48 ? 0 : 1;
        respiracionY = col === 1 ? (1 + Math.sin(tiempo * 2.4) * 0.016) : 1;
      }
    } else if (entradaLista && totalFrames > hojaUsada.cols) {
      let idx;
      if (spec.loopInicio != null && spec.loopFin != null && frameIdx > spec.loopFin) {
        const largoLoop = spec.loopFin - spec.loopInicio + 1;
        idx = spec.loopInicio + ((frameIdx - spec.loopInicio) % largoLoop);
      } else {
        idx = frameIdx % totalFrames;
      }
      fila = Math.floor(idx / hojaUsada.cols);
      col = idx % hojaUsada.cols;
    }

    const ancho = entradaUsada.img.naturalWidth;
    const alto = entradaUsada.img.naturalHeight;
    const sxCelda = Math.floor((col * ancho) / hojaUsada.cols);
    const sxFin = Math.floor(((col + 1) * ancho) / hojaUsada.cols);
    const syCelda = Math.floor((fila * alto) / rows);
    const syFin = Math.floor(((fila + 1) * alto) / rows);
    const margen = 1;
    const sx = sxCelda + margen;
    const sy = syCelda + margen;
    const sw = Math.max(1, sxFin - sxCelda - margen * 2);
    const sh = Math.max(1, syFin - syCelda - margen * 2);

    const drawH = Math.round(BASE_DRAW_H * escala);
    const drawW = Math.round(drawH * (sw / sh));

    // Mide por fotograma exacto en acciones terrestres para eliminar cualquier flotación
    const colMedicion = ACCIONES_EN_SUELO.has(accionActual) ? col : null;
    const margenInfPct = obtenerMargenInferiorSprite(
      entradaUsada.img,
      hojaUsada.cols,
      rows,
      fila,
      colMedicion
    );

    const ajusteBase = dentroDeTina
      ? 16
      : accionActual === 'beber'
        ? 14
        : (accionActual === 'dormir' || (esArropar && estaEnHeno) ? 10 : 7);

    const drawX = Math.round(-drawW / 2);
    const drawY = Math.round(-drawH + drawH * margenInfPct + ajusteBase);
    const facingBase = (entradaLista && spec?.facingBase) || 1;
    const debeVoltear = (accionActual === 'caminar' || accionActual === 'correr' || accionActual === 'beber')
      && (facingBase === -1 ? facing > 0 : facing < 0);

    ctx.save();
    if (dentroDeTina && layout.tinaRecorteY) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(STAGE_W, 0);
      ctx.lineTo(STAGE_W, layout.tinaRecorteY - 6);
      ctx.quadraticCurveTo(pos.x, layout.tinaRecorteY + 12, 0, layout.tinaRecorteY - 6);
      ctx.closePath();
      ctx.clip();
    }

    const asustadoTormenta = Boolean(ESCENARIO_TAMAGOTCHI.asustadoTormenta)
      && accionActual !== 'arropar'
      && accionActual !== 'banar';
    const temblorX = asustadoTormenta ? Math.round(Math.sin(tiempo * 42) * 2) : 0;

    ctx.translate(Math.round(pos.x) + temblorX, Math.round(pos.y));
    ctx.scale(debeVoltear ? -1 : 1, respiracionY);
    if (accionActual === 'beber' && facingBase === 1) {
      ctx.rotate(0.09);
    }
    ctx.drawImage(entradaUsada.img, sx, sy, sw, sh, drawX, drawY, drawW, drawH);

    dibujarManchasCuerpo(ctx, {
      higiene: mascota.higiene ?? 100,
      drawW,
      drawH,
      drawY,
      escala,
      accionActual,
      dentroDeTina,
      esArropar
    });

    ctx.restore();

    dibujarEfectosHigiene(ctx, {
      higiene: mascota.higiene ?? 100,
      pos,
      drawH,
      escala,
      tiempo,
      accionActual,
      dentroDeTina
    });

    if (asustadoTormenta) {
      const gx = pos.x + 34 * escala;
      const gy = pos.y - drawH + 36 * escala + Math.sin(tiempo * 6) * 2.5;
      ctx.save();
      ctx.fillStyle = 'rgba(125, 211, 252, 0.92)';
      ctx.strokeStyle = '#0c4a6e';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(gx, gy - 9 * escala);
      ctx.quadraticCurveTo(gx + 6 * escala, gy, gx, gy + 5 * escala);
      ctx.quadraticCurveTo(gx - 6 * escala, gy, gx, gy - 9 * escala);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.font = `900 ${Math.round(14 * escala)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#1e1b4b';
      ctx.lineWidth = 3;
      ctx.strokeText('⚡', pos.x - 36 * escala, gy - 4 * escala);
      ctx.fillStyle = '#fde047';
      ctx.fillText('⚡', pos.x - 36 * escala, gy - 4 * escala);
      ctx.restore();
    }

    if (dentroDeTina) {
      const espumaY = (layout.tinaRecorteY || pos.y - 20) - 8;
      ctx.save();
      ctx.strokeStyle = 'rgba(214, 244, 255, 0.74)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(pos.x, espumaY + 3, 56, 7, 0, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();

      ctx.fillStyle = 'rgba(240, 249, 255, 0.90)';
      for (let i = -3; i <= 3; i++) {
        const bx = pos.x + i * 17 + Math.sin(tiempo * 4 + i) * 2.5;
        const by = espumaY + Math.cos(tiempo * 3 + i) * 2 + (Math.abs(i) === 3 ? -3 : 0);
        ctx.beginPath();
        ctx.arc(bx, by, 7.5 + (Math.abs(i) % 2) * 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    return (entradaLista ? spec.vel : 0.34) || 0.30;
  }

  const esp = LISTA_ANIMALES.find((animal) => animal.id === mascota.especieId);
  const bob = Math.round(Math.sin(tiempo * (accionActual === 'jugar' ? 10 : 3.5)) * (accionActual === 'jugar' ? 10 : 4));
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.font = `${Math.round(124 * escala)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(esp?.icono || '🐾', pos.x, pos.y - 78 + bob);
  ctx.restore();
  return 0.35;
}