// src/utilidades/croquisStorage.js
const CLOUDINARY_CLOUD_NAME = 'cgljqsvy';
const CLOUDINARY_UPLOAD_PRESET = 'predicamap_croquis';

const DB_NAME = 'predicamap_croquis_db';
const DB_VERSION = 1;
const STORE_NAME = 'croquis';

const abrirDB = () =>
  new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) {
      reject(new Error('IndexedDB no disponible en este navegador.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'territorioId' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

export const obtenerCroquisLocal = async (territorioId, urlEsperada) => {
  if (!territorioId || !urlEsperada) return null;
  try {
    const db = await abrirDB();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(territorioId);
      req.onsuccess = () => {
        const reg = req.result;
        if (reg && reg.url === urlEsperada && reg.blob) {
          resolve(reg);
        } else {
          resolve(null);
        }
      };
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
};

export const guardarCroquisLocal = async (territorioId, url, blob) => {
  const db = await abrirDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put({
      territorioId,
      url,
      blob,
      actualizadoEn: Date.now()
    });
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  });
};

export const eliminarCroquisLocal = async (territorioId) => {
  if (!territorioId) return;
  try {
    const db = await abrirDB();
    await new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(territorioId);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    });
  } catch {
    // Ignorar errores de limpieza local
  }
};

export const extraerIdGoogleDrive = (url = '') => {
  if (!url) return null;
  const patrones = [
    /\/file\/d\/([a-zA-Z0-9_-]+)/,
    /googleusercontent\.com\/d\/([a-zA-Z0-9_-]+)/,
    /[?&]id=([a-zA-Z0-9_-]+)/
  ];
  for (const regex of patrones) {
    const match = url.match(regex);
    if (match?.[1]) return match[1];
  }
  return null;
};

export const esUrlGoogleDrive = (url = '') => {
  return (
    url.includes('drive.google.com') ||
    url.includes('lh3.googleusercontent.com/d/')
  );
};

export const normalizarUrlCroquis = (urlOriginal = '') => {
  const limpia = urlOriginal.trim();
  if (!limpia) return '';
  const driveId = extraerIdGoogleDrive(limpia);
  if (driveId) {
    return `https://lh3.googleusercontent.com/d/${driveId}`;
  }
  return limpia;
};

export const obtenerUrlRespaldoDrive = (url = '') => {
  const id = extraerIdGoogleDrive(url);
  return id ? `https://drive.google.com/thumbnail?id=${id}&sz=w2000` : null;
};

export const descargarYGuardarCroquis = async (territorioId, url) => {
  const urlFinal = normalizarUrlCroquis(url);
  let respuesta;
  try {
    respuesta = await fetch(urlFinal, { mode: 'cors', cache: 'no-store' });
  } catch {
    if (esUrlGoogleDrive(urlFinal)) {
      const err = new Error('Google Drive bloquea descarga offline directa en navegador.');
      err.codigo = 'CORS_DRIVE';
      throw err;
    }
    throw new Error('No se pudo descargar la imagen. Verifica tu conexión.');
  }

  if (!respuesta.ok) {
    throw new Error(`Error al descargar imagen (HTTP ${respuesta.status}).`);
  }

  const blob = await respuesta.blob();
  if (!blob.type.startsWith('image/')) {
    throw new Error('El enlace no corresponde a una imagen válida.');
  }

  await guardarCroquisLocal(territorioId, urlFinal, blob);
  return blob;
};

export const comprimirImagenWebP = (archivo, maxLado = 1800, calidad = 0.82) =>
  new Promise((resolve, reject) => {
    const urlTemp = URL.createObjectURL(archivo);
    const img = new Image();

    img.onload = () => {
      URL.revokeObjectURL(urlTemp);
      let { width, height } = img;
      if (width > maxLado || height > maxLado) {
        if (width >= height) {
          height = Math.round((height * maxLado) / width);
          width = maxLado;
        } else {
          width = Math.round((width * maxLado) / height);
          height = maxLado;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);

      canvas.toBlob(
        (blobWebp) => {
          if (blobWebp) {
            resolve(blobWebp);
            return;
          }
          canvas.toBlob(
            (blobJpg) => {
              if (blobJpg) resolve(blobJpg);
              else reject(new Error('No se pudo comprimir la imagen.'));
            },
            'image/jpeg',
            calidad
          );
        },
        'image/webp',
        calidad
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(urlTemp);
      reject(new Error('El archivo seleccionado no es una imagen válida.'));
    };

    img.src = urlTemp;
  });

export const subirCroquisACloudinary = async (archivo) => {
  const blobComprimido = await comprimirImagenWebP(archivo);
  const ext = blobComprimido.type === 'image/webp' ? 'webp' : 'jpg';

  const formData = new FormData();
  formData.append('file', blobComprimido, `croquis_${Date.now()}.${ext}`);
  formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`,
    { method: 'POST', body: formData }
  );

  const data = await res.json();
  if (!res.ok || !data.secure_url) {
    throw new Error(data?.error?.message || 'Error al subir la imagen a Cloudinary.');
  }

  return { secureUrl: data.secure_url, blobComprimido };
};