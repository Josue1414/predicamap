// src/juego/atmosferaArca.js
import { VENTANAL_PISO_3, HABITACIONES_PISO_3 } from './mapaArca';
import { px } from './sprites/canvas';
import { TRAGALUCES_POR_PISO, LAMPARAS_PARED_POR_PISO } from './sprites/pisos';

let spriteHaloCalido = null;
let cacheClima = { ts: -1, desbloqueados: -1, valor: null };

function obtenerSpriteHaloCalido() {
  if (spriteHaloCalido) return spriteHaloCalido;
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 224, 130, 0.72)');
  grad.addColorStop(0.35, 'rgba(251, 146, 60, 0.34)');
  grad.addColorStop(0.7, 'rgba(217, 119, 6, 0.10)');
  grad.addColorStop(1, 'rgba(217, 119, 6, 0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  spriteHaloCalido = c;
  return spriteHaloCalido;
}

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function leerHoraDecimal() {
  // Opcional para pruebas en consola: window.__horaPruebaArca = 20.5
  if (typeof window !== 'undefined' && typeof window.__horaPruebaArca === 'number') {
    return ((window.__horaPruebaArca % 24) + 24) % 24;
  }
  const ahora = new Date();
  return ahora.getHours() + ahora.getMinutes() / 60;
}

export function obtenerAtmosferaArca(tiempoJuego, cantidadDesbloqueados) {
  const bloque = Math.floor(tiempoJuego / 2);
  if (
    cacheClima.valor
    && cacheClima.ts === bloque
    && cacheClima.desbloqueados === cantidadDesbloqueados
    && typeof window?.__horaPruebaArca !== 'number'
  ) {
    return cacheClima.valor;
  }

  const hora = leerHoraDecimal();
  const hayArcoiris = cantidadDesbloqueados >= 10;
  const hayLluvia = !hayArcoiris;

  // Empieza a oscurecer a las 19:00 (7 PM) hasta noche plena a las 20:30; amanece de 05:30 a 07:00
  let oscuridad = 0;
  if (hora >= 19 && hora < 20.5) {
    oscuridad = (hora - 19) / 1.5;
  } else if (hora >= 20.5 || hora < 5.5) {
    oscuridad = 1;
  } else if (hora >= 5.5 && hora < 7) {
    oscuridad = 1 - (hora - 5.5) / 1.5;
  }
  oscuridad = clamp01(oscuridad);

  // Tono cálido de transición al atardecer (19:00-20:15) y amanecer (05:45-07:00)
  let atardecer = 0;
  if (hora >= 19 && hora <= 20.25) {
    atardecer = Math.sin(((hora - 19) / 1.25) * Math.PI);
  } else if (hora >= 5.75 && hora <= 7) {
    atardecer = Math.sin(((hora - 5.75) / 1.25) * Math.PI);
  }

  // Paleta del cielo visible en tragaluces y Gran Ventanal
  let cieloFondo = hayLluvia ? '#475569' : '#38bdf8';
  let cieloBanda = hayLluvia ? '#64748b' : '#bae6fd';
  let colorHaz = hayLluvia ? 'rgba(186, 214, 240, 0.13)' : 'rgba(254, 240, 170, 0.18)';

  if (oscuridad >= 0.72) {
    cieloFondo = hayLluvia ? '#0f172a' : '#172554';
    cieloBanda = hayLluvia ? '#1e293b' : '#1e3a8a';
    colorHaz = hayLluvia ? 'rgba(148, 163, 184, 0.08)' : 'rgba(147, 197, 253, 0.12)';
  } else if (atardecer > 0.25) {
    cieloFondo = hayLluvia ? '#3f3856' : '#c2593f';
    cieloBanda = hayLluvia ? '#6d5d7a' : '#fb923c';
    colorHaz = 'rgba(251, 168, 96, 0.16)';
  }

  const valor = {
    hora,
    oscuridad,
    atardecer,
    hayLluvia,
    hayArcoiris,
    lamparasIntensidad: clamp01(oscuridad * 1.15 + atardecer * 0.45),
    cieloFondo,
    cieloBanda,
    colorHaz
  };

  cacheClima = { ts: bloque, desbloqueados: cantidadDesbloqueados, valor };
  return valor;
}

function dibujarGotasLluviaVentana(ctx, x, y, w, h, tiempo, cantidad, oscuridad) {
  ctx.fillStyle = oscuridad > 0.6 ? 'rgba(148, 197, 235, 0.45)' : 'rgba(203, 232, 255, 0.65)';
  for (let i = 0; i < cantidad; i++) {
    const rx = x + ((i * 23 + Math.floor(tiempo * 38)) % Math.max(4, w - 3));
    const ry = y + ((i * 17 + Math.floor(tiempo * 118)) % Math.max(4, h - 6));
    ctx.fillRect(rx, ry, 2, 6);
  }
}

