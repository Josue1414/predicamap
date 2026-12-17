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
    let bytesDescargados = 0;
    let bytesTotales = 0;
    const pendientes = [];
    for (const url of urls) {
      const match = await cache.match(url);
      if (match) {
        descargados++;
        const blob = await match.blob();
        bytesDescargados += blob.size;
        bytesTotales += blob.size;
      } else {
        pendientes.push(url);
      }
    }
    const tamanosPendientes = await consultarTamanosUrls(pendientes);
    bytesTotales += tamanosPendientes.bytesTotales;
    const porcentaje = urls.length ? Math.round((descargados / urls.length) * 100) : 100;
    return {
      soportado: true,
      requiereHttps: false,
      total: urls.length,
      descargados,
      porcentaje,
      completo: urls.length > 0 && descargados === urls.length,
      bytesDescargados,
      bytesTotales,
      bytesFaltantes: Math.max(0, bytesTotales - bytesDescargados)
    };
  } catch {
    return { soportado: false, requiereHttps: false, total: urls.length, descargados: 0, porcentaje: 0, completo: false };
  }
}

async function consultarTamanosUrls(urls) {
  let cursor = 0;
  let bytesTotales = 0;
  const tamanos = new Map();

  const consultar = async () => {
    while (cursor < urls.length) {
      const url = urls[cursor++];
      try {
        const resp = await fetch(url, { method: 'HEAD', cache: 'reload' });
        const longitud = Number(resp.headers.get('content-length'));
        const bytes = resp.ok && Number.isFinite(longitud) && longitud >= 0 ? longitud : 0;
        tamanos.set(url, bytes);
        bytesTotales += bytes;
      } catch {
        tamanos.set(url, 0);
      }
    }
  };

  await Promise.all(Array.from({ length: Math.min(6, urls.length) }, consultar));
  return { bytesTotales, tamanos };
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
  let bytesDescargados = 0;
  const pendientes = [];

  for (const url of urls) {
    const match = await cache.match(url);
    if (match) {
      completados++;
      const blob = await match.blob();
      bytesDescargados += blob.size;
    } else {
      pendientes.push(url);
    }
  }

  const { bytesTotales: bytesPendientes } = await consultarTamanosUrls(pendientes);
  const bytesTotales = bytesDescargados + bytesPendientes;

  alProgreso?.({
    completados,
    total,
    porcentaje: total ? Math.round((completados / total) * 100) : 100,
    bytesDescargados,
    bytesTotales,
    bytesFaltantes: Math.max(0, bytesTotales - bytesDescargados)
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
          let buffer;
          if (resp.body) {
            const lector = resp.body.getReader();
            const chunks = [];
            let recibido = 0;
            while (true) {
              const { done, value } = await lector.read();
              if (done) break;
              chunks.push(value);
              recibido += value.byteLength;
              bytesDescargados += value.byteLength;
              alProgreso?.({
                completados,
                total,
                porcentaje: total ? Math.round((completados / total) * 100) : 100,
                bytesDescargados,
                bytesTotales,
                bytesFaltantes: Math.max(0, bytesTotales - bytesDescargados)
              });
            }
            buffer = new Uint8Array(recibido);
            let desplazamiento = 0;
            for (const chunk of chunks) {
              buffer.set(chunk, desplazamiento);
              desplazamiento += chunk.byteLength;
            }
          } else {
            buffer = new Uint8Array(await resp.arrayBuffer());
            bytesDescargados += buffer.byteLength;
          }
          await cache.put(url, new Response(buffer, { headers: resp.headers }));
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
        porcentaje: total ? Math.round((completados / total) * 100) : 100,
        bytesDescargados,
        bytesTotales,
        bytesFaltantes: Math.max(0, bytesTotales - bytesDescargados)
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