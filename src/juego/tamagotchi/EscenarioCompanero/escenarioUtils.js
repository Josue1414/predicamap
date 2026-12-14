// src/juego/tamagotchi/EscenarioCompanero/escenarioUtils.js
import { ESCENARIO_TAMAGOTCHI } from '../catalogoTamagotchi';

export const STAGE_W = ESCENARIO_TAMAGOTCHI.ancho;
export const STAGE_H = ESCENARIO_TAMAGOTCHI.alto;
export const BASE_DRAW_H = 214;
export const BASE_FILAS_6 = { idle: 0, feliz: 1, comer: 2, jugar: 3, triste: 4, dormir: 5 };
export const BASE_FILAS_4 = { idle: 0, comer: 1, dormir: 2, feliz: 3, jugar: 3 };

// 'arropar' se gestiona aparte en controlMovimiento según si duerme en el heno o está en el piso
export const ESTACION_POR_ACCION = {
  comer: 'comer',
  beber: 'beber',
  banar: 'banar',
  dormir: 'dormir',
  jugar: 'centro',
  musica: 'centro',
  truco: 'centro',
  tesoro: 'centro',
  abrazo: 'centro'
};

export const imgLista = (entrada) =>
  Boolean(entrada?.img?.complete && entrada.img.naturalWidth > 0 && !entrada.error);

export const clamp = (valor, minimo, maximo) =>
  Math.max(minimo, Math.min(maximo, valor));

export const dentroDe = (x, y, box) =>
  Boolean(box && x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h);

const cacheMargenInferior = new Map();

export function obtenerMargenInferiorSprite(img, cols, rows, fila, colEspecifica = null) {
  const llave = `${img.src}|${cols}x${rows}|${fila}|${colEspecifica ?? 'all'}`;
  if (cacheMargenInferior.has(llave)) return cacheMargenInferior.get(llave);

  let resultado = 0.08;
  try {
    const ancho = img.naturalWidth;
    const alto = img.naturalHeight;
    const sx = colEspecifica === null ? 0 : Math.floor((colEspecifica * ancho) / cols);
    const sxFin = colEspecifica === null ? ancho : Math.floor(((colEspecifica + 1) * ancho) / cols);
    const sy = Math.floor((fila * alto) / rows);
    const syFin = Math.floor(((fila + 1) * alto) / rows);
    const sw = Math.max(1, sxFin - sx);
    const sh = Math.max(1, syFin - sy);

    const wTmp = Math.min(240, sw);
    const hTmp = Math.max(24, Math.round(wTmp * (sh / sw)));
    const off = document.createElement('canvas');
    off.width = wTmp;
    off.height = hTmp;
    const octx = off.getContext('2d', { willReadFrequently: true });
    octx.drawImage(img, sx, sy, sw, sh, 0, 0, wTmp, hTmp);

    const data = octx.getImageData(0, 0, wTmp, hTmp).data;
    let ultimaFila = hTmp - 1;
    for (let y = hTmp - 1; y >= 0; y--) {
      let encontrado = false;
      const baseRow = y * wTmp * 4;
      for (let x = 0; x < wTmp; x++) {
        if (data[baseRow + x * 4 + 3] > 32) {
          encontrado = true;
          break;
        }
      }
      if (encontrado) {
        ultimaFila = y;
        break;
      }
    }
    resultado = clamp((hTmp - 1 - ultimaFila) / hTmp, 0, 0.45);
  } catch {
    resultado = 0.08;
  }

  cacheMargenInferior.set(llave, resultado);
  return resultado;
}

export function crearFondoConVentanaCalada(img, roi) {
  const off = document.createElement('canvas');
  off.width = STAGE_W;
  off.height = STAGE_H;
  const ctx = off.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, STAGE_W, STAGE_H);

  const x0 = Math.max(0, Math.floor(roi.x));
  const y0 = Math.max(0, Math.floor(roi.y));
  const w = Math.min(STAGE_W - x0, Math.ceil(roi.w));
  const h = Math.min(STAGE_H - y0, Math.ceil(roi.h));
  const imgData = ctx.getImageData(x0, y0, w, h);
  const d = imgData.data;

  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] <= 20) continue;
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    if (b > 170 && g > 168 && b >= r - 6) {
      const fuerzaAzul = clamp((b - r + 8) / 16, 0, 1);
      const brillo = clamp((b - 170) / 24, 0, 1);
      d[i + 3] = Math.round(255 * (1 - fuerzaAzul * brillo));
    }
  }
  ctx.putImageData(imgData, x0, y0);
  return off;
}