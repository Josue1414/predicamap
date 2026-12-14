// src/juego/paqueteOfflineArca.js
import {
  LISTA_ANIMALES, FONDOS_PISOS_PNG, SPRITES_NOE,
  SPRITES_LUPISLUPIS, SPRITES_FAMILIA
} from '../utilidades/animalitos';
import { CATALOGO_SPRITES_TAMAGOTCHI } from './tamagotchi/catalogoTamagotchi';

export const CACHE_SPRITES_ARCA = 'arca-sprites-v1';

const MUEBLES_URLS = [
  '/sprites/muebles/anfora.png',
  '/sprites/muebles/bebedero.png',
  '/sprites/muebles/cama_noe.png',
  '/sprites/muebles/cama_sem.png',
  '/sprites/muebles/cama_cam.png',
  '/sprites/muebles/cama_jafet.png',
  '/sprites/muebles/mesa_comedor.png',
  '/sprites/muebles/mesa_noche.png'
];

export function cacheOfflineDisponible() {
  return typeof window !== 'undefined'
    && Boolean(window.isSecureContext)
    && typeof caches !== 'undefined';
}

export function obtenerUrlsPaqueteArca() {
  const urls = new Set(MUEBLES_URLS);
  const agregar = (u) => { if (typeof u === 'string' && u.startsWith('/')) urls.add(u); };

  Object.values(FONDOS_PISOS_PNG || {}).forEach(agregar);
  Object.values(SPRITES_NOE?.acciones || {}).forEach(agregar);
  Object.values(SPRITES_LUPISLUPIS?.acciones || {}).forEach(agregar);
  Object.values(SPRITES_FAMILIA || {}).forEach((fam) => {
    Object.values(fam?.acciones || {}).forEach(agregar);
  });
  Object.values(CATALOGO_SPRITES_TAMAGOTCHI || {}).forEach((cfg) => {
    Object.values(cfg.hojas || {}).forEach((h) => agregar(h.url));
  });

  LISTA_ANIMALES.forEach((esp) => {
    const cfg = esp.sprites;
    if (!cfg) return;
    ['M', 'F'].forEach((g) => {
      const val = cfg[g];
      if (typeof val === 'string') agregar(val);
      else if (val && typeof val === 'object') Object.values(val).forEach(agregar);
    });
  });

  return [...urls];
}

export async function verificarEstadoPaqueteArca() {
  const urls = obtenerUrlsPaqueteArca();
  if (!cacheOfflineDisponible()) {
    return {
      soportado: false,
      requiereHttps: typeof window !== 'undefined' && !window.isSecureContext,
      total: urls.length,
      descargados: 0,
      porcentaje: 0,
      completo: false
    };
  }
  try {
    const cache = await caches.open(CACHE_SPRITES_ARCA);
    let descargados = 0;
    for (const url of urls) {
      const match = await cache.match(url);
      if (match) descargados++;
    }
    const porcentaje = urls.length ? Math.round((descargados / urls.length) * 100) : 100;
    return {
      soportado: true,
      requiereHttps: false,
      total: urls.length,
      descargados,
      porcentaje,
      completo: urls.length > 0 && descargados === urls.length
    };
  } catch {
    return { soportado: false, requiereHttps: false, total: urls.length, descargados: 0, porcentaje: 0, completo: false };
  }
}

export async function descargarPaqueteArca(alProgreso, signal) {
  const urls = obtenerUrlsPaqueteArca();
  const total = urls.length;
  if (!cacheOfflineDisponible()) {
    return {
      ok: false,
      requiereHttps: typeof window !== 'undefined' && !window.isSecureContext,
      descargados: 0,
      total,
      errores: total
    };
  }

  const cache = await caches.open(CACHE_SPRITES_ARCA);
  let completados = 0;
  let errores = 0;
  const pendientes = [];

  for (const url of urls) {
    if (await cache.match(url)) completados++;
    else pendientes.push(url);
  }

  alProgreso?.({
    completados,
    total,
    porcentaje: total ? Math.round((completados / total) * 100) : 100
  });

  const CONCURRENCIA = 4;
  let cursor = 0;

  const trabajador = async () => {
    while (cursor < pendientes.length) {
      if (signal?.aborted) return;
      const url = pendientes[cursor++];
      try {
        const resp = await fetch(url, { signal, cache: 'reload' });
        const tipo = resp.headers.get('content-type') || '';
        if (resp.ok && tipo.startsWith('image/')) {
          await cache.put(url, resp.clone());
          completados++;
        } else {
          errores++;
        }
      } catch (err) {
        if (err.name === 'AbortError') return;
        errores++;
      }
      alProgreso?.({
        completados,
        total,
        porcentaje: total ? Math.round((completados / total) * 100) : 100
      });
    }
  };

  await Promise.all(Array.from({ length: CONCURRENCIA }, trabajador));
  return { ok: !signal?.aborted && errores === 0, requiereHttps: false, descargados: completados, total, errores };
}

export async function limpiarPaqueteArca() {
  if (cacheOfflineDisponible()) {
    await caches.delete(CACHE_SPRITES_ARCA);
  }
}