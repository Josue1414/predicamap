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

    // Arropar: en el heno queda recostado arropado (col 3); fuera reproduce transición (col 0) y se queda sentado arropado (col 1)
    let col = frameIdx % hojaUsada.cols;
    let respiracionY = 1;
    if (esArropar) {
      if (estaEnHeno) {
        col = 3;
        respiracionY = 1 + Math.sin(tiempo * 2.2) * 0.018;
      } else {
        col = tiempoAccion < 0.48 ? 0 : 1;
        respiracionY = col === 1 ? (1 + Math.sin(tiempo * 2.4) * 0.016) : 1;
      }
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
    const debeVoltear = (accionActual === 'caminar' || accionActual === 'correr' || accionActual === 'beber') && facing < 0;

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

    ctx.translate(Math.round(pos.x), Math.round(pos.y));
    ctx.scale(debeVoltear ? -1 : 1, respiracionY);
    if (accionActual === 'beber') {
      ctx.rotate(0.09);
    }
    ctx.drawImage(entradaUsada.img, sx, sy, sw, sh, drawX, drawY, drawW, drawH);

    if ((mascota.regalos || []).includes('corona_flores') && accionActual !== 'abrazo' && accionActual !== 'dormir' && !esArropar) {
      const hojaRegalos = cargarImagenCache(ESCENARIO_TAMAGOTCHI.propsRegalos.url);
      if (imgLista(hojaRegalos)) {
        const rw = hojaRegalos.img.naturalWidth / ESCENARIO_TAMAGOTCHI.propsRegalos.cols;
        const rh = hojaRegalos.img.naturalHeight;
        const colCorona = ESCENARIO_TAMAGOTCHI.regaloCol.corona_flores;
        const cw = Math.round(74 * escala);
        const ch = Math.round(42 * escala);
        ctx.drawImage(hojaRegalos.img, colCorona * rw, 0, rw, rh, -cw / 2, drawY + 2, cw, ch);
      }
    }
    ctx.restore();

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