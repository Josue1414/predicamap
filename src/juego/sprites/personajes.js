import { SPRITES_NOE, SPRITES_FAMILIA } from '../../utilidades/animalitos';
import { cargarImagenCache } from './cacheAssets';
import { crearOffscreen, px, sombraOval } from './canvas';

export { dibujarLupislupis } from './lupislupis';

export function generarSpriteNoe() {
  const fw = 24;
  const fh = 32;
  const { canvas: c, ctx: g } = crearOffscreen(fw * 4, fh * 4);
  for (let dir = 0; dir < 4; dir++) {
    for (let f = 0; f < 4; f++) {
      const ox = f * fw;
      const oy = dir * fh;
      const bob = (f === 1 || f === 3) ? -1 : 0;
      const stepL = f === 1 ? -2 : (f === 3 ? 1 : 0);
      const stepR = f === 3 ? -2 : (f === 1 ? 1 : 0);
      sombraOval(g, ox + 12, oy + 29, 7, 2.5);
      px(g, ox + 7, oy + 26 + Math.max(0, stepL), 4, 3, '#26140a');
      px(g, ox + 13, oy + 26 + Math.max(0, stepR), 4, 3, '#26140a');
      px(g, ox + 5, oy + 14 + bob, 14, 13, '#21120a');
      px(g, ox + 6, oy + 15 + bob, 12, 11, '#9c5a32');
      px(g, ox + 6, oy + 20 + bob, 12, 2, '#e2be78');
      px(g, ox + 5, oy + 14 + bob, 14, 5, '#1e3a5f');
      px(g, ox + 6, oy + 3 + bob, 12, 12, '#21120a');
      px(g, ox + 7, oy + 4 + bob, 10, 10, '#f2c29b');
      px(g, ox + 5, oy + 3 + bob, 14, 4, '#e2e8f0');
      if (dir === 0) {
        px(g, ox + 8, oy + 8 + bob, 2, 3, '#1a1412');
        px(g, ox + 14, oy + 8 + bob, 2, 3, '#1a1412');
        px(g, ox + 7, oy + 11 + bob, 10, 5, '#f8fafc');
        px(g, ox + 19, oy + 10 + bob, 3, 18, '#21120a');
        px(g, ox + 20, oy + 10 + bob, 1, 17, '#8c562c');
      } else if (dir === 1) {
        px(g, ox + 6, oy + 4 + bob, 12, 9, '#cbd5e1');
      } else if (dir === 2) {
        px(g, ox + 8, oy + 8 + bob, 2, 3, '#1a1412');
        px(g, ox + 6, oy + 11 + bob, 7, 5, '#f1f5f9');
      } else {
        px(g, ox + 14, oy + 8 + bob, 2, 3, '#1a1412');
        px(g, ox + 11, oy + 11 + bob, 7, 5, '#f1f5f9');
      }
    }
  }
  return c;
}

function obtenerConfigPersonaje(id) {
  if (!id || id === 'noe') return SPRITES_NOE;
  return SPRITES_FAMILIA?.[id] || SPRITES_NOE;
}

export function dibujarSpriteNoe(ctx, noah, estado, spriteProceduralNoe) {
  const cfg = obtenerConfigPersonaje(noah.id);
  const acciones = cfg?.acciones;
  if (acciones) {
    const cols = cfg.cols || 4;
    const rows = cfg.rows || 2;
    const total = cols * rows;

    let accionClave = null;
    let frameIdx = 0;
    let permitirFlip = true;
    let llevaSpriteCarga = false;

    if (noah.accion && acciones[noah.accion]) {
      accionClave = noah.accion;
      frameIdx = noah.accionFrame % total;
      permitirFlip = !['dormir', 'saludar', 'comiendo'].includes(noah.accion);
    } else if (noah.carrying === 'hay' && acciones.heno) {
      accionClave = 'heno';
      frameIdx = noah.moving ? (noah.frame % total) : 0;
      llevaSpriteCarga = true;
    } else if (noah.carrying === 'water' && acciones.balde) {
      accionClave = 'balde';
      frameIdx = noah.moving ? (noah.frame % total) : 0;
      llevaSpriteCarga = true;
    } else if (noah.dir === 1 && acciones.espalda) {
      accionClave = 'espalda';
      frameIdx = noah.moving ? (noah.frame % total) : 0;
      permitirFlip = false;
    } else if (noah.moving && acciones.caminar) {
      accionClave = 'caminar';
      frameIdx = noah.frame % total;
    } else if (acciones.saludar) {
      accionClave = 'saludar';
      frameIdx = 0;
      permitirFlip = false;
    } else if (acciones.caminar) {
      accionClave = 'caminar';
      frameIdx = 0;
    }

    const entrada = cargarImagenCache(accionClave ? acciones[accionClave] : null);
    if (entrada?.lista && !entrada.error) {
      const fw = entrada.img.width / cols;
      const fh = entrada.img.height / rows;
      const drawW = Math.round(32 * (cfg.escala || 1.9));
      const drawH = Math.round((fh / fw) * drawW);
      const usarSuavizado = cfg.suavizado !== undefined ? cfg.suavizado : fw > 96;
      const dx = Math.round(noah.x + noah.w / 2);
      const dy = Math.round(noah.y + noah.h + (cfg.offsetY || 6));

      ctx.save();
      ctx.imageSmoothingEnabled = usarSuavizado;
      if (usarSuavizado) ctx.imageSmoothingQuality = 'high';
      ctx.translate(dx, dy);
      if (permitirFlip && noah.facingLeft) ctx.scale(-1, 1);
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
      return { usoPNG: true, tieneAccion: Boolean(noah.accion), llevaSpriteCarga };
    }
  }

  ctx.drawImage(
    spriteProceduralNoe,
    (noah.frame % 4) * 24,
    noah.dir * 32,
    24,
    32,
    Math.round(noah.x),
    Math.round(noah.y - 2),
    24,
    32
  );
  return { usoPNG: false, tieneAccion: false, llevaSpriteCarga: false };
}

export function dibujarFamiliar(ctx, npc, tiempo) {
  const cfg = npc.id === 'noe' ? SPRITES_NOE : SPRITES_FAMILIA?.[npc.id];
  if (cfg?.acciones) {
    const cols = cfg.cols || 4;
    const rows = cfg.rows || 2;
    const total = cols * rows;
    const acciones = cfg.acciones;

    let clave;
    let frameIdx;
    let permitirFlip = true;

    if (npc.ruta.length > 0) {
      if (npc.carrying === 'hay' && acciones.heno) clave = 'heno';
      else if (npc.carrying === 'water' && acciones.balde) clave = 'balde';
      else if (npc.moviendoArriba && acciones.espalda) { clave = 'espalda'; permitirFlip = false; }
      else clave = 'caminar';
      frameIdx = (npc.frame || 0) % total;
    } else if (npc.accion && acciones[npc.accion]) {
      clave = npc.accion;
      frameIdx = (npc.frame || 0) % total;
      permitirFlip = !['dormir', 'saludar', 'comiendo'].includes(clave);
    } else {
      clave = acciones.saludar ? 'saludar' : 'caminar';
      frameIdx = 0;
      permitirFlip = false;
    }

    const entrada = cargarImagenCache(acciones[clave]) || cargarImagenCache(acciones.caminar);
    if (entrada?.lista && !entrada.error) {
      const fw = entrada.img.width / cols;
      const fh = entrada.img.height / rows;
      const drawW = Math.round(32 * (cfg.escala || 1.85));
      const drawH = Math.round((fh / fw) * drawW);
      const usarSuavizado = cfg.suavizado !== undefined ? cfg.suavizado : fw > 96;
      const dx = Math.round(npc.x + 12);
      const dy = Math.round(npc.y + 30 + (cfg.offsetY || 6));

      ctx.save();
      ctx.imageSmoothingEnabled = usarSuavizado;
      if (usarSuavizado) ctx.imageSmoothingQuality = 'high';
      ctx.translate(dx, dy);
      if (permitirFlip && npc.facingLeft) ctx.scale(-1, 1);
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

      ctx.fillStyle = '#fef3c7';
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(npc.nombre, dx, dy - drawH - 2);
      return;
    }
  }

  const mov = npc.ruta.length > 0;
  const bob = mov
    ? (Math.sin(tiempo * 12 + npc.bobFase) > 0 ? -2 : 0)
    : (Math.sin(tiempo * 2.5 + npc.bobFase) > 0.6 ? -1 : 0);
  const x = Math.round(npc.x);
  const y = Math.round(npc.y);
  sombraOval(ctx, x + 12, y + 29, 7, 2.5);
  px(ctx, x + 5, y + 14 + bob, 14, 13, '#1f1621');
  px(ctx, x + 6, y + 15 + bob, 12, 11, npc.tunica);
  px(ctx, x + 6, y + 15 + bob, 12, 4, npc.manto);
  px(ctx, x + 6, y + 3 + bob, 12, 12, '#1f1621');
  px(ctx, x + 7, y + 4 + bob, 10, 10, '#f2c29b');
  px(ctx, x + 5, y + 3 + bob, 14, 4, npc.cabello);
  px(ctx, x + 8, y + 8 + bob, 2, 2, '#1f1621');
  px(ctx, x + 14, y + 8 + bob, 2, 2, '#1f1621');
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 9px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(npc.nombre, x + 12, y - 4);
}
