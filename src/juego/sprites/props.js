// src/juego/sprites/props.js
import { crearOffscreen, px, sombraOval } from './canvas';
import { cargarImagenCache } from './cacheAssets';

export function obtenerSheetNormalizado(mueble) {
  if (!mueble?.autoAlinear || !mueble.entrada?.lista || mueble.entrada.error) return null;
  if (mueble._normalizado !== undefined) return mueble._normalizado;

  const img = mueble.entrada.img;
  const cols = mueble.cols || 1;
  const rows = mueble.rows || 1;
  const srcW = Math.floor(img.width / cols);
  const srcH = Math.floor(img.height / rows);

  try {
    const { canvas: tmp, ctx: gTmp } = crearOffscreen(img.width, img.height);
    gTmp.drawImage(img, 0, 0);

    const cajas = [];
    let maxW = 1;
    let maxH = 1;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const data = gTmp.getImageData(c * srcW, r * srcH, srcW, srcH).data;
        let minX = srcW;
        let minY = srcH;
        let maxX = -1;
        let maxY = -1;

        for (let y = 0; y < srcH; y++) {
          for (let x = 0; x < srcW; x++) {
            if (data[(y * srcW + x) * 4 + 3] > 20) {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }

        const caja = maxX >= minX
          ? { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 }
          : { x: 0, y: 0, w: srcW, h: srcH };

        cajas.push({ c, r, caja });
        if (caja.w > maxW) maxW = caja.w;
        if (caja.h > maxH) maxH = caja.h;
      }
    }

    const { canvas: out, ctx: gOut } = crearOffscreen(maxW * cols, maxH * rows);
    cajas.forEach(({ c, r, caja }) => {
      const dx = c * maxW + Math.round((maxW - caja.w) / 2);
      const dy = r * maxH + (maxH - caja.h); // Misma línea base en los 8 cuadros
      gOut.drawImage(
        img,
        c * srcW + caja.x, r * srcH + caja.y, caja.w, caja.h,
        dx, dy, caja.w, caja.h
      );
    });

    mueble._normalizado = { canvas: out, cols, rows, cellW: maxW, cellH: maxH };
  } catch {
    mueble._normalizado = null;
  }

  return mueble._normalizado;
}

