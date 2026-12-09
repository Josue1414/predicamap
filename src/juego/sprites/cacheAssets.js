import {
  LISTA_ANIMALES, FONDOS_PISOS_PNG, SPRITES_NOE,
  SPRITES_LUPISLUPIS, SPRITES_FAMILIA
} from '../../utilidades/animalitos';

const cacheImagenes = new Map();

export function cargarImagenCache(url) {
  if (!url) return null;
  if (cacheImagenes.has(url)) return cacheImagenes.get(url);

  const entrada = { img: new Image(), lista: false, error: false };
  entrada.img.onload = () => { entrada.lista = true; };
  entrada.img.onerror = () => {
    entrada.error = true;
    console.warn('[Arca] No se pudo cargar el sprite:', url);
  };
  entrada.img.src = url;
  cacheImagenes.set(url, entrada);
  return entrada;
}

export function precargarAssetsPNG() {
  Object.values(FONDOS_PISOS_PNG).forEach((url) => { if (url) cargarImagenCache(url); });
  if (SPRITES_NOE?.acciones) {
    Object.values(SPRITES_NOE.acciones).forEach((url) => { if (url) cargarImagenCache(url); });
  }
  if (SPRITES_LUPISLUPIS?.acciones) {
    Object.values(SPRITES_LUPISLUPIS.acciones).forEach((url) => { if (url) cargarImagenCache(url); });
  }
  Object.values(SPRITES_FAMILIA || {}).forEach((famCfg) => {
    if (famCfg?.acciones) {
      Object.values(famCfg.acciones).forEach((url) => { if (url) cargarImagenCache(url); });
    }
  });
  LISTA_ANIMALES.forEach((esp) => {
    const cfg = esp.sprites;
    if (!cfg) return;
    ['M', 'F'].forEach((g) => {
      const val = cfg[g];
      if (typeof val === 'string') cargarImagenCache(val);
      else if (val && typeof val === 'object') {
        Object.values(val).forEach((u) => { if (u) cargarImagenCache(u); });
      }
    });
  });
}

export function obtenerFondoPNGPiso(numPiso) {
  const url = FONDOS_PISOS_PNG[numPiso];
  if (!url) return null;
  const entrada = cargarImagenCache(url);
  return entrada?.lista && !entrada.error ? entrada.img : null;
}