// src/juego/sprites/pisos.js
import { LISTA_ANIMALES } from '../../utilidades/animalitos';
import { WORLD_W, WORLD_H, ESCALERAS_POR_PISO, HABITACIONES_PISO_3, obtenerCorralAnimal } from '../mapaArca';
import { crearOffscreen, px } from './canvas';

// Posiciones fijas de tragaluces (evitan escaleras y el Gran Ventanal)
export const TRAGALUCES_POR_PISO = {
  1: [190, 470, 760, 1120, 1410, 1700],
  2: [190, 640, 880, 1120, 1600, 1760],
  3: [1380, 1690]
};

// Lámparas de aceite de barro sobre ménsulas de madera en la pared superior
export const LAMPARAS_PARED_POR_PISO = {
  1: [330, 615, 1030, 1265, 1555],
  2: [310, 760, 1000, 1260, 1680],
  3: [150, 960, 1220, 1535]
};

function dibujarTablonMadera(g, x, y, w, h, base, luz, sombra, brea, hash) {
  px(g, x, y, w, h, base);
  // Bisel superior cálido (luz natural en canto del tablón)
  px(g, x + 1, y + 1, w - 2, 1, luz);
  // Vetas orgánicas de madera resinosa
  const v1 = 10 + (hash % 24);
  const v2 = 34 + ((hash * 7) % 36);
  px(g, x + v1, y + 4, 24 + (hash % 18), 1, sombra);
  px(g, x + v2, y + 10, 18 + (hash % 22), 1, sombra);
  // Nudo ocasional de madera
  if (hash % 5 === 0) {
    const nx = x + 18 + ((hash * 11) % (w - 36));
    px(g, nx, y + 6, 5, 3, sombra);
    px(g, nx + 1, y + 7, 3, 1, brea);
  }
  // Junta sellada con brea (sin metal)
  px(g, x, y, w, 1, brea);
  px(g, x, y, 1, h, brea);
  // Tarugos/espigas de madera en los extremos del tablón
  px(g, x + 4, y + 4, 2, 2, sombra);
  px(g, x + 4, y + 11, 2, 2, sombra);
  px(g, x + w - 6, y + 4, 2, 2, sombra);
  px(g, x + w - 6, y + 11, 2, 2, sombra);
}

function dibujarPasilloMadera(g, x, y, w, h, colorBase, colorBorde, colorLuz) {
  px(g, x, y, w, h, colorBase);
  px(g, x, y, w, 2, colorBorde);
  px(g, x, y + h - 2, w, 2, colorBorde);
  px(g, x, y + 2, w, 1, colorLuz);
  // Entablado transversal sutil para distinguir el corredor
  const paso = w > h ? 32 : 24;
  if (w > h) {
    for (let tx = x + paso; tx < x + w; tx += paso) {
      px(g, tx, y + 2, 1, h - 4, 'rgba(42, 22, 10, 0.28)');
    }
  } else {
    for (let ty = y + paso; ty < y + h; ty += paso) {
      px(g, x + 2, ty, w - 4, 1, 'rgba(42, 22, 10, 0.28)');
    }
  }
}

export function preRenderizarPiso(numPiso) {
  const { canvas: c, ctx: g } = crearOffscreen(WORLD_W, WORLD_H);

  const paletasPiso = {
    1: {
      tonos: ['#694327', '#613d23', '#70492b', '#5c381f'],
      luz: 'rgba(255, 220, 175, 0.11)',
      sombra: 'rgba(34, 16, 6, 0.24)',
      brea: '#381f0f',
      camino: '#875c39',
      caminoBorde: '#4d2e18',
      caminoLuz: 'rgba(255, 226, 184, 0.16)'
    },
    2: {
      tonos: ['#7b5233', '#734b2e', '#825838', '#6c4529'],
      luz: 'rgba(255, 226, 184, 0.12)',
      sombra: 'rgba(38, 18, 7, 0.22)',
      brea: '#402412',
      camino: '#996d46',
      caminoBorde: '#59361c',
      caminoLuz: 'rgba(255, 232, 196, 0.18)'
    },
    3: {
      tonos: ['#8f633f', '#855b38', '#966944', '#7d5433'],
      luz: 'rgba(255, 234, 200, 0.14)',
      sombra: 'rgba(42, 21, 9, 0.20)',
      brea: '#4a2b16',
      camino: '#ad7f55',
      caminoBorde: '#633d20',
      caminoLuz: 'rgba(255, 238, 208, 0.2)'
    }
  };
  const pal = paletasPiso[numPiso] || paletasPiso[1];

  // 1. Tablones base de madera resinosa
  for (let y = 72; y < WORLD_H - 28; y += 16) {
    const fila = Math.floor(y / 16);
    const offset = (fila % 2) * 48;
    for (let x = 28 - offset; x < WORLD_W - 28; x += 96) {
      const hash = Math.abs(fila * 37 + x * 13);
      dibujarTablonMadera(g, x, y, 96, 16, pal.tonos[hash % pal.tonos.length], pal.luz, pal.sombra, pal.brea, hash);
    }
  }

  // 2. Corredores de madera ensamblada
  dibujarPasilloMadera(g, 64, 124, WORLD_W - 128, 52, pal.camino, pal.caminoBorde, pal.caminoLuz);
  dibujarPasilloMadera(g, 64, 394, WORLD_W - 128, 72, pal.camino, pal.caminoBorde, pal.caminoLuz);
  dibujarPasilloMadera(g, 64, 688, WORLD_W - 128, 52, pal.camino, pal.caminoBorde, pal.caminoLuz);
  if (numPiso !== 3) {
    dibujarPasilloMadera(g, 896, 124, 88, 616, pal.camino, pal.caminoBorde, pal.caminoLuz);
  } else {
    dibujarPasilloMadera(g, 1110, 124, 126, 616, pal.camino, pal.caminoBorde, pal.caminoLuz);
  }

  // Tapetes tejidos bajo las escaleras
  ESCALERAS_POR_PISO[numPiso].forEach((esc) => {
    px(g, esc.x - 8, esc.y + esc.h + 2, esc.w + 16, 20, '#6e1919');
    px(g, esc.x - 4, esc.y + esc.h + 5, esc.w + 8, 14, '#a62626');
    px(g, esc.x, esc.y + esc.h + 7, esc.w, 10, '#e5a93c');
  });

  // 3. Muros perimetrales y vigas de madera maciza ensambladas con tarugos
  px(g, 0, 0, WORLD_W, 74, '#362012');
  for (let wy = 14; wy < 68; wy += 18) {
    px(g, 0, wy, WORLD_W, 1, '#26140a');
    px(g, 0, wy + 1, WORLD_W, 1, 'rgba(255, 214, 165, 0.06)');
  }
  px(g, 0, 68, WORLD_W, 6, '#1f1108');
  // Sombra ambiental suave proyectada por el muro norte sobre el suelo
  px(g, 36, 74, WORLD_W - 72, 6, 'rgba(18, 9, 4, 0.28)');
  px(g, 36, 80, WORLD_W - 72, 4, 'rgba(18, 9, 4, 0.12)');

  for (let x = 36; x < WORLD_W; x += 112) {
    px(g, x, 0, 18, 72, '#211209');
    px(g, x + 2, 0, 14, 70, '#59361d');
    px(g, x + 3, 0, 3, 70, '#734829');
    // Tarugos de ensamble en cada viga vertical
    px(g, x + 7, 10, 3, 3, '#2d180b');
    px(g, x + 7, 56, 3, 3, '#2d180b');
  }

  // Costados y borde inferior del casco
  px(g, 0, 0, 36, WORLD_H, '#2b190d');
  px(g, 30, 74, 6, WORLD_H - 102, '#422614');
  px(g, WORLD_W - 36, 0, 36, WORLD_H, '#2b190d');
  px(g, WORLD_W - 36, 74, 6, WORLD_H - 102, '#422614');
  px(g, 0, WORLD_H - 28, WORLD_W, 28, '#211209');
  px(g, 36, WORLD_H - 28, WORLD_W - 72, 4, '#3d2413');

  // 4. Marcos de madera de los tragaluces (el cielo/lluvia/noche se dibuja dinámico en atmosferaArca.js)
  (TRAGALUCES_POR_PISO[numPiso] || []).forEach((tx) => {
    px(g, tx - 26, 12, 52, 30, '#1f1108');
    px(g, tx - 24, 14, 48, 26, '#6b4223');
    px(g, tx - 22, 15, 44, 2, '#8c5830');
  });

  // 5. Ménsulas de madera y lámparas de aceite de barro cocido en pared superior
  (LAMPARAS_PARED_POR_PISO[numPiso] || []).forEach((lx) => {
    // Repisa de madera tallada
    px(g, lx - 8, 52, 16, 5, '#1f1108');
    px(g, lx - 7, 53, 14, 3, '#784824');
    px(g, lx - 3, 57, 6, 6, '#3d2210');
    // Vasija de lámpara de aceite en terracota
    px(g, lx - 6, 46, 12, 6, '#261209');
    px(g, lx - 5, 47, 10, 4, '#b8562d');
    px(g, lx - 3, 47, 4, 2, '#e0895c');
    px(g, lx + 4, 48, 3, 2, '#9c4524');
  });

  // 6. Corrales con cama de paja trenzada y sombra interior
  LISTA_ANIMALES.filter((a) => a.piso === numPiso).forEach((a) => {
    const r = obtenerCorralAnimal(a);
    px(g, r.x + 2, r.y + 4, r.w - 4, r.h - 4, 'rgba(24, 12, 5, 0.25)');
    px(g, r.x + 6, r.y + 6, r.w - 12, r.h - 12, '#a37c3e');
    px(g, r.x + 10, r.y + 10, r.w - 20, r.h - 20, '#b58d4b');
    for (let i = 0; i < 42; i++) {
      const bx = r.x + 14 + ((i * 43 + a.corralIdx * 17) % (r.w - 32));
      const by = r.y + 14 + ((i * 29 + a.corralIdx * 11) % (r.h - 28));
      px(g, bx, by, 8, 2, i % 3 === 0 ? '#ebd07c' : (i % 3 === 1 ? '#d4ad55' : '#8c6529'));
    }
  });

  // 7. Suelos y alfombras tejidas del Piso 3
  if (numPiso === 3) {
    HABITACIONES_PISO_3.forEach((hab) => {
      px(g, hab.x + 10, hab.y + 10, hab.w - 20, hab.h - 20, '#a3774e');
      px(g, hab.x + 12, hab.y + 14, hab.w - 24, 5, 'rgba(24, 12, 5, 0.2)');
      px(g, hab.x + 42, hab.y + 62, hab.w - 84, hab.h - 104, hab.alfombra);
      px(g, hab.x + 48, hab.y + 68, hab.w - 96, hab.h - 116, hab.bordeManta);
      px(g, hab.x + 52, hab.y + 72, hab.w - 104, hab.h - 124, hab.alfombra);
    });
    px(g, 416, 286, 320, 200, '#78350f');
    px(g, 424, 294, 304, 184, '#b45309');
    px(g, 432, 302, 288, 168, '#92400e');
    px(g, 490, 546, 172, 100, '#1e3a5f');
    px(g, 496, 552, 160, 88, '#d49a35');
    px(g, 500, 556, 152, 80, '#1e3a5f');
  }

  return c;
}