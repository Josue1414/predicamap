// src/juego/sprites/lupislupis.js
import { SPRITES_LUPISLUPIS } from '../../utilidades/animalitos';
import { cargarImagenCache } from './cacheAssets';
import { px, sombraOval } from './canvas';

function dibujarLupislupisProcedural(ctx, lupis, tiempo) {
  const mov = lupis.ruta.length > 0;
  const salto = mov
    ? Math.abs(Math.sin(tiempo * 11)) * -6
    : (lupis.estado === 'acariciando' ? Math.abs(Math.sin(tiempo * 14)) * -5 : 0);
  const ondaBufanda = Math.sin(tiempo * (mov ? 14 : 4)) > 0 ? 1 : 0;
  const cx = Math.round(lupis.x + 12);
  const cy = Math.round(lupis.y + 18);

  sombraOval(ctx, cx, cy + 10, mov ? 8 : 9, 3);

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(cx, Math.round(cy + salto));
  if (lupis.facingLeft) ctx.scale(-1, 1);

  const out = '#1f1621';
  px(ctx, -10, 1, 5, 5, out);
  px(ctx, -9, 2, 3, 3, '#ffffff');
  px(ctx, -6, 6, 4, 4, out);
  px(ctx, -5, 7, 2, 2, '#f1f5f9');
  px(ctx, 2, 6, 4, 4, out);
  px(ctx, 3, 7, 2, 2, '#f1f5f9');
  px(ctx, -8, -3, 15, 11, out);
  px(ctx, -7, -2, 13, 9, '#fffaf0');
  px(ctx, -5, 0, 9, 5, '#ffffff');
  px(ctx, -4, -19, 4, 9, out);
  px(ctx, -3, -18, 2, 7, '#fffaf0');
  px(ctx, -3, -16, 1, 4, '#fda4af');
  px(ctx, 2, -19, 4, 9, out);
  px(ctx, 3, -18, 2, 7, '#fffaf0');
  px(ctx, 3, -16, 1, 4, '#fda4af');
  px(ctx, -6, -11, 13, 10, out);
  px(ctx, -5, -10, 11, 8, '#fffaf0');
  px(ctx, -3, -9, 8, 3, '#ffffff');
  if (lupis.estado === 'acariciando') {
    px(ctx, 1, -6, 3, 1, out);
    px(ctx, 4, -4, 2, 1, '#fb7185');
  } else {
    px(ctx, 2, -7, 2, 2, out);
    px(ctx, 2, -7, 1, 1, '#ffffff');
  }
  px(ctx, 5, -5, 2, 2, '#f472b6');

  px(ctx, -6, -3, 13, 4, '#7f1d1d');
  px(ctx, -5, -2, 11, 2, '#ef4444');
  px(ctx, -3, -2, 2, 2, '#fca5a5');
  px(ctx, 2, -2, 2, 2, '#fca5a5');
  px(ctx, -11, -1 + ondaBufanda, 6, 4, '#7f1d1d');
  px(ctx, -10, 0 + ondaBufanda, 5, 2, '#dc2626');
  px(ctx, -11, 0 + ondaBufanda, 2, 2, '#ef4444');

  ctx.restore();

  ctx.fillStyle = '#fecdd3';
  ctx.font = 'bold 9px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('Lupislupis', cx, Math.round(cy + salto) - 23);

  if (lupis.estado === 'acariciando') {
    ctx.fillStyle = '#fb7185';
    ctx.font = 'bold 11px monospace';
    ctx.fillText('♥', cx, Math.round(cy + salto) - 33);
  } else if (lupis.estado === 'durmiendo') {
    ctx.fillStyle = '#bae6fd';
    ctx.font = 'bold 10px monospace';
    ctx.fillText('zZ', cx + 10, Math.round(cy) - 18);
  }
}

export function dibujarLupislupis(ctx, lupis, tiempo) {
  const acciones = SPRITES_LUPISLUPIS?.acciones;
  if (acciones) {
    const cols = SPRITES_LUPISLUPIS.cols || 4;
    const rows = SPRITES_LUPISLUPIS.rows || 2;
    const total = cols * rows;

    let clave = lupis.estado || 'orejas';
    if (lupis.ruta.length > 0) {
      clave = lupis.moviendoArriba ? 'caminarEspalda' : 'caminar';
    }

    const entrada = cargarImagenCache(acciones[clave]) || cargarImagenCache(acciones.caminar);
    if (entrada?.lista && !entrada.error) {
      const fw = entrada.img.width / cols;
      const fh = entrada.img.height / rows;
      const drawW = Math.round(32 * (SPRITES_LUPISLUPIS.escala || 1.45));
      const drawH = Math.round((fh / fw) * drawW);
      const usarSuavizado = SPRITES_LUPISLUPIS.suavizado !== undefined ? SPRITES_LUPISLUPIS.suavizado : fw > 96;
      const frameIdx = (lupis.frame || 0) % total;
      const dx = Math.round(lupis.x + 12);
      const dy = Math.round(lupis.y + 30 + (SPRITES_LUPISLUPIS.offsetY || 6));

      // No espejear al dormir para conservar legibles las letras "zZ"
      const flip = clave !== 'durmiendo' && lupis.facingLeft;

      ctx.save();
      ctx.imageSmoothingEnabled = usarSuavizado;
      if (usarSuavizado) ctx.imageSmoothingQuality = 'high';
      ctx.translate(dx, dy);
      if (flip) ctx.scale(-1, 1);
      ctx.drawImage(
        entrada.img,
        (frameIdx % cols) * fw,
        Math.floor(frameIdx / cols) * fh,
        fw,
        fh,
        -drawW / 2,
        -drawH,
        drawW,
        drawH
      );
      ctx.restore();

      ctx.fillStyle = '#fecdd3';
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Lupislupis', dx, dy - drawH - 2);
      return;
    }
  }

  dibujarLupislupisProcedural(ctx, lupis, tiempo);
}