export function generarPropsSprites() {
  const S = {};
  {
    const { canvas: c, ctx: g } = crearOffscreen(28, 24);
    sombraOval(g, 14, 21, 13, 3);
    px(g, 2, 4, 24, 17, '#261408');
    px(g, 3, 5, 22, 7, '#f8d86b');
    px(g, 3, 12, 22, 8, '#d49a35');
    px(g, 3, 17, 22, 3, '#b0721d');
    for (let i = 4; i < 24; i += 3) px(g, i, 6, 2, 1, '#fff4b8');
    px(g, 8, 5, 2, 15, '#6b3e1b');
    px(g, 18, 5, 2, 15, '#6b3e1b');
    S.hay_bale = { canvas: c, w: 28, h: 24, colH: 10 };
  }
  {
    const { canvas: c, ctx: g } = crearOffscreen(36, 32);
    sombraOval(g, 18, 28, 16, 4);
    g.drawImage(S.hay_bale.canvas, 4, 8);
    g.drawImage(S.hay_bale.canvas, 8, 0);
    S.hay_station = { canvas: c, w: 36, h: 32, colH: 14 };
  }
  {
    const { canvas: c, ctx: g } = crearOffscreen(20, 26);
    sombraOval(g, 10, 23, 8, 3);
    px(g, 6, 2, 8, 4, '#29120a'); px(g, 2, 9, 16, 10, '#29120a'); px(g, 4, 19, 12, 4, '#29120a');
    px(g, 7, 3, 6, 2, '#cf7046'); px(g, 3, 10, 14, 8, '#c96b42'); px(g, 5, 18, 10, 4, '#9c4524');
    px(g, 4, 10, 3, 7, '#e6936a'); px(g, 3, 13, 14, 2, '#f2c97d');
    S.jar_large = { canvas: c, w: 20, h: 26, colH: 10 };
  }
  {
    const { canvas: c, ctx: g } = crearOffscreen(16, 20);
    sombraOval(g, 8, 17, 6, 2.5);
    px(g, 5, 3, 6, 3, '#29120a'); px(g, 3, 6, 10, 9, '#29120a');
    px(g, 6, 4, 4, 2, '#cf744a'); px(g, 4, 7, 8, 7, '#b85a35'); px(g, 5, 7, 2, 5, '#e6936a');
    S.jar_small = { canvas: c, w: 16, h: 20, colH: 8 };
  }
  {
    const { canvas: c, ctx: g } = crearOffscreen(22, 28);
    sombraOval(g, 11, 25, 10, 3);
    px(g, 3, 2, 16, 23, '#21120a'); px(g, 4, 3, 14, 4, '#a66d42');
    px(g, 3, 7, 16, 16, '#7d4a26'); px(g, 4, 7, 4, 16, '#995e33');
    // Aros de cuerda trenzada y madera (sin metal)
    px(g, 2, 9, 18, 3, '#4a2b14'); px(g, 3, 10, 16, 1, '#c99b5b');
    px(g, 2, 18, 18, 3, '#4a2b14'); px(g, 3, 19, 16, 1, '#c99b5b');
    S.barrel = { canvas: c, w: 22, h: 28, colH: 12 };
  }
  {
    const { canvas: c, ctx: g } = crearOffscreen(28, 30);
    sombraOval(g, 14, 27, 13, 3);
    px(g, 2, 11, 24, 16, '#24140a'); px(g, 3, 12, 22, 14, '#9c6638'); px(g, 5, 14, 18, 10, '#7d4d25');
    px(g, 7, 2, 14, 11, '#24140a'); px(g, 8, 3, 12, 4, '#c78c54'); px(g, 8, 7, 12, 5, '#9c6638');
    S.crates = { canvas: c, w: 28, h: 30, colH: 12 };
  }
  {
    const { canvas: c, ctx: g } = crearOffscreen(22, 24);
    sombraOval(g, 11, 21, 9, 3);
    px(g, 3, 6, 16, 15, '#291b10'); px(g, 4, 7, 14, 13, '#cbb082'); px(g, 6, 5, 10, 3, '#eab308');
    S.sack = { canvas: c, w: 22, h: 24, colH: 10 };
  }
  {
    const { canvas: c, ctx: g } = crearOffscreen(18, 20);
    sombraOval(g, 9, 17, 7, 2.5);
    px(g, 3, 6, 12, 11, '#21120a'); px(g, 4, 7, 10, 9, '#8c562c');
    px(g, 5, 6, 8, 2, '#38bdf8');
    // Asa de cuerda trenzada y amarre de fibra (sin metal)
    px(g, 5, 2, 8, 2, '#4a2b14'); px(g, 6, 2, 6, 1, '#d4a76a');
    px(g, 4, 12, 10, 1, '#523018');
    S.bucket = { canvas: c, w: 18, h: 20, colH: 8 };
  }
  {
    const { canvas: c, ctx: g } = crearOffscreen(24, 20);
    sombraOval(g, 12, 17, 11, 3);
    px(g, 2, 8, 20, 9, '#24140a'); px(g, 3, 9, 18, 7, '#9c6638');
    px(g, 4, 5, 5, 4, '#ef4444'); px(g, 10, 4, 5, 5, '#22c55e'); px(g, 16, 6, 4, 3, '#f97316');
    S.food_bundle = { canvas: c, w: 24, h: 20, colH: 9 };
  }
  S.trough_frames = [0, 1].map((f) => {
    const { canvas: c, ctx: g } = crearOffscreen(34, 20);
    sombraOval(g, 17, 17, 16, 3);
    px(g, 1, 3, 32, 14, '#21120a'); px(g, 2, 4, 30, 12, '#82502a');
    px(g, 4, 5, 26, 7, '#0284c7'); px(g, 4, 5, 26, 3, '#38bdf8');
    px(g, 6 + f * 4, 6, 6, 1, '#e0f2fe');
    return c;
  });
  S.water_station_frames = [0, 1].map((f) => {
    const { canvas: c, ctx: g } = crearOffscreen(42, 28);
    g.drawImage(S.trough_frames[f], 0, 6);
    g.drawImage(S.bucket.canvas, 24, 0);
    return c;
  });
  S.feeders = {};
  ['heno', 'hojas', 'frutas', 'semillas'].forEach((tipo) => {
    const { canvas: c, ctx: g } = crearOffscreen(36, 20);
    sombraOval(g, 18, 17, 16, 3);
    px(g, 2, 6, 32, 11, '#24140a'); px(g, 3, 7, 30, 9, '#8c562c'); px(g, 5, 8, 26, 6, '#5c3518');
    if (tipo === 'heno') { px(g, 6, 5, 24, 6, '#eab308'); px(g, 8, 4, 18, 3, '#fef08a'); }
    else if (tipo === 'hojas') { px(g, 6, 5, 24, 6, '#16a34a'); px(g, 9, 4, 16, 4, '#4ade80'); }
    else if (tipo === 'frutas') { px(g, 7, 5, 6, 5, '#ef4444'); px(g, 15, 4, 6, 6, '#f97316'); px(g, 23, 5, 6, 5, '#22c55e'); }
    else { px(g, 7, 6, 22, 5, '#d97706'); px(g, 9, 5, 16, 3, '#fde047'); }
    S.feeders[tipo] = c;
  });
  S.muebles = {
    anforaGrande: { entrada: cargarImagenCache('/sprites/muebles/anfora.png'), w: 30, h: 30 },
    anforaPequena: { entrada: cargarImagenCache('/sprites/muebles/anfora.png'), w: 24, h: 24 },
    bebedero: {
      entrada: cargarImagenCache('/sprites/muebles/bebedero.png'),
      w: 58,
      h: 26,
      cols: 4,
      rows: 2,
      autoAlinear: true
    },
    cama_noe: { entrada: cargarImagenCache('/sprites/muebles/cama_noe.png'), w: 96, h: 72 },
    cama_sem: { entrada: cargarImagenCache('/sprites/muebles/cama_sem.png'), w: 96, h: 72 },
    cama_cam: { entrada: cargarImagenCache('/sprites/muebles/cama_cam.png'), w: 96, h: 72 },
    cama_jafet: { entrada: cargarImagenCache('/sprites/muebles/cama_jafet.png'), w: 96, h: 72 },
    mesaComedor: { entrada: cargarImagenCache('/sprites/muebles/mesa_comedor.png'), w: 220, h: 124 },
    mesaNoche: { entrada: cargarImagenCache('/sprites/muebles/mesa_noche.png'), w: 30, h: 30 }
  };
  {
    const { canvas: c, ctx: g } = crearOffscreen(32, 32);
    sombraOval(g, 16, 28, 9, 3);
    px(g, 14, 16, 4, 12, '#24140a'); px(g, 15, 16, 2, 11, '#784824');
    px(g, 3, 2, 26, 16, '#24140a'); px(g, 4, 3, 24, 14, '#a66d3f');
    px(g, 11, 8, 10, 6, '#24140a'); px(g, 12, 9, 8, 4, '#f59e0b');
    S.sign_locked = { canvas: c, w: 32, h: 32 };
  }
  return S;
}