export function dibujarVentanasYTragaluces(ctx, estado, atm, viewMinX, viewMaxX) {
  const tragaluces = TRAGALUCES_POR_PISO[estado.pisoActual] || [];

  // 1. Tragaluces con cielo/lluvia/noche real
  for (const tx of tragaluces) {
    if (tx + 36 < viewMinX || tx - 36 > viewMaxX) continue;
    const vx = tx - 20;
    const vy = 17;
    const vw = 40;
    const vh = 20;

    px(ctx, vx, vy, vw, vh, atm.cieloFondo);
    px(ctx, vx, vy, vw, 6, atm.cieloBanda);

    if (atm.hayLluvia) {
      dibujarGotasLluviaVentana(ctx, vx + 1, vy + 1, vw - 2, vh - 2, estado.tiempo, 7, atm.oscuridad);
    } else if (atm.oscuridad > 0.65) {
      // Estrellas discretas por los tragaluces de noche
      const brillo = Math.sin(estado.tiempo * 3 + tx) > 0 ? '#fef9c3' : '#93c5fd';
      px(ctx, vx + 7, vy + 5, 2, 2, brillo);
      px(ctx, vx + 28, vy + 9, 2, 2, '#e0f2fe');
      px(ctx, vx + 17, vy + 13, 1, 1, '#ffffff');
    }
    // Travesaño de madera del tragaluz
    px(ctx, tx - 1, vy, 2, vh, '#3d2210');
  }

  // 2. Llamas vivas en las lámparas de aceite de la pared superior
  const lamparas = LAMPARAS_PARED_POR_PISO[estado.pisoActual] || [];
  for (const lx of lamparas) {
    if (lx + 20 < viewMinX || lx - 20 > viewMaxX) continue;
    const parpadeo = Math.sin(estado.tiempo * 11 + lx) > 0 ? 1 : 0;
    if (atm.lamparasIntensidad > 0.12) {
      px(ctx, lx - 1, 41 - parpadeo, 3, 5 + parpadeo, '#f59e0b');
      px(ctx, lx, 42 - parpadeo, 2, 3, '#fef08a');
    } else {
      // Mecha tenue encendida en el interior del arca
      px(ctx, lx, 44, 2, 2, '#f59e0b');
    }
  }

  // 3. Gran Ventanal del Piso 3
  if (estado.pisoActual === 3) {
    const v = VENTANAL_PISO_3;
    if (v.x + v.w + 16 >= viewMinX && v.x - 16 <= viewMaxX) {
      px(ctx, v.x - 6, v.y - 4, v.w + 12, v.h + 8, '#1f1108');
      px(ctx, v.x - 4, v.y - 2, v.w + 8, v.h + 4, '#7d4f2a');
      px(ctx, v.x, v.y, v.w, v.h, atm.cieloFondo);
      px(ctx, v.x, v.y, v.w, 18, atm.cieloBanda);

      if (atm.hayArcoiris && atm.oscuridad < 0.7) {
        ['#ef4444', '#f97316', '#facc15', '#22c55e', '#3b82f6', '#a855f7'].forEach((col, i) => {
          ctx.strokeStyle = col;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(v.x + v.w / 2, v.y + v.h + 18, 92 - i * 4, Math.PI, 0);
          ctx.stroke();
        });
      } else if (atm.hayLluvia) {
        dibujarGotasLluviaVentana(ctx, v.x + 2, v.y + 2, v.w - 4, v.h - 4, estado.tiempo, 32, atm.oscuridad);
      }

      if (atm.oscuridad > 0.55) {
        // Luna y estrellas en el Gran Ventanal de noche
        const alphaEst = Math.min(1, (atm.oscuridad - 0.55) * 2.2);
        ctx.save();
        ctx.globalAlpha = alphaEst * (atm.hayLluvia ? 0.35 : 0.95);
        px(ctx, v.x + v.w - 52, v.y + 12, 12, 12, '#fef9c3');
        px(ctx, v.x + v.w - 48, v.y + 12, 8, 8, atm.cieloFondo);
        [24, 62, 118, 166, 214, 258].forEach((sx, i) => {
          const sy = v.y + 10 + ((i * 17) % 34);
          px(ctx, v.x + sx, sy, 2, 2, Math.sin(estado.tiempo * 4 + i) > 0 ? '#ffffff' : '#bae6fd');
        });
        ctx.restore();
      }

      // Barrotes de madera del ventanal
      for (let bx = v.x + 84; bx < v.x + v.w; bx += 84) px(ctx, bx, v.y, 4, v.h, '#4a2c16');
      px(ctx, v.x, v.y + 34, v.w, 3, '#4a2c16');

      // Paloma mensajera
      if (estado.palomaEvento.activo) {
        const t = estado.palomaEvento.t;
        const ida = t < 2.2;
        const p = ida ? (t / 2.2) : ((t - 2.2) / 2.2);
        const pxPos = ida ? v.x + v.w / 2 + Math.sin(p * Math.PI) * 70 : v.x + v.w / 2 - Math.sin(p * Math.PI) * 50;
        const pyPos = ida ? v.y + v.h - p * 60 : v.y + 12 + p * 56;
        const wing = Math.sin(estado.tiempo * 22) > 0 ? -4 : 3;
        px(ctx, pxPos - 5, pyPos, 10, 6, '#ffffff');
        px(ctx, pxPos - 8, pyPos + wing, 7, 3, '#e2e8f0');
        px(ctx, pxPos + 2, pyPos + wing, 7, 3, '#e2e8f0');
        if (!ida) px(ctx, pxPos + 4, pyPos + 4, 7, 2, '#22c55e');
      }
    }
  }
}

