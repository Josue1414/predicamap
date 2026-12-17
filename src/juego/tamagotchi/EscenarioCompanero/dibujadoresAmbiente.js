// src/juego/tamagotchi/EscenarioCompanero/dibujadoresAmbiente.js
import { cargarImagenCache } from '../../sprites/cacheAssets';
import { ESCENARIO_TAMAGOTCHI } from '../catalogoTamagotchi';
import { clamp, crearFondoConVentanaCalada, imgLista, STAGE_H, STAGE_W } from './escenarioUtils';

function resolverAtm(atm) {
  return ESCENARIO_TAMAGOTCHI.climaDebug
    ? { ...atm, ...ESCENARIO_TAMAGOTCHI.climaDebug }
    : atm;
}

function obtenerFlashRelampago(atm, tiempo) {
  if (!atm.hayLluvia || atm.lluviaLigera || atm.oscuridad < 0.72) return 0;
  const bloque = Math.floor(tiempo / 7);
  const semilla = Math.sin(bloque * 127.1 + 311.7) * 43758.5453;
  const r = semilla - Math.floor(semilla);
  if (r > 0.58) return 0;
  const inicio = 1.2 + (r / 0.58) * 4.8;
  const dt = (tiempo % 7) - inicio;
  if (dt < 0 || dt > 0.45) return 0;
  if (dt < 0.14) return Math.sin((dt / 0.14) * Math.PI);
  if (r < 0.28 && dt > 0.22 && dt < 0.36) {
    return Math.sin(((dt - 0.22) / 0.14) * Math.PI) * 0.7;
  }
  return 0;
}

function dibujarNubeVentana(ctx, cx, cy, escala, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(cx, cy, 10 * escala, 0, Math.PI * 2);
  ctx.arc(cx + 9 * escala, cy - 3 * escala, 8.5 * escala, 0, Math.PI * 2);
  ctx.arc(cx + 18 * escala, cy + 1 * escala, 7.5 * escala, 0, Math.PI * 2);
  ctx.arc(cx - 8 * escala, cy + 2 * escala, 7 * escala, 0, Math.PI * 2);
  ctx.fill();
}

export function dibujarCieloExterior(ctx, layout, atm, tiempo, opciones = {}) {
  atm = resolverAtm(atm);
  const v = layout.ventana;
  const esNoche = atm.oscuridad >= 0.72;
  const esAtardecer = !esNoche && atm.atardecer > 0.25;
  const esLluvia = Boolean(atm.hayLluvia);
  const esLluviaLigera = esLluvia && Boolean(atm.lluviaLigera);
  const flashRayo = obtenerFlashRelampago(atm, tiempo);

  ctx.save();
  ctx.beginPath();
  ctx.rect(v.x, v.y, v.w, v.h);
  ctx.clip();

  const grad = ctx.createLinearGradient(v.x, v.y, v.x, v.y + v.h);
  if (esNoche) {
    grad.addColorStop(0, esLluvia ? '#060a17' : '#090d22');
    grad.addColorStop(0.55, esLluvia ? '#111827' : atm.cieloFondo);
    grad.addColorStop(1, '#1e293b');
  } else if (esAtardecer && esLluvia) {
    grad.addColorStop(0, '#3b243f');
    grad.addColorStop(0.52, '#9a4a36');
    grad.addColorStop(1, '#d99052');
  } else if (esLluvia) {
    grad.addColorStop(0, '#1e293b');
    grad.addColorStop(0.55, '#475569');
    grad.addColorStop(1, '#64748b');
  } else if (esAtardecer) {
    grad.addColorStop(0, '#6b2d46');
    grad.addColorStop(0.5, '#ea580c');
    grad.addColorStop(1, '#fcd34d');
  } else {
    grad.addColorStop(0, '#0ea5e9');
    grad.addColorStop(0.6, '#7dd3fc');
    grad.addColorStop(1, '#e0f2fe');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(v.x, v.y, v.w, v.h);

  if (flashRayo > 0) {
    ctx.fillStyle = `rgba(224, 242, 254, ${(flashRayo * 0.72).toFixed(2)})`;
    ctx.fillRect(v.x, v.y, v.w, v.h);
    const bx = v.x + v.w * (0.28 + ((Math.floor(tiempo / 7) * 37) % 45) / 100);
    ctx.strokeStyle = `rgba(255, 255, 255, ${(flashRayo * 0.95).toFixed(2)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bx, v.y + 4);
    ctx.lineTo(bx - 7, v.y + 26);
    ctx.lineTo(bx + 3, v.y + 30);
    ctx.lineTo(bx - 5, v.y + 58);
    ctx.stroke();
  }

  let astroX = v.x + v.w * 0.5;
  if (!esNoche) {
    const progresoDia = clamp((atm.hora - 6) / 14, 0, 1);
    const solX = v.x + 20 + progresoDia * (v.w - 40);
    const solY = v.y + v.h - 24 - Math.sin(progresoDia * Math.PI) * (v.h - 44);
    astroX = solX;
    if (!esLluvia) {
      const halo = ctx.createRadialGradient(solX, solY, 2, solX, solY, 26);
      halo.addColorStop(0, esAtardecer ? 'rgba(254,215,170,0.95)' : 'rgba(254,249,195,0.95)');
      halo.addColorStop(1, 'rgba(254,240,138,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(solX, solY, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = esAtardecer ? '#fb923c' : '#fef9c3';
      ctx.beginPath();
      ctx.arc(solX, solY, 9, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    const lx = v.x + v.w - 28;
    const ly = v.y + 24;
    astroX = lx;
    if (!esLluvia) {
      ctx.fillStyle = '#fef9c3';
      ctx.beginPath();
      ctx.arc(lx, ly, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0c1430';
      ctx.beginPath();
      ctx.arc(lx + 4, ly - 2, 7.5, 0, Math.PI * 2);
      ctx.fill();
      [[22, 22], [44, 30], [68, 20], [30, 56], [86, 48], [66, 66]].forEach(([sx, sy], i) => {
        const a = 0.45 + 0.55 * Math.abs(Math.sin(tiempo * 2.4 + i * 1.7));
        ctx.fillStyle = `rgba(255,255,235,${a.toFixed(2)})`;
        ctx.fillRect(v.x + sx, v.y + sy, 2, 2);
      });
    }
  }

  const velNubes = esLluvia ? 9 : 4;
  const colorNube = esLluvia
    ? (esNoche ? 'rgba(30, 41, 59, 0.85)' : 'rgba(71, 85, 105, 0.82)')
    : esNoche
      ? 'rgba(51, 65, 85, 0.32)'
      : esAtardecer
        ? 'rgba(254, 215, 170, 0.55)'
        : 'rgba(255, 255, 255, 0.72)';
  const nubes = esLluvia
    ? [[0, 18, 1.35], [48, 24, 1.45], [96, 16, 1.25], [24, 34, 1.15]]
    : [[12, 22, 0.95], [74, 34, 0.80]];
  const anchoLoop = v.w + 56;
  nubes.forEach(([offsetX, offsetY, esc], i) => {
    const nx = v.x - 28 + ((offsetX + tiempo * (velNubes + i * 1.2)) % anchoLoop);
    dibujarNubeVentana(ctx, nx, v.y + offsetY, esc, colorNube);
  });

  if (opciones.mostrarArcoiris && !esNoche) {
    ctx.globalAlpha = 0.72;
    ['#ef4444', '#f97316', '#facc15', '#22c55e', '#3b82f6'].forEach((col, i) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(v.x + v.w / 2, v.y + v.h + 8, v.w * 0.48 - i * 3.5, Math.PI, 0);
      ctx.stroke();
    });
    ctx.globalAlpha = 1;
  }

  if (esLluvia) {
    const cantFondo = esLluviaLigera ? 8 : 18;
    const cantFrente = esLluviaLigera ? 10 : 24;
    const velFondo = esLluviaLigera ? 95 : 140;
    const velFrente = esLluviaLigera ? 145 : 215;
    ctx.strokeStyle = esNoche
      ? 'rgba(148,163,184,0.32)'
      : esAtardecer
        ? 'rgba(254,215,170,0.42)'
        : 'rgba(203,213,225,0.48)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < cantFondo; i++) {
      const rx = v.x + ((i * 23 + Math.floor(tiempo * 34)) % v.w);
      const ry = v.y + ((i * 19 + Math.floor(tiempo * velFondo)) % v.h);
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 2, ry + (esLluviaLigera ? 6 : 8));
    }
    ctx.stroke();

    ctx.strokeStyle = esNoche
      ? 'rgba(186,214,245,0.52)'
      : esAtardecer
        ? 'rgba(255,237,213,0.68)'
        : 'rgba(224,242,254,0.82)';
    ctx.lineWidth = esLluviaLigera ? 1.2 : 1.6;
    ctx.beginPath();
    for (let i = 0; i < cantFrente; i++) {
      const rx = v.x + ((i * 17 + Math.floor(tiempo * 54)) % v.w);
      const ry = v.y + ((i * 29 + Math.floor(tiempo * velFrente)) % v.h);
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 3, ry + (esLluviaLigera ? 8 : 11));
    }
    ctx.stroke();
  }

  const marBaseY = v.y + v.h - 20;
  const amp = esLluvia ? 3.2 : 1.6;
  const velOla = esLluvia ? 3.8 : 1.7;
  const dibujarCapaOla = (desfaseY, fase, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(v.x, v.y + v.h);
    for (let dx = 0; dx <= v.w; dx += 6) {
      const wy = marBaseY + desfaseY + Math.sin(dx * 0.11 + tiempo * velOla + fase) * amp;
      ctx.lineTo(v.x + dx, wy);
    }
    ctx.lineTo(v.x + v.w, v.y + v.h);
    ctx.closePath();
    ctx.fill();
  };
  dibujarCapaOla(0, 0, esNoche
    ? 'rgba(15, 23, 42, 0.82)'
    : esLluvia
      ? 'rgba(30, 58, 95, 0.72)'
      : esAtardecer
        ? 'rgba(154, 52, 18, 0.50)'
        : 'rgba(2, 132, 199, 0.52)');
  dibujarCapaOla(5, 2.1, esNoche
    ? 'rgba(30, 41, 59, 0.90)'
    : esLluvia
      ? 'rgba(15, 40, 71, 0.85)'
      : esAtardecer
        ? 'rgba(194, 65, 12, 0.58)'
        : 'rgba(14, 165, 233, 0.65)');

  if (!esLluvia) {
    ctx.fillStyle = esNoche ? 'rgba(254, 249, 195, 0.25)' : 'rgba(255, 251, 235, 0.35)';
    for (let i = 0; i < 3; i++) {
      const rw = 16 - i * 4;
      const rx = clamp(astroX, v.x + 12, v.x + v.w - 12) - rw / 2 + Math.sin(tiempo * 2.5 + i) * 2;
      ctx.fillRect(rx, marBaseY + 5 + i * 5, rw, 2);
    }
  }

  ctx.restore();
}

export function dibujarFondoCalado(ctx, layout, estadoFondo) {
  const fondo = cargarImagenCache(ESCENARIO_TAMAGOTCHI.fondoUrl);
  if (imgLista(fondo)) {
    if (!estadoFondo.valor) estadoFondo.valor = crearFondoConVentanaCalada(fondo.img, layout.ventana);
    ctx.drawImage(estadoFondo.valor, 0, 0);
  } else {
    if (estadoFondo.errores && !estadoFondo.errores.has(ESCENARIO_TAMAGOTCHI.fondoUrl)) {
      estadoFondo.errores.add(ESCENARIO_TAMAGOTCHI.fondoUrl);
      console.warn(`[Tamagotchi] Sprite faltante o con nombre/extensión distinta: ${ESCENARIO_TAMAGOTCHI.fondoUrl}`);
    }
    ctx.fillStyle = '#4e2f1b';
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  }
}

export function dibujarAguaBebedero(ctx, layout, atm, tiempo, nivelAgua, llenando = false) {
  atm = resolverAtm(atm);
  const poly = layout.aguaPoligono;
  const pct = clamp((nivelAgua ?? ESCENARIO_TAMAGOTCHI.nivelAgua ?? 100) / 100, 0, 1);
  if (!poly || poly.length < 3) return;

  const cx = poly.reduce((s, p) => s + p[0], 0) / poly.length;
  const cy = poly.reduce((s, p) => s + p[1], 0) / poly.length;

  ctx.save();
  ctx.beginPath();
  poly.forEach(([px, py], i) => {
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();

  ctx.fillStyle = atm.oscuridad >= 0.72 ? '#1e120b' : '#3d2415';
  ctx.fill();
  ctx.clip();

  if (pct <= 0.01) {
    ctx.restore();
    return;
  }

  const descensoY = (1 - pct) * 20;
  const grad = ctx.createLinearGradient(cx - 45, cy + descensoY - 12, cx + 45, cy + descensoY + 14);
  if (atm.oscuridad >= 0.72) {
    grad.addColorStop(0, 'rgba(72, 138, 192, 0.90)');
    grad.addColorStop(1, 'rgba(26, 62, 102, 0.96)');
  } else if (atm.atardecer > 0.25) {
    grad.addColorStop(0, 'rgba(176, 212, 216, 0.90)');
    grad.addColorStop(1, 'rgba(64, 128, 158, 0.94)');
  } else {
    grad.addColorStop(0, 'rgba(162, 228, 246, 0.94)');
    grad.addColorStop(1, 'rgba(54, 154, 196, 0.96)');
  }

  ctx.beginPath();
  poly.forEach(([px, py], i) => {
    const yy = py + descensoY;
    if (i === 0) ctx.moveTo(px, yy);
    else ctx.lineTo(px, yy);
  });
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.strokeStyle = 'rgba(235, 250, 255, 0.72)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  for (let i = 0; i < 2; i++) {
    const fase = (tiempo * 0.55 + i * 0.5) % 1;
    const rx = 8 + fase * 30;
    const ry = 2 + fase * 7;
    ctx.strokeStyle = `rgba(236, 252, 255, ${((1 - fase) * 0.48).toFixed(2)})`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(cx, cy + descensoY, rx, ry, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  if (llenando) {
    const impactoY = cy + descensoY;
    ctx.save();
    const chorro = ctx.createLinearGradient(cx, impactoY - 58, cx, impactoY);
    chorro.addColorStop(0, 'rgba(224, 242, 254, 0.15)');
    chorro.addColorStop(1, 'rgba(186, 230, 253, 0.92)');
    ctx.strokeStyle = chorro;
    ctx.lineWidth = 4.5 + Math.sin(tiempo * 28) * 1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 4, impactoY - 56);
    ctx.lineTo(cx, impactoY);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(240, 249, 255, 0.85)';
    ctx.lineWidth = 1.6;
    const rSplash = 6 + ((tiempo * 38) % 14);
    ctx.beginPath();
    ctx.ellipse(cx, impactoY, rSplash, rSplash * 0.35, -0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

export function dibujarComidaComedero(
  ctx,
  layout,
  mascota,
  usandoManjar = false,
  nivelComida = null,
  llenando = false
) {
  const est = layout.estaciones?.comer;
  const nivel = nivelComida ?? mascota?.comidaPlato ?? ESCENARIO_TAMAGOTCHI.nivelComida ?? 100;
  const pct = clamp(nivel / 100, 0, 1);
  if (!est || pct <= 0.01) return;

  const hoja = cargarImagenCache(ESCENARIO_TAMAGOTCHI.propsAlimentos.url);
  if (!imgLista(hoja)) return;

  const cols = ESCENARIO_TAMAGOTCHI.propsAlimentos.cols || 4;
  const esManjar = Boolean(usandoManjar || mascota?.comidaManjar || ESCENARIO_TAMAGOTCHI.comidaEsManjar);
  const especieId = mascota?.especieId || ESCENARIO_TAMAGOTCHI.especieActivaId || 'pandas';
  const col = esManjar
    ? ESCENARIO_TAMAGOTCHI.alimentoColPorEspecie.manjar
    : (ESCENARIO_TAMAGOTCHI.alimentoColPorEspecie[especieId]
      ?? ESCENARIO_TAMAGOTCHI.alimentoColPorEspecie.default);

  const fw = hoja.img.naturalWidth / cols;
  const fh = hoja.img.naturalHeight;
  const enPiso = !layout.comidaClip;
  const escalaNivel = enPiso ? (0.48 + pct * 0.52) : (0.65 + pct * 0.35);
  const w = Math.round((est.propW || 118) * escalaNivel);
  const h = Math.round((est.propH || 118) * escalaNivel);
  const rebote = llenando ? Math.abs(Math.sin(performance.now() * 0.015)) * 3 : 0;
  const offsetY = enPiso ? ((1 - pct) * 10 - rebote) : ((1 - pct) * 22 - rebote);

  if (enPiso) {
    ctx.save();
    ctx.fillStyle = 'rgba(26, 14, 6, 0.28)';
    ctx.beginPath();
    ctx.ellipse(
      est.propX,
      est.propY + Math.round(h * 0.22),
      Math.round(w * 0.42),
      Math.max(8, Math.round(h * 0.14)),
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  if (layout.comidaClip && layout.comidaClip.length >= 3) {
    ctx.beginPath();
    layout.comidaClip.forEach(([px, py], i) => {
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.clip();
  }
  ctx.translate(est.propX, est.propY + offsetY);
  if (est.propRot) ctx.rotate(est.propRot);
  if (est.propFlipX) ctx.scale(-1, 1);
  ctx.drawImage(hoja.img, col * fw, 0, fw, fh, -w / 2, -h / 2, w, h);
  ctx.restore();
}

export function dibujarDesordenPiso(ctx, tiempo) {
  const lista = ESCENARIO_TAMAGOTCHI.desordenPiso;
  if (!lista || lista.length === 0) return;

  const hoja = cargarImagenCache(ESCENARIO_TAMAGOTCHI.propsDesorden.url);
  if (!imgLista(hoja)) return;

  const cols = ESCENARIO_TAMAGOTCHI.propsDesorden.cols || 2;
  const fw = hoja.img.naturalWidth / cols;
  const fh = hoja.img.naturalHeight;

  ctx.save();
  lista.forEach((item, idx) => {
    const px = (item.x / 100) * STAGE_W;
    const py = (item.y / 100) * STAGE_H;
    const col = item.tipo === 'charco' ? 0 : 1;
    const w = item.tipo === 'charco' ? 84 : 78;
    const h = Math.round(w * (fh / fw));

    ctx.drawImage(hoja.img, col * fw, 0, fw, fh, Math.round(px - w / 2), Math.round(py - h / 2), w, h);

    const pulso = 0.35 + 0.55 * Math.abs(Math.sin(tiempo * 3.2 + idx * 1.4));
    ctx.fillStyle = `rgba(167, 243, 208, ${pulso.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(px + w * 0.24, py - h * 0.16, 2.5, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

export function dibujarAguaTina(ctx, layout, atm, tiempo, banando) {
  atm = resolverAtm(atm);
  const t = layout.tinaAgua;
  if (!t) return;

  ctx.save();
  ctx.beginPath();
  ctx.ellipse(t.cx, t.cy, t.rx, t.ry, 0, 0, Math.PI * 2);

  const grad = ctx.createRadialGradient(t.cx - 10, t.cy - 3, 6, t.cx, t.cy, t.rx);
  if (atm.oscuridad >= 0.72) {
    grad.addColorStop(0, 'rgba(68, 134, 188, 0.88)');
    grad.addColorStop(0.65, 'rgba(38, 86, 136, 0.90)');
    grad.addColorStop(1, 'rgba(20, 48, 82, 0.94)');
  } else if (atm.atardecer > 0.25) {
    grad.addColorStop(0, 'rgba(164, 208, 214, 0.88)');
    grad.addColorStop(0.65, 'rgba(92, 162, 192, 0.90)');
    grad.addColorStop(1, 'rgba(46, 102, 136, 0.94)');
  } else {
    grad.addColorStop(0, 'rgba(154, 224, 242, 0.90)');
    grad.addColorStop(0.65, 'rgba(78, 174, 210, 0.90)');
    grad.addColorStop(1, 'rgba(40, 118, 158, 0.94)');
  }
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.clip();

  // Sombra interior del borde del tronco
  ctx.strokeStyle = 'rgba(24, 52, 70, 0.50)';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Ondas concéntricas (suaves en reposo, más vivas cuando se baña)
  const vel = banando ? 2.1 : 0.65;
  const fase = (tiempo * vel) % 1;
  const cant = banando ? 3 : 2;
  for (let i = 0; i < cant; i++) {
    const p = (fase + i / cant) % 1;
    const rx = 10 + p * (t.rx - 10);
    const ry = rx * (t.ry / t.rx);
    ctx.strokeStyle = `rgba(236, 252, 255, ${((1 - p) * (banando ? 0.72 : 0.36)).toFixed(2)})`;
    ctx.lineWidth = banando ? 2 : 1.4;
    ctx.beginPath();
    ctx.ellipse(t.cx, t.cy + 1, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Brillo suave y burbujitas flotantes si está en baño
  ctx.strokeStyle = 'rgba(255, 255, 248, 0.38)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(t.cx - 18, t.cy - 4, 18, 3.5, -0.08, 0, Math.PI);
  ctx.stroke();

  if (banando) {
    ctx.fillStyle = 'rgba(240, 250, 255, 0.72)';
    for (let i = -2; i <= 2; i++) {
      const bx = t.cx + i * 21 + Math.sin(tiempo * 3.5 + i) * 4;
      const by = t.cy + Math.cos(tiempo * 2.8 + i * 1.3) * 4;
      ctx.beginPath();
      ctx.arc(bx, by, 3.5 + (Math.abs(i) % 2) * 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function dibujarHazVentana(ctx, layout, atm) {
  atm = resolverAtm(atm);
  const v = layout.ventana;
  const esMuyNoche = atm.hora >= 22 || atm.hora < 5;
  const intensidad = esMuyNoche
    ? 0.04
    : (atm.oscuridad >= 0.72 ? 0.08 : (atm.hayLluvia ? 0.11 : 0.24));
  const colorInicio = atm.oscuridad >= 0.72
    ? `rgba(147,197,253,${intensidad})`
    : atm.hayLluvia
      ? `rgba(186,214,245,${intensidad})`
      : atm.atardecer > 0.25
        ? `rgba(251,146,60,${intensidad})`
        : `rgba(254,243,199,${intensidad})`;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const grad = ctx.createLinearGradient(v.x + v.w / 2, v.y + v.h, STAGE_W / 2, STAGE_H);
  grad.addColorStop(0, colorInicio);
  grad.addColorStop(0.65, colorInicio.replace(`${intensidad}`, (intensidad * 0.3).toFixed(3)));
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(v.x + 14, v.y + v.h - 8);
  ctx.lineTo(v.x + v.w - 14, v.y + v.h - 8);
  ctx.lineTo(v.x + v.w + 170, STAGE_H);
  ctx.lineTo(v.x - 170, STAGE_H);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function dibujarAtmosferaFrontal(ctx, layout, atm, tiempo) {
  atm = resolverAtm(atm);
  const v = layout.ventana;
  if (atm.oscuridad < 0.7 && !atm.hayLluvia) {
    ctx.save();
    ctx.fillStyle = 'rgba(255,252,220,0.45)';
    for (let i = 0; i < 12; i++) {
      const mx = v.x - 40 + ((i * 53 + Math.sin(tiempo * 0.7 + i) * 28 + tiempo * 8) % (v.w + 80));
      const my = v.y + v.h + ((i * 37 + tiempo * 16) % (STAGE_H - v.y - v.h - 24));
      ctx.beginPath();
      ctx.arc(mx, my, 1.4 + (i % 2) * 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  const esMuyNoche = atm.hora >= 22 || atm.hora < 5;
  if (atm.oscuridad > 0.04 || atm.atardecer > 0.05) {
    ctx.save();
    const r = Math.round(10 + atm.atardecer * 46);
    const g = Math.round(14 + atm.atardecer * 14);
    const b = Math.round(38 - atm.atardecer * 14);
    const maxAlpha = esMuyNoche ? 0.62 : 0.46;
    const baseOsc = esMuyNoche ? 0.56 : 0.40;
    const alpha = Math.min(maxAlpha, atm.oscuridad * baseOsc + atm.atardecer * 0.16);
    ctx.fillStyle = `rgba(${r},${g},${b},${alpha.toFixed(3)})`;
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    ctx.restore();
  }
  if (atm.lamparasIntensidad > 0.08 || atm.hayLluvia) {
    const lp = layout.lampara;
    const pulso = 1 + Math.sin(tiempo * (esMuyNoche ? 6 : 9)) * 0.03;
    const radio = (esMuyNoche ? 142 : 185) * pulso;
    const fuerza = esMuyNoche
      ? Math.max(0.18, atm.lamparasIntensidad * 0.34)
      : Math.max(0.22, atm.lamparasIntensidad * 0.58);
    const grad = ctx.createRadialGradient(lp.llamaX, lp.llamaY, 6, lp.llamaX, lp.llamaY, radio);
    grad.addColorStop(0, `rgba(255,222,138,${fuerza.toFixed(2)})`);
    grad.addColorStop(0.45, `rgba(251,146,60,${(fuerza * 0.32).toFixed(2)})`);
    grad.addColorStop(1, 'rgba(251,146,60,0)');
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(lp.llamaX, lp.llamaY, radio, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  const flashRayo = obtenerFlashRelampago(atm, tiempo);
  if (flashRayo > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = `rgba(196, 224, 255, ${(flashRayo * 0.34).toFixed(3)})`;
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    ctx.restore();
  }
}