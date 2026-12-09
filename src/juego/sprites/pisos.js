import { LISTA_ANIMALES } from '../../utilidades/animalitos';
import { WORLD_W, WORLD_H, ESCALERAS_POR_PISO, HABITACIONES_PISO_3, obtenerCorralAnimal } from '../mapaArca';
import { crearOffscreen, px } from './canvas';

export function preRenderizarPiso(numPiso) {
  const { canvas: c, ctx: g } = crearOffscreen(WORLD_W, WORLD_H);
  const paletasPiso = {
    1: ['#6e482c', '#664127', '#754e30', '#613d24'],
    2: ['#805636', '#784f31', '#875c3a', '#704a2e'],
    3: ['#946843', '#8a603c', '#9c6f49', '#825937']
  };
  const tonos = paletasPiso[numPiso];

  for (let y = 72; y < WORLD_H - 28; y += 16) {
    const fila = Math.floor(y / 16);
    const offset = (fila % 2) * 48;
    for (let x = 28 - offset; x < WORLD_W - 28; x += 96) {
      const hash = Math.abs((fila * 37 + x * 13) % tonos.length);
      px(g, x, y, 96, 16, tonos[hash]);
      px(g, x + 8, y + 4, 42, 1, 'rgba(35,16,6,0.18)');
      px(g, x, y, 96, 1, '#422714');
      px(g, x, y, 1, 16, '#422714');
      px(g, x + 3, y + 3, 2, 2, '#331d0e');
    }
  }

  const colorCamino = numPiso === 3 ? '#b3855b' : (numPiso === 2 ? '#9c7049' : '#8a5f3c');
  px(g, 64, 124, WORLD_W - 128, 52, colorCamino);
  px(g, 64, 394, WORLD_W - 128, 72, colorCamino);
  px(g, 64, 688, WORLD_W - 128, 52, colorCamino);
  if (numPiso !== 3) {
    px(g, 896, 124, 88, 616, colorCamino);
  } else {
    px(g, 1110, 124, 126, 616, colorCamino);
  }

  ESCALERAS_POR_PISO[numPiso].forEach((esc) => {
    px(g, esc.x - 8, esc.y + esc.h + 2, esc.w + 16, 20, '#7f1d1d');
    px(g, esc.x - 4, esc.y + esc.h + 5, esc.w + 8, 14, '#b91c1c');
    px(g, esc.x, esc.y + esc.h + 7, esc.w, 10, '#f59e0b');
  });

  px(g, 0, 0, WORLD_W, 74, '#362012');
  px(g, 0, 68, WORLD_W, 6, '#1f1108');
  for (let x = 36; x < WORLD_W; x += 112) {
    px(g, x, 0, 16, 72, '#211209');
    px(g, x + 2, 0, 12, 70, '#57351d');
  }
  px(g, 0, 0, 36, WORLD_H, '#2b190d');
  px(g, WORLD_W - 36, 0, 36, WORLD_H, '#2b190d');
  px(g, 0, WORLD_H - 28, WORLD_W, 28, '#211209');

  const tragaluces = numPiso === 3 ? [1380, 1690] : [190, 470, 760, 1120, 1410, 1700];
  tragaluces.forEach((tx) => {
    px(g, tx - 24, 14, 48, 26, '#1f1108');
    px(g, tx - 18, 18, 36, 18, '#38bdf8');
    px(g, tx - 18, 18, 36, 6, '#e0f2fe');
  });

  LISTA_ANIMALES.filter((a) => a.piso === numPiso).forEach((a) => {
    const r = obtenerCorralAnimal(a);
    px(g, r.x + 5, r.y + 5, r.w - 10, r.h - 10, '#a67f41');
    px(g, r.x + 10, r.y + 10, r.w - 20, r.h - 20, '#b8904d');
    for (let i = 0; i < 34; i++) {
      const bx = r.x + 14 + ((i * 43) % (r.w - 32));
      const by = r.y + 14 + ((i * 29) % (r.h - 28));
      px(g, bx, by, 8, 2, i % 2 === 0 ? '#e6c46a' : '#8f692e');
    }
  });

  if (numPiso === 3) {
    HABITACIONES_PISO_3.forEach((hab) => {
      px(g, hab.x + 10, hab.y + 10, hab.w - 20, hab.h - 20, '#a87c52');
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