export function dibujarAtmosferaYIluminacion(ctx, estado, atm, cx, cy, viewW, viewH) {
  const viewMinX = cx - 120;
  const viewMaxX = cx + viewW + 120;

  // 1. Haces de luz entrando desde tragaluces y Gran Ventanal hacia el suelo de madera
  if (cy < 260) {
    ctx.save();
    ctx.fillStyle = atm.colorHaz;

    const tragaluces = TRAGALUCES_POR_PISO[estado.pisoActual] || [];
    for (const tx of tragaluces) {
      if (tx + 90 < viewMinX || tx - 90 > viewMaxX) continue;
      ctx.beginPath();
      ctx.moveTo(tx - 18, 38);
      ctx.lineTo(tx + 18, 38);
      ctx.lineTo(tx + 54, 178);
      ctx.lineTo(tx - 34, 178);
      ctx.closePath();
      ctx.fill();
    }

    if (estado.pisoActual === 3) {
      const v = VENTANAL_PISO_3;
      if (v.x + v.w + 80 >= viewMinX && v.x - 80 <= viewMaxX) {
        ctx.beginPath();
        ctx.moveTo(v.x + 12, v.y + v.h);
        ctx.lineTo(v.x + v.w - 12, v.y + v.h);
        ctx.lineTo(v.x + v.w + 48, v.y + v.h + 150);
        ctx.lineTo(v.x - 48, v.y + v.h + 150);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // 2. Oscurecimiento ambiental progresivo (tarde -> noche) solo sobre el viewport visible
  if (atm.oscuridad > 0.02 || atm.atardecer > 0.05) {
    const r = Math.round(14 + atm.atardecer * 36);
    const g = Math.round(16 + atm.atardecer * 12);
    const b = Math.round(42 - atm.atardecer * 14);
    const alpha = Math.min(0.42, atm.oscuridad * 0.36 + atm.atardecer * 0.14);
    ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
    ctx.fillRect(cx, cy, viewW, viewH);
  }

  // 3. Halos cálidos de lámparas de aceite (pre-renderizados, costo mínimo en móvil)
  if (atm.lamparasIntensidad > 0.08) {
    const halo = obtenerSpriteHaloCalido();
    const pulso = 1 + Math.sin(estado.tiempo * 7) * 0.04;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = atm.lamparasIntensidad * 0.72;

    const lamparas = LAMPARAS_PARED_POR_PISO[estado.pisoActual] || [];
    for (const lx of lamparas) {
      if (lx + 90 < viewMinX || lx - 90 > viewMaxX || cy > 210) continue;
      const rad = Math.round(86 * pulso);
      ctx.drawImage(halo, lx - rad, 46 - rad, rad * 2, rad * 2);
    }

    if (estado.pisoActual === 3) {
      HABITACIONES_PISO_3.forEach((hab) => {
        const mx = hab.mesaNoche.x + 15;
        const my = hab.mesaNoche.y + 4;
        if (mx + 90 < viewMinX || mx - 90 > viewMaxX) return;
        const rad = Math.round(78 * pulso);
        ctx.drawImage(halo, mx - rad, my - rad, rad * 2, rad * 2);
      });
    }
    ctx.restore();
  }
}