// src/juego/tamagotchi/catalogoTamagotchi.js
export const DIAS_DESCANSO_ABANDONO = 7;
export const HORAS_ABANDONO_EN_CERO = 72; // 3 días con hambre/sed/alegría en 0
export const COSTO_ACORTAR_HOJAS = 15;    // 15 🌿 reducen 2 días de descanso
export const DIAS_REDUCIDOS_POR_CANJE = 2;

export const RASGOS_PERSONALIDAD = [
  { id: 'carinoso', nombre: 'Cariñoso', frase: 'Le encanta acurrucarse cuando le hablas suave.' },
  { id: 'curioso', nombre: 'Curioso', frase: 'Siempre asoma la nariz hacia la ventana del Arca.' },
  { id: 'dormilon', nombre: 'Dormilón', frase: 'Disfruta las siestas largas cuando llueve afuera.' },
  { id: 'jugueton', nombre: 'Juguetón', frase: 'No suelta su pelota de cuerda trenzada.' }
];

export const NIVELES_VINCULO = [
  { nivel: 1, xpMin: 0,   titulo: 'Recién llegados', premio: 'Cuidados básicos' },
  { nivel: 2, xpMin: 60,  titulo: 'Buenos amigos',   premio: 'Desbloquea Flauta de madera 🎶' },
  { nivel: 3, xpMin: 150, titulo: 'Gran confianza',  premio: 'Manta tejida y rincón más acogedor' },
  { nivel: 4, xpMin: 280, titulo: 'Inseparables',    premio: 'Truco especial 🤸 y Tesoro diario 🌿' },
  { nivel: 5, xpMin: 460, titulo: 'Corazón del Arca', premio: 'Abrazo cercano y corona natural 🌸' }
];

export const REGALOS_META_MENSUAL = [
  { id: 'tapete_tejido', icono: '🧶', nombre: 'Tapete tejido artesanal', desc: 'Decora el suelo del rincón con colores cálidos.' },
  { id: 'lampara_barro', icono: '🪔', nombre: 'Lámpara de barro tallado', desc: 'Ilumina el rincón con una llama dorada suave.' },
  { id: 'jarron_olivo',  icono: '🌿', nombre: 'Ánfora con ramas de olivo', desc: 'Aromatiza el espacio junto a la ventana.' },
  { id: 'pelota_cuerda', icono: '🪢', nombre: 'Pelota de cuerda trenzada', desc: 'Su juguete favorito siempre listo en el rincón.' },
  { id: 'corona_flores', icono: '🌸', nombre: 'Corona de flores silvestres', desc: 'Recuerdo natural por tu constancia mensual.' }
];

export const ESCENARIO_TAMAGOTCHI = {
  ancho: 960,
  alto: 540,
  fondoUrl: '/sprites/tamagotchi/fondo_arca.png?v=3',
  layoutActivo: 'cuadrada',
  climaDebug: null,
  nivelAgua: 100,
  nivelComida: 100,
  comidaEsManjar: false,
  especieActivaId: 'pandas',
  asustadoTormenta: false,
  desordenPiso: [],
  usarSpriteAgua: false,
  propsDesorden: { url: '/sprites/tamagotchi/props/desorden.png?v=2', cols: 2, rows: 1 },
  propsAgua: { url: '/sprites/tamagotchi/props/agua_bebedero.png', cols: 4, rows: 1 },
  propsAlimentos: { url: '/sprites/tamagotchi/props/alimentos.png?v=2', cols: 4, rows: 1 },
  propsRegalos: { url: '/sprites/tamagotchi/props/regalos.png?v=2', cols: 4, rows: 1 },
  alimentoColPorEspecie: { pandas: 0, koalas: 1, default: 2, manjar: 3 },
  regaloCol: { jarron_olivo: 0, pelota_cuerda: 1, pelota_roja: 1, lampara_barro: 2, pelota_azul: 3 },
  layouts: {
    cuadrada: {
      ventana: { tipo: 'rect', x: 422, y: 174, w: 116, h: 94 },
      lampara: { llamaX: 604, llamaY: 196, propX: 632, propY: 204, propW: 64, propH: 48 },
      areaCaminable: { minX: 235, maxX: 760, minY: 388, maxY: 492 },
      aguaPoligono: [
        [42, 412],
        [107, 388],
        [144, 392],
        [86, 421]
      ],
      aguaSpritePos: { x: 94, y: 404, w: 138, h: 138 },
      tinaAgua: { cx: 288, cy: 317, rx: 58, ry: 11 },
      tinaRecorteY: 332,
      comidaClip: null,
      estaciones: {
        centro: { x: 480, y: 432, facing: 1 },
        comer:  { x: 182, y: 478, facing: -1, escala: 0.88, propX: 78, propY: 482, propW: 108, propH: 108, propRot: 0, propFlipX: false, hitbox: { x: 16, y: 456, w: 124, h: 56 } },
        beber:  { x: 159, y: 398, facing: -1, escala: 0.67, hitbox: { x: 18, y: 376, w: 140, h: 74 } },
        banar:  { x: 288, y: 348, facing: 1, escala: 0.94, entrada: { x: 394, y: 406 }, hitbox: { x: 218, y: 268, w: 146, h: 108 } },
        dormir: { x: 702, y: 358, facing: 1, escala: 0.90, hitbox: { x: 595, y: 300, w: 205, h: 102 } }
      },
      regalosPos: {
        jarron_olivo:  { x: 378, y: 336, w: 68, h: 82 },
        pelota_cuerda: { x: 386, y: 458, w: 48, h: 48 }
      }
    },
    arco: {
      ventana: { tipo: 'arco', x: 394, y: 64, w: 174, h: 154 },
      lampara: { llamaX: 590, llamaY: 244, propX: 590, propY: 256, propW: 54, propH: 42 },
      areaCaminable: { minX: 280, maxX: 670, minY: 396, maxY: 492 },
      estaciones: {
        centro: { x: 480, y: 428, facing: 1 },
        comer:  { x: 258, y: 416, facing: -1, propX: 142, propY: 365, propW: 118, propH: 102, hitbox: { x: 70, y: 305, w: 155, h: 135 } },
        beber:  { x: 310, y: 452, facing: -1, escala: 1.06, hitbox: { x: 185, y: 390, w: 118, h: 95 } },
        banar:  { x: 286, y: 302, facing: 1, escala: 0.90, hitbox: { x: 222, y: 242, w: 128, h: 96 } },
        dormir: { x: 696, y: 356, facing: 1, escala: 0.88, hitbox: { x: 604, y: 255, w: 182, h: 128 } }
      },
      regalosPos: {
        jarron_olivo:  { x: 362, y: 332, w: 64, h: 78 },
        pelota_cuerda: { x: 868, y: 428, w: 50, h: 50 }
      }
    }
  }
};

