// src/juego/tamagotchi/EscenarioCompanero/dibujadoresAmbiente.js
import { cargarImagenCache } from '../../sprites/cacheAssets';
import { ESCENARIO_TAMAGOTCHI } from '../catalogoTamagotchi';
import { clamp, crearFondoConVentanaCalada, imgLista, STAGE_H, STAGE_W } from './escenarioUtils';

export function dibujarCieloExterior(ctx, layout, atm, tiempo) {
  const v = layout.ventana;
  ctx.save();
  ctx.beginPath();
  ctx.rect(v.x, v.y, v.w, v.h);
  ctx.clip();

  const grad = ctx.createLinearGradient(v.x, v.y, v.x, v.y + v.h);
  if (atm.oscuridad >= 0.72) {
    grad.addColorStop(0, '#090d22');
    grad.addColorStop(0.55, atm.cieloFondo);
    grad.addColorStop(1, '#1e293b');
  } else if (atm.atardecer > 0.25) {
    grad.addColorStop(0, '#6b2d46');
    grad.addColorStop(0.5, '#ea580c');
    grad.addColorStop(1, '#fcd34d');
  } else if (atm.hayLluvia) {
    grad.addColorStop(0, '#334155');
    grad.addColorStop(0.55, '#64748b');
    grad.addColorStop(1, '#94a3b8');
  } else {
    grad.addColorStop(0, '#0ea5e9');
    grad.addColorStop(0.6, '#7dd3fc');
    grad.addColorStop(1, '#e0f2fe');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(v.x, v.y, v.w, v.h);

  if (atm.oscuridad < 0.7) {
    const progresoDia = clamp((atm.hora - 6) / 14, 0, 1);
    const solX = v.x + 20 + progresoDia * (v.w - 40);
    const solY = v.y + v.h - 22 - Math.sin(progresoDia * Math.PI) * (v.h - 42);
    const halo = ctx.createRadialGradient(solX, solY, 2, solX, solY, 26);
    halo.addColorStop(0, atm.atardecer > 0.25 ? 'rgba(254,215,170,0.95)' : 'rgba(254,249,195,0.95)');
    halo.addColorStop(1, 'rgba(254,240,138,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(solX, solY, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = atm.atardecer > 0.25 ? '#fb923c' : '#fef9c3';
    ctx.beginPath();
    ctx.arc(solX, solY, 9, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const lx = v.x + v.w - 28;
    const ly = v.y + 26;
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

  if (atm.hayArcoiris && atm.oscuridad < 0.7) {
    ctx.globalAlpha = 0.78;
    ['#ef4444', '#f97316', '#facc15', '#22c55e', '#3b82f6'].forEach((col, i) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(v.x + v.w / 2, v.y + v.h + 8, v.w * 0.48 - i * 3.8, Math.PI, 0);
      ctx.stroke();
    });
    ctx.globalAlpha = 1;
  } else if (atm.hayLluvia) {
    ctx.strokeStyle = atm.oscuridad > 0.6 ? 'rgba(186,214,245,0.45)' : 'rgba(224,242,254,0.75)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < 26; i++) {
      const rx = v.x + ((i * 19 + Math.floor(tiempo * 55)) % v.w);
      const ry = v.y + ((i * 23 + Math.floor(tiempo * 185)) % v.h);
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 2, ry + 10);
    }
    ctx.stroke();
  }
  ctx.fillStyle = atm.oscuridad > 0.6 ? 'rgba(15,23,42,0.72)' : 'rgba(56,189,248,0.34)';
  ctx.fillRect(v.x, v.y + v.h - 20, v.w, 20);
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

export function dibujarAguaTina(ctx, layout, atm, tiempo, banando) {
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
  const v = layout.ventana;
  const esMuyNoche = atm.hora >= 22 || atm.hora < 5;
  const intensidad = esMuyNoche
    ? 0.04
    : (atm.oscuridad >= 0.72 ? 0.08 : (atm.hayLluvia ? 0.14 : 0.24));
  const colorInicio = atm.oscuridad >= 0.72
    ? `rgba(147,197,253,${intensidad})`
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
  const v = layout.ventana;
  if (atm.oscuridad < 0.7) {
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
}