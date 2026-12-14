// src/juego/renderizadorArca.js
import { LISTA_ANIMALES } from '../utilidades/animalitos';
import {
  WORLD_W, WORLD_H, ESCALERAS_POR_PISO, HABITACIONES_PISO_3,
  MESA_COMEDOR, MESA_BITACORA, PROPS_POR_PISO, obtenerCorralAnimal
} from './mapaArca';
import {
  px, sombraOval, dibujarSpriteAnimal, obtenerFondoPNGPiso,
  dibujarLupislupis, dibujarSpriteNoe, dibujarFamiliar
} from './cargadorSprites';
import { obtenerSheetNormalizado } from './sprites/props';
import {
  obtenerAtmosferaArca,
  dibujarVentanasYTragaluces,
  dibujarAtmosferaYIluminacion
} from './atmosferaArca';

function dibujarMueblePNG(ctx, mueble, x, y, w = mueble?.w, h = mueble?.h, frame = 0) {
  if (!mueble?.entrada?.lista || mueble.entrada.error) return false;
  const norm = obtenerSheetNormalizado(mueble);
  if (norm) {
    const total = norm.cols * norm.rows;
    const fIdx = Math.floor(frame) % total;
    const drawH = Math.round(w * (norm.cellH / norm.cellW));
    ctx.drawImage(
      norm.canvas,
      (fIdx % norm.cols) * norm.cellW,
      Math.floor(fIdx / norm.cols) * norm.cellH,
      norm.cellW,
      norm.cellH,
      Math.round(x),
      Math.round(y),
      Math.round(w),
      drawH
    );
    return true;
  }
  const cols = mueble.cols || 1;
  const rows = mueble.rows || 1;
  if (cols * rows > 1) {
    const frameIndex = Math.floor(frame) % (cols * rows);
    const frameW = mueble.entrada.img.width / cols;
    const frameH = mueble.entrada.img.height / rows;
    ctx.drawImage(
      mueble.entrada.img,
      (frameIndex % cols) * frameW,
      Math.floor(frameIndex / cols) * frameH,
      frameW,
      frameH,
      x,
      y,
      w,
      h
    );
  } else {
    ctx.drawImage(mueble.entrada.img, x, y, w, h);
  }
  return true;
}

function dibujarHabitacionParedes(ctx, hab, esParteSuperior) {
  const wallH = 14;
  if (esParteSuperior) {
    if (hab.doorTop) {
      px(ctx, hab.x, hab.y, hab.doorX - hab.x, wallH, '#3b2110');
      px(ctx, hab.doorX + hab.doorW, hab.y, (hab.x + hab.w) - (hab.doorX + hab.doorW), wallH, '#3b2110');
    } else {
      px(ctx, hab.x, hab.y, hab.w, wallH, '#3b2110');
    }
    px(ctx, hab.x, hab.y, 12, hab.h, '#4a2b16');
    px(ctx, hab.x + hab.w - 12, hab.y, 12, hab.h, '#4a2b16');
  } else if (!hab.doorTop) {
    px(ctx, hab.x, hab.y + hab.h - wallH, hab.doorX - hab.x, wallH, '#4a2b16');
    px(ctx, hab.doorX + hab.doorW, hab.y + hab.h - wallH, (hab.x + hab.w) - (hab.doorX + hab.doorW), wallH, '#4a2b16');
  } else {
    px(ctx, hab.x, hab.y + hab.h - wallH, hab.w, wallH, '#4a2b16');
  }
}

function dibujarMueblesHabitacion(ctx, hab, tiempo, props) {
  const c = hab.cama;
  const camaPNG = props.muebles[`cama_${hab.id}`];
  if (!dibujarMueblePNG(ctx, camaPNG, c.x, c.y, c.w, camaPNG?.h || c.h)) {
    sombraOval(ctx, c.x + c.w / 2, c.y + c.h + 2, c.w / 2, 6);
    px(ctx, c.x, c.y, c.w, c.h, '#24140a');
    px(ctx, c.x + 2, c.y + 2, c.w - 4, 12, '#6b3e1f');
    px(ctx, c.x + 4, c.y + 14, c.w - 8, c.h - 18, '#f8fafc');
    px(ctx, c.x + 8, c.y + 16, 28, 14, '#e2e8f0');
    px(ctx, c.x + 48, c.y + 16, 28, 14, '#e2e8f0');
    px(ctx, c.x + 4, c.y + 32, c.w - 8, c.h - 36, hab.manta);
    px(ctx, c.x + 4, c.y + 32, c.w - 8, 5, hab.bordeManta);
    px(ctx, c.x + 8, c.y + 39, c.w - 16, 12, hab.mantaH);
  }

  const mn = hab.mesaNoche;
  if (!dibujarMueblePNG(ctx, props.muebles.mesaNoche, mn.x, mn.y, mn.w, mn.h)) {
    px(ctx, mn.x, mn.y, mn.w, mn.h, '#24140a');
    px(ctx, mn.x + 2, mn.y + 2, mn.w - 4, mn.h - 4, '#8c562c');
    px(ctx, mn.x + 12, mn.y + 6, 8, 8, '#d97706');
  }
  px(ctx, mn.x + 15, mn.y + 2, 2, 5, Math.sin(tiempo * 10 + mn.x) > 0 ? '#fef08a' : '#facc15');

  const b = hab.baul;
  px(ctx, b.x, b.y, b.w, b.h, '#24140a');
  px(ctx, b.x + 2, b.y + 2, b.w - 4, b.h - 4, '#784824');
  // Amarre de madera/cuero en lugar de herraje metálico
  px(ctx, b.x + 2, b.y + 12, b.w - 4, 3, '#b88346');
  px(ctx, b.x + b.w / 2 - 4, b.y + 10, 8, 7, '#d9a45b');

  ctx.fillStyle = 'rgba(254, 243, 199, 0.85)';
  ctx.font = 'bold 9px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(hab.nombre.replace('Habitación de ', ''), hab.x + hab.w / 2, hab.y + 26);
}

function dibujarMesaComedor(ctx, props) {
  const m = MESA_COMEDOR;
  if (dibujarMueblePNG(ctx, props.muebles.mesaComedor, m.x, m.y - 20)) return;
  sombraOval(ctx, m.x + m.w / 2, m.y + m.h + 4, m.w / 2, 10);
  px(ctx, m.x + 24, m.y - 16, m.w - 48, 12, '#6b3e1f');
  px(ctx, m.x + 24, m.y + m.h + 6, m.w - 48, 12, '#6b3e1f');
  px(ctx, m.x, m.y, m.w, m.h, '#24140a');
  px(ctx, m.x + 4, m.y + 4, m.w - 8, m.h - 12, '#9c653b');
  px(ctx, m.x + 4, m.y + m.h - 8, m.w - 8, 5, '#5c3518');
  px(ctx, m.x + 20, m.y + 24, m.w - 40, 32, '#fef3c7');
  px(ctx, m.x + 46, m.y + 30, 24, 16, '#d97706');
  px(ctx, m.x + 50, m.y + 32, 16, 6, '#fcd34d');
  px(ctx, m.x + 108, m.y + 28, 22, 18, '#b85a35');
  px(ctx, m.x + 162, m.y + 30, 12, 12, '#ef4444');
  px(ctx, m.x + 176, m.y + 32, 12, 12, '#22c55e');
}

function dibujarEscaleras(ctx, pisoActual, tiempo, enCamara) {
  ESCALERAS_POR_PISO[pisoActual].forEach((e) => {
    if (!enCamara(e.x, e.y - 16, e.w, e.h + 24)) return;
    px(ctx, e.x, e.y, e.w, e.h, '#21120a');
    px(ctx, e.x + 3, e.y + 2, e.w - 6, e.h - 4, '#59361e');
    for (let sy = e.y + 4; sy < e.y + e.h - 4; sy += 7) {
      px(ctx, e.x + 6, sy, e.w - 12, 5, '#a67246');
    }
    const floatY = Math.round(Math.sin(tiempo * 4) * 2);
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(e.label, e.x + e.w / 2, e.y - 8 + floatY);
  });
}

function dibujarMesaBitacora(ctx) {
  const m = MESA_BITACORA;
  px(ctx, m.x, m.y, m.w, m.h, '#24140a');
  px(ctx, m.x + 3, m.y + 3, m.w - 6, m.h - 10, '#8c5830');
  px(ctx, m.x + 20, m.y + 12, 42, 32, '#fef3c7');
  px(ctx, m.x + 24, m.y + 18, 32, 2, '#92400e');
  px(ctx, m.x + 24, m.y + 26, 28, 2, '#b45309');
  px(ctx, m.x + 76, m.y + 24, 10, 10, '#1e293b');
  px(ctx, m.x + 80, m.y + 12, 3, 14, '#f8fafc');
}

function dibujarCercaHorizontal(ctx, x, y, w, conPuerta = false) {
  px(ctx, x, y - 14, w, 5, '#26150a');
  px(ctx, x + 1, y - 13, w - 2, 3, '#8f5b34');
  px(ctx, x, y - 6, w, 5, '#26150a');
  px(ctx, x + 1, y - 5, w - 2, 3, '#784a28');
  for (let pxX = x; pxX <= x + w - 8; pxX += 28) {
    px(ctx, pxX, y - 18, 8, 20, '#26150a');
    px(ctx, pxX + 1, y - 17, 6, 18, '#9c653b');
    // Amarre de fibra/cuerda en el poste (sin metal)
    px(ctx, pxX + 1, y - 13, 6, 1, '#c99b5b');
  }
  if (conPuerta) {
    const gx = x + w / 2 - 18;
    px(ctx, gx, y - 16, 36, 17, '#6b3e1f');
    px(ctx, gx + 2, y - 14, 32, 3, '#cca06e');
    px(ctx, gx + 2, y - 7, 32, 3, '#cca06e');
  }
}

function dibujarCercasLaterales(ctx, r) {
  [r.x, r.x + r.w - 7].forEach((lx) => {
    px(ctx, lx, r.y - 10, 7, r.h + 10, '#26150a');
    px(ctx, lx + 1, r.y - 9, 5, r.h + 8, '#87542e');
  });
}

function dibujarMinimapa(ctx, viewW, viewH, estado, noah, desbloqueadosSet, familiares, lupislupis) {
  const compacto = viewW < 360;
  const mw = compacto ? 92 : 136;
  const mh = compacto ? 42 : 60;
  const mx = viewW - mw - 10;
  const my = viewH - mh - 10;
  const sx = mw / WORLD_W;
  const sy = mh / WORLD_H;

  ctx.fillStyle = 'rgba(18, 11, 7, 0.82)';
  ctx.fillRect(mx - 2, my - 2, mw + 4, mh + 4);
  ctx.strokeStyle = '#966846';
  ctx.strokeRect(mx - 1.5, my - 1.5, mw + 3, mh + 3);

  LISTA_ANIMALES.filter((a) => a.piso === estado.pisoActual).forEach((a) => {
    const r = obtenerCorralAnimal(a);
    ctx.fillStyle = desbloqueadosSet.has(a.id) ? '#22c55e' : '#78716c';
    ctx.fillRect(mx + r.x * sx, my + r.y * sy, r.w * sx, r.h * sy);
  });
  if (estado.pisoActual === 3) {
    HABITACIONES_PISO_3.forEach((h) => {
      ctx.fillStyle = h.mantaH;
      ctx.fillRect(mx + h.x * sx, my + h.y * sy, h.w * sx, h.h * sy);
    });
  }

  ESCALERAS_POR_PISO[estado.pisoActual].forEach((e) => {
    ctx.fillStyle = '#facc15';
    ctx.fillRect(mx + e.x * sx, my + e.y * sy, e.w * sx, e.h * sy);
  });

  familiares.filter((f) => f.piso === estado.pisoActual).forEach((f) => {
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(mx + f.x * sx - 1, my + f.y * sy - 1, 2.5, 2.5);
  });

  if (lupislupis && lupislupis.piso === estado.pisoActual) {
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(mx + lupislupis.x * sx - 1.5, my + lupislupis.y * sy - 1.5, 3, 3);
  }

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(mx + noah.x * sx - 1.5, my + noah.y * sy - 1.5, 3.5, 3.5);
}

export function renderizarEscenaArca({
  ctx, zoom, estado, noah, assets, instanciasAnimales, familiares, lupislupis, desbloqueadosSet
}) {
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, zoom.viewW, zoom.viewH);

  const cx = Math.round(estado.camX);
  const cy = Math.round(estado.camY);

  // Margen de cámara para culling (evita dibujar lo que está fuera de pantalla)
  const margen = 96;
  const viewMinX = cx - margen;
  const viewMaxX = cx + zoom.viewW + margen;
  const viewMinY = cy - margen;
  const viewMaxY = cy + zoom.viewH + margen;
  const enCamara = (x, y, w = 64, h = 64) => (
    x + w >= viewMinX && x <= viewMaxX && y + h >= viewMinY && y <= viewMaxY
  );

  const atm = obtenerAtmosferaArca(estado.tiempo, desbloqueadosSet.size);

  ctx.save();
  ctx.translate(-cx, -cy);

  // Capa 1 (Estática): copia solo el recorte visible del piso offscreen (ahorro fuerte de CPU/GPU)
  const fondoPNG = obtenerFondoPNGPiso(estado.pisoActual);
  const sx = Math.max(0, Math.min(WORLD_W - 1, cx));
  const sy = Math.max(0, Math.min(WORLD_H - 1, cy));
  const sw = Math.min(zoom.viewW, WORLD_W - sx);
  const sh = Math.min(zoom.viewH, WORLD_H - sy);

  if (fondoPNG) {
    const rx = fondoPNG.width / WORLD_W;
    const ry = fondoPNG.height / WORLD_H;
    ctx.drawImage(fondoPNG, sx * rx, sy * ry, sw * rx, sh * ry, sx, sy, sw, sh);
  } else {
    ctx.drawImage(assets.fondos[estado.pisoActual], sx, sy, sw, sh, sx, sy, sw, sh);
  }

  // Ventanas, tragaluces con lluvia/noche y llamas de pared
  dibujarVentanasYTragaluces(ctx, estado, atm, viewMinX, viewMaxX);
  dibujarEscaleras(ctx, estado.pisoActual, estado.tiempo, enCamara);

  if (noah.ruta && noah.ruta.length > 0) {
    const destino = noah.ruta[noah.ruta.length - 1];
    if (enCamara(destino.x, destino.y, 24, 30)) {
      const pulso = 6 + Math.sin(estado.tiempo * 8) * 2;
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(destino.x + 12, destino.y + 24, pulso + 4, pulso * 0.55 + 2, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  const renderables = [];
  const troughFrame = Math.floor(estado.tiempo * 2.5) % 2;
  const frameBebedero = Math.floor(estado.tiempo * 4);

  // Capa 2 (Dinámica): Corrales visibles en cámara
  LISTA_ANIMALES.filter((a) => a.piso === estado.pisoActual).forEach((animal) => {
    const r = obtenerCorralAnimal(animal);
    if (!enCamara(r.x, r.y - 20, r.w, r.h + 24)) return;

    const activo = desbloqueadosSet.has(animal.id);
    const esObjetivo = estado.objetivoInteraccion?.tipo === 'corral'
      && estado.objetivoInteraccion.data?.id === animal.id;

    renderables.push({
      sortY: r.y + 4,
      draw: () => {
        dibujarCercasLaterales(ctx, r);
        dibujarCercaHorizontal(ctx, r.x, r.y + 4, r.w, false);
      }
    });
    renderables.push({
      sortY: r.y + 38,
      draw: () => { ctx.drawImage(assets.props.hay_bale.canvas, r.x + 14, r.y + 14); }
    });
    renderables.push({
      sortY: r.y + 42,
      draw: () => {
        const bebedero = assets.props.muebles.bebedero;
        if (!dibujarMueblePNG(
          ctx, bebedero, r.x + r.w - 98, r.y + 34, bebedero.w, bebedero.h, frameBebedero
        )) {
          ctx.drawImage(assets.props.trough_frames[troughFrame], r.x + r.w - 86, r.y + 34);
        }
      }
    });
    renderables.push({
      sortY: r.y + r.h - 32,
      draw: () => {
        ctx.drawImage(assets.props.feeders[animal.comida], Math.round(r.x + r.w / 2 - 18), r.y + r.h - 52);
      }
    });
    if (!activo) {
      renderables.push({
        sortY: r.y + r.h * 0.55,
        draw: () => {
          const s = assets.props.sign_locked;
          ctx.drawImage(s.canvas, Math.round(r.x + (r.w - s.w) / 2), Math.round(r.y + (r.h - s.h) / 2));
        }
      });
    }
    renderables.push({
      sortY: r.y + r.h + 1,
      draw: () => {
        dibujarCercaHorizontal(ctx, r.x, r.y + r.h, r.w, true);
        if (esObjetivo) {
          const alpha = 0.55 + Math.sin(estado.tiempo * 7) * 0.25;
          ctx.save();
          ctx.strokeStyle = `rgba(253, 224, 71, ${alpha.toFixed(2)})`;
          ctx.lineWidth = 3;
          ctx.strokeRect(r.x - 2, r.y - 6, r.w + 4, r.h + 8);
          ctx.restore();
        }
      }
    });
  });

  instanciasAnimales.forEach((inst) => {
    if (inst.piso !== estado.pisoActual || !desbloqueadosSet.has(inst.especieId)) return;
    if (!enCamara(inst.x - 40, inst.y - 60, 80, 90)) return;

    const especie = LISTA_ANIMALES.find((a) => a.id === inst.especieId);
    renderables.push({
      sortY: inst.y + 20,
      draw: () => {
        const res = dibujarSpriteAnimal(ctx, inst, especie, assets.animales);
        const dx = Math.round(inst.x);
        const dy = Math.round(inst.y);
        if (inst.state === 'approach') {
          const by = dy - 34 + Math.round(Math.sin(estado.tiempo * 8) * 2);
          px(ctx, dx - 9, by - 8, 18, 13, '#1f1621');
          px(ctx, dx - 8, by - 7, 16, 11, '#fffbeb');
          px(ctx, dx - 3, by - 5, 6, 6, '#22c55e');
          px(ctx, dx - 1, by - 4, 2, 2, '#fef08a');
        } else if (inst.state === 'approach_water') {
          const by = dy - 34 + Math.round(Math.sin(estado.tiempo * 8) * 2);
          px(ctx, dx - 9, by - 8, 18, 13, '#1f1621');
          px(ctx, dx - 8, by - 7, 16, 11, '#f0f9ff');
          px(ctx, dx - 2, by - 5, 5, 6, '#0284c7');
          px(ctx, dx - 1, by - 4, 2, 2, '#bae6fd');
        } else if (inst.state === 'approach_pet') {
          const by = dy - 34 + Math.round(Math.sin(estado.tiempo * 8) * 2);
          px(ctx, dx - 9, by - 8, 18, 13, '#1f1621');
          px(ctx, dx - 8, by - 7, 16, 11, '#fff1f2');
          ctx.fillStyle = '#e11d48';
          ctx.font = 'bold 10px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('♥', dx, by + 2);
        } else if (inst.state === 'sleep' && !res.tieneAccion) {
          ctx.fillStyle = '#bae6fd';
          ctx.font = 'bold 10px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('zZ', dx + 10, dy - 22 - Math.round(Math.sin(estado.tiempo * 3) * 3));
        } else if (inst.state === 'pet' && !res.tieneAccion) {
          ctx.fillStyle = '#fb7185';
          ctx.font = 'bold 11px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('♥', dx, dy - 26 - Math.round(Math.sin(estado.tiempo * 10) * 3));
        }
      }
    });
  });

  if (estado.pisoActual === 3) {
    HABITACIONES_PISO_3.forEach((hab) => {
      if (!enCamara(hab.x, hab.y, hab.w, hab.h)) return;
      renderables.push({ sortY: hab.y + 14, draw: () => dibujarHabitacionParedes(ctx, hab, true) });
      renderables.push({ sortY: hab.y + 100, draw: () => dibujarMueblesHabitacion(ctx, hab, estado.tiempo, assets.props) });
      renderables.push({ sortY: hab.y + hab.h, draw: () => dibujarHabitacionParedes(ctx, hab, false) });
    });
    if (enCamara(MESA_COMEDOR.x, MESA_COMEDOR.y - 24, MESA_COMEDOR.w, MESA_COMEDOR.h + 44)) {
      renderables.push({ sortY: MESA_COMEDOR.y + MESA_COMEDOR.h, draw: () => dibujarMesaComedor(ctx, assets.props) });
    }
    if (enCamara(MESA_BITACORA.x, MESA_BITACORA.y, MESA_BITACORA.w, MESA_BITACORA.h)) {
      renderables.push({ sortY: MESA_BITACORA.y + MESA_BITACORA.h, draw: () => dibujarMesaBitacora(ctx) });
    }
  }

  familiares.filter((f) => f.piso === estado.pisoActual).forEach((npc) => {
    if (!enCamara(npc.x - 24, npc.y - 40, 72, 80)) return;
    renderables.push({ sortY: npc.y + 30, draw: () => dibujarFamiliar(ctx, npc, estado.tiempo) });
  });

  if (lupislupis && lupislupis.piso === estado.pisoActual && enCamara(lupislupis.x - 24, lupislupis.y - 36, 72, 72)) {
    renderables.push({
      sortY: lupislupis.y + 28,
      draw: () => dibujarLupislupis(ctx, lupislupis, estado.tiempo)
    });
  }

  (PROPS_POR_PISO[estado.pisoActual] || []).forEach((p) => {
    const mueble = p.tipo === 'trough' ? assets.props.muebles.bebedero
      : p.tipo === 'jar_large' ? assets.props.muebles.anforaGrande
      : p.tipo === 'jar_small' ? assets.props.muebles.anforaPequena
      : null;
    const imgPNG = mueble?.entrada?.lista && !mueble.entrada.error ? mueble.entrada.img : null;
    const h = p.tipo === 'trough' ? 20 : (p.tipo === 'water_station' ? 28 : assets.props[p.tipo].h);
    const w = mueble ? mueble.w
      : p.tipo === 'trough' ? 34
      : p.tipo === 'water_station' ? 42
      : assets.props[p.tipo].w;
    const drawH = mueble ? mueble.h : h;

    if (!enCamara(p.x, p.y, w, drawH)) return;

    const img = imgPNG || (p.tipo === 'trough' ? assets.props.trough_frames[troughFrame]
      : p.tipo === 'water_station' ? assets.props.water_station_frames[troughFrame]
      : assets.props[p.tipo].canvas);

    renderables.push({
      sortY: p.y + drawH,
      draw: () => {
        if (!imgPNG || !dibujarMueblePNG(ctx, mueble, p.x, p.y, w, drawH, frameBebedero)) {
          ctx.drawImage(img, p.x, p.y, w, drawH);
        }
      }
    });
  });

  renderables.push({
    sortY: noah.accion === 'dormir' ? noah.y + noah.h + 120 : noah.y + noah.h,
    draw: () => {
      const res = dibujarSpriteNoe(ctx, noah, estado, assets.noe);
      if (!res.llevaSpriteCarga) {
        const offsetCargaY = res.usoPNG ? 44 : 20;
        if (noah.carrying === 'hay') ctx.drawImage(assets.props.hay_bale.canvas, Math.round(noah.x - 2), Math.round(noah.y - offsetCargaY));
        if (noah.carrying === 'water') ctx.drawImage(assets.props.bucket.canvas, Math.round(noah.x + 3), Math.round(noah.y - offsetCargaY + 3));
      }
      if (estado.descansoTimer > 0 && !(res.usoPNG && noah.accion === 'dormir')) {
        ctx.fillStyle = '#fef08a';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('Zzz...', noah.x + 12, noah.y - 12 - Math.round(Math.sin(estado.tiempo * 5) * 4));
      }
    }
  });

  renderables.sort((a, b) => a.sortY - b.sortY);
  renderables.forEach((item) => item.draw());

  estado.particulas.forEach((p) => {
    if (!enCamara(p.x, p.y, 10, 10)) return;
    const x = Math.round(p.x);
    const y = Math.round(p.y);
    if (p.esBrillo) {
      px(ctx, x, y, 4, 1, '#fef08a');
      px(ctx, x + 1, y - 1, 1, 4, '#fef08a');
    } else {
      px(ctx, x + 1, y, 2, 1, '#fb7185');
      px(ctx, x + 4, y, 2, 1, '#fb7185');
      px(ctx, x, y + 1, 7, 2, '#f43f5e');
      px(ctx, x + 1, y + 3, 5, 1, '#f43f5e');
      px(ctx, x + 2, y + 4, 3, 1, '#e11d48');
    }
  });

  // Capa 3 (Iluminación y atmósfera): haces de luz, atardecer/noche y halos de lámparas
  dibujarAtmosferaYIluminacion(ctx, estado, atm, cx, cy, zoom.viewW, zoom.viewH);

  ctx.restore();
  dibujarMinimapa(ctx, zoom.viewW, zoom.viewH, estado, noah, desbloqueadosSet, familiares, lupislupis);

  if (estado.transicionAlpha > 0) {
    ctx.fillStyle = `rgba(16, 10, 6, ${estado.transicionAlpha})`;
    ctx.fillRect(0, 0, zoom.viewW, zoom.viewH);
  }
}