export function obtenerLayoutEscenario() {
  return ESCENARIO_TAMAGOTCHI.layouts[ESCENARIO_TAMAGOTCHI.layoutActivo]
    || ESCENARIO_TAMAGOTCHI.layouts.cuadrada;
}

export const CATALOGO_SPRITES_TAMAGOTCHI = {
  pandas: {
    alimentoLabel: 'Bambú',
    manjarLabel: 'Bambú con miel',
    alimentoCol: 0,
    hojas: {
      base:    { url: '/sprites/tamagotchi/pandas/base.png', cols: 4, rows: 4 },
      caminar: { url: '/sprites/tamagotchi/pandas/caminar.png', cols: 4, rows: 2 },
      beber:   { url: '/sprites/tamagotchi/pandas/beber.png', cols: 4, rows: 4 },
      sucio:   { url: '/sprites/tamagotchi/pandas/sucio.png', cols: 4, rows: 4 },
      bano:    { url: '/sprites/tamagotchi/pandas/banar_arropar.png', cols: 4, rows: 2 },
      talento: { url: '/sprites/tamagotchi/pandas/musica_truco.png', cols: 4, rows: 2 },
      vinculo: { url: '/sprites/tamagotchi/pandas/vinculo_nv4_nv5.png', cols: 4, rows: 2 }
    },
    acciones: {
      idle:    { hoja: 'base',    fila: 0, vel: 0.40 },
      feliz:   { hoja: 'base',    fila: 3, vel: 0.36 },
      comer:   { hoja: 'base',    fila: 1, vel: 0.34 },
      jugar:   { hoja: 'base',    fila: 3, vel: 0.34 },
      triste:  { hoja: 'sucio',   fila: 0, frames: 16, vel: 0.34 },
      dormir:  { hoja: 'base',    fila: 2, vel: 0.52 },
      caminar: { hoja: 'caminar', fila: 0, vel: 0.16 },
      correr:  { hoja: 'caminar', fila: 1, vel: 0.13 },
      sucio:   { hoja: 'sucio',   fila: 0, frames: 16, vel: 0.34 },
      beber:   { hoja: 'beber',   fila: 0, frames: 16, loopInicio: 4, loopFin: 10, facingBase: -1, vel: 0.26 },
      banar:   { hoja: 'bano',    fila: 0, vel: 0.30 },
      arropar: { hoja: 'bano',    fila: 1, vel: 0.36 },
      musica:  { hoja: 'talento', fila: 0, vel: 0.36 },
      truco:   { hoja: 'talento', fila: 1, vel: 0.32 },
      tesoro:  { hoja: 'vinculo', fila: 0, vel: 0.38 },
      abrazo:  { hoja: 'vinculo', fila: 1, vel: 0.62 }
    }
  }
};

export function obtenerNivelPorXp(xp = 0) {
  let actual = NIVELES_VINCULO[0];
  for (const n of NIVELES_VINCULO) {
    if (xp >= n.xpMin) actual = n;
  }
  const idx = NIVELES_VINCULO.indexOf(actual);
  const siguiente = NIVELES_VINCULO[idx + 1] || null;
  const progresoPct = siguiente
    ? Math.min(100, Math.round(((xp - actual.xpMin) / (siguiente.xpMin - actual.xpMin)) * 100))
    : 100;
  return { ...actual, siguiente, progresoPct };
}

export function obtenerConfigTamagotchi(especieId) {
  return CATALOGO_SPRITES_TAMAGOTCHI[especieId] || null;
}