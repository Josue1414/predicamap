// src/utilidades/animalitos.js
export const FONDOS_PISOS_PNG = {
  1: null, // Ej: '/sprites/fondos/arca_piso1.png' (1920x840)
  2: null,
  3: null
};

export const SPRITES_LUPISLUPIS = {
  cols: 4,
  rows: 2,
  escala: 1.45,
  offsetY: 6,
  acciones: {
    caminar: '/sprites/lupislupis/caminar.png',
    caminarEspalda: '/sprites/lupislupis/caminarEspalda.png',
    orejas: '/sprites/lupislupis/orejas.png',
    limpiarse: '/sprites/lupislupis/limpiarse.png',
    comer: '/sprites/lupislupis/comer.png',
    beber: '/sprites/lupislupis/beber.png',
    jugar: '/sprites/lupislupis/jugar.png',
    acariciando: '/sprites/lupislupis/acariciando.png',
    durmiendo: '/sprites/lupislupis/durmiendo.png'
  }
};

export const SPRITES_FAMILIA = {
  esposa_noe: {
    cols: 4,
    rows: 2,
    escala: 1.85,
    offsetY: 6,
    acciones: {
      caminar: '/sprites/noe/esposa/caminando.png',
      espalda: '/sprites/noe/esposa/espalda.png',
      heno: '/sprites/noe/esposa/heno.png',
      balde: '/sprites/noe/esposa/balde.png',
      comiendo: '/sprites/noe/esposa/comiendo.png',
      acariciar: '/sprites/noe/esposa/acariciando.png',
      dormir: '/sprites/noe/esposa/durmiendo.png',
      hablar: '/sprites/noe/esposa/hablando.png',
      saludar: '/sprites/noe/esposa/saludando.png'
    }
  },
  sem: {
    cols: 4,
    rows: 2,
    escala: 1.85,
    offsetY: 6,
    acciones: {
      caminar: '/sprites/sem/caminar.png',
      espalda: '/sprites/sem/espalda.png',
      heno: '/sprites/sem/heno.png',
      balde: '/sprites/sem/balde.png',
      comiendo: '/sprites/sem/comiendo.png',
      acariciar: '/sprites/sem/acariciando.png',
      dormir: '/sprites/sem/dormir.png',
      hablar: '/sprites/sem/hablando.png',
      saludar: '/sprites/sem/saludar.png'
    }
  },
  cam: {
    cols: 4,
    rows: 2,
    escala: 1.85,
    offsetY: 6,
    acciones: {
      caminar: '/sprites/cam/caminando.png',
      espalda: '/sprites/cam/espalda.png',
      heno: '/sprites/cam/heno.png',
      balde: '/sprites/cam/balde.png',
      comiendo: '/sprites/cam/comer.png',
      acariciar: '/sprites/cam/acariciando.png',
      dormir: '/sprites/cam/dormir.png',
      hablar: '/sprites/cam/hablando.png',
      saludar: '/sprites/cam/saludar.png'
    }
  }
};

export const SPRITES_NOE = {
  cols: 4,
  rows: 2,
  escala: 1.9,
  offsetY: 6,
  acciones: {
    caminar: '/sprites/noe/caminar.png',
    espalda: '/sprites/noe/espalda.png',
    heno: '/sprites/noe/heno.png',
    balde: '/sprites/noe/balde.png',
    comiendo: '/sprites/noe/comiendo.png',
    acariciar: '/sprites/noe/acariciando.png',
    dormir: '/sprites/noe/dormir.png',
    hablar: '/sprites/noe/hablando.png',
    saludar: '/sprites/noe/saludar.png'
  }
};

const cfgBase = (escala = 1.6, offsetY = 4) => ({
  tipo: 'acciones_4x2', cols: 4, rows: 2, flipX: true, escala, offsetY, M: {}, F: {}
});

const accionesPNGAnimal = (carpeta, genero) => ({
  caminar: `/sprites/${carpeta}/${genero}/caminar.png`,
  comer: `/sprites/${carpeta}/${genero}/comer.png`,
  dormir: `/sprites/${carpeta}/${genero}/dormir.png`,
  acariciar: `/sprites/${carpeta}/${genero}/acariciar.png`,
  jugar: `/sprites/${carpeta}/${genero}/jugar.png`,
  beber: `/sprites/${carpeta}/${genero}/beber.png`,
  idle: `/sprites/${carpeta}/${genero}/idle.png`
});

const cfgSpritesGenero = (carpeta, escala, offsetY = 4) => ({
  ...cfgBase(escala, offsetY),
  M: accionesPNGAnimal(carpeta, 'macho'),
  F: accionesPNGAnimal(carpeta, 'hembra')
});

export const LISTA_ANIMALES = [
  // --- PISO 1: CUBIERTA INFERIOR (12 CORRALES) ---
  {
    id: 'leones', piso: 1, corralIdx: 0, nombre: 'Leones', icono: '🦁', emoji: '🦁', comida: 'frutas',
    meta: 'Mes 1 completado', descripcion: 'El león de melena frondosa y la leona caminan en paz por su corral.',
    curioso: 'Dato curioso: Los leones son los únicos felinos que viven en grupos familiares muy unidos.',
    sprites: cfgBase(2.2, 8)
  },
  {
    id: 'elefantes', piso: 1, corralIdx: 1, nombre: 'Elefantes', icono: '🐘', emoji: '🐘', comida: 'heno',
    meta: 'Mes 2 completado', descripcion: 'Balancean sus trompas con calma mientras se acercan a comer heno dulce.',
    curioso: 'Dato curioso: La trompa del elefante tiene más de 40,000 músculos y puede recoger una sola brizna de paja.',
    sprites: cfgSpritesGenero('elefante', 2.4, 8)
  },
  {
    id: 'jirafas', piso: 1, corralIdx: 2, nombre: 'Jirafas', icono: '🦒', emoji: '🦒', comida: 'hojas',
    meta: 'Mes 3 completado', descripcion: 'Sus cuellos moteados destacan sobre el comedero lleno de hojas de acacia.',
    curioso: 'Dato curioso: Cada jirafa tiene un patrón de manchas único, igual que las huellas dactilares.',
    sprites: cfgBase(2.4, 4)
  },
  {
    id: 'rinocerontes', piso: 1, corralIdx: 3, nombre: 'Rinocerontes', icono: '🦏', emoji: '🦏', comida: 'frutas',
    meta: 'Mes 4 completado', descripcion: 'Robustos y tranquilos, disfrutan manzanas frescas y pasto suave.',
    curioso: 'Dato curioso: A pesar de su gran tamaño, tienen un oído y olfato extraordinariamente finos.',
    sprites: cfgBase(2.3, 8)
  },
  {
    id: 'osos', piso: 1, corralIdx: 4, nombre: 'Osos Pardos', icono: '🐻', emoji: '🐻', comida: 'frutas',
    meta: 'Mes 5 completado', descripcion: 'Gorditos y esponjosos, buscan bayas dulces y manzanas en su comedero.',
    curioso: 'Dato curioso: Los osos pueden detectar el aroma de la fruta madura a varios kilómetros.',
    sprites: cfgBase(2.2, 8)
  },
  {
    id: 'ciervos', piso: 1, corralIdx: 5, nombre: 'Ciervos', icono: '🦌', emoji: '🦌', comida: 'hojas',
    meta: 'Mes 6 completado', descripcion: 'El ciervo con su cornamenta y la cierva pasean suavemente sobre la paja.',
    curioso: 'Dato curioso: Los ciervos machos renuevan sus astas cada año de forma natural.',
    sprites: cfgBase(1.9, 6)
  },
  {
    id: 'pandas', piso: 1, corralIdx: 6, nombre: 'Pandas Gigantes', icono: '🐼', emoji: '🐼', comida: 'hojas',
    meta: 'Mes 7 completado', descripcion: 'Redonditos y juguetones, trotan felices hacia los brotes verdes de bambú.',
    curioso: 'Dato curioso: Tienen un "falso pulgar" en la muñeca diseñado para sujetar el bambú.',
    sprites: {
      tipo: 'acciones_4x2',
      cols: 4,
      rows: 2,
      flipX: true,
      escala: 2.0,
      offsetY: 6,
      M: {
        caminar: '/sprites/panda/macho/caminar.png',
        comer: '/sprites/panda/macho/comer.png',
        dormir: '/sprites/panda/macho/dormir.png',
        acariciar: '/sprites/panda/macho/acariciar.png',
        jugar: '/sprites/panda/macho/jugar.png',
        beber: '/sprites/panda/macho/beber.png',
        idle: '/sprites/panda/macho/idle.png'
      },
      F: {}
    }
  },
  {
    id: 'ovejas', piso: 1, corralIdx: 7, nombre: 'Ovejas Lanudas', icono: '🐑', emoji: '🐑', comida: 'heno',
    meta: 'Mes 8 completado', descripcion: 'Con lana esponjosa y suave, se acercan juntas a comer heno dorado.',
    curioso: 'Dato curioso: Las ovejas pueden recordar hasta 50 rostros distintos durante años.',
    sprites: cfgBase(1.8, 6)
  },
  {
    id: 'caballos', piso: 1, corralIdx: 8, nombre: 'Caballos', icono: '🐎', emoji: '🐎', comida: 'heno',
    meta: 'Mes 17 completado', descripcion: 'Nobles y serenos, trotan suavemente hacia su ración de heno dorado.',
    curioso: 'Dato curioso: Los caballos pueden dormir tanto de pie como acostados y tienen casi 350° de visión.',
    sprites: cfgBase(2.1, 6)
  },
  {
    id: 'camellos', piso: 1, corralIdx: 9, nombre: 'Camellos', icono: '🐪', emoji: '🐪', comida: 'heno',
    meta: 'Mes 18 completado', descripcion: 'De paso calmado y pestañas largas, disfrutan el descanso en su corral.',
    curioso: 'Dato curioso: Sus jorobas almacenan reserva energética que les permite resistir largas travesías.',
    sprites: cfgBase(2.2, 6)
  },
  {
    id: 'cebras', piso: 1, corralIdx: 10, nombre: 'Cebras', icono: '🦓', emoji: '🦓', comida: 'heno',
    meta: 'Mes 19 completado', descripcion: 'Con rayas únicas en cada costado, conviven en completa armonía.',
    curioso: 'Dato curioso: Ninguna cebra tiene el mismo patrón de rayas que otra.',
    sprites: cfgBase(2.0, 6)
  },
  {
    id: 'hipopotamos', piso: 1, corralIdx: 11, nombre: 'Hipopótamos', icono: '🦛', emoji: '🦛', comida: 'frutas',
    meta: 'Mes 20 completado', descripcion: 'Adoran acercarse al bebedero fresco y disfrutar frutas dulces.',
    curioso: 'Dato curioso: Pasan gran parte del día refrescándose cerca del agua para proteger su piel.',
    sprites: cfgBase(2.3, 8)
  },

  // --- PISO 2: CUBIERTA MEDIA (12 CORRALES) ---
  {
    id: 'zorros', piso: 2, corralIdx: 0, nombre: 'Zorros Rojos', icono: '🦊', emoji: '🦊', comida: 'frutas',
    meta: 'Mes 9 completado', descripcion: 'De pelaje naranja brillante y colas muy esponjosas, trotan hacia sus bayas.',
    curioso: 'Dato curioso: La cola esponjosa del zorro le sirve como manta térmica y para mantener el equilibrio.',
    sprites: cfgBase(1.8, 6)
  },
  {
    id: 'pandas_rojos', piso: 2, corralIdx: 1, nombre: 'Pandas Rojos', icono: '🐾', emoji: '🐾', comida: 'hojas',
    meta: 'Mes 10 completado', descripcion: 'Tiernos y suaves, con antifaz blanco y cola anillada, adoran las hojas tiernas.',
    curioso: 'Dato curioso: Los pandas rojos usan su cola peluda para cubrirse el hocico cuando duermen.',
    sprites: cfgBase(1.75, 6)
  },
  {
    id: 'mapaches', piso: 2, corralIdx: 2, nombre: 'Mapaches', icono: '🦝', emoji: '🦝', comida: 'frutas',
    meta: 'Mes 11 completado', descripcion: 'Curiosos y ágiles, se acercan al comedero y al agua para lavar su comida.',
    curioso: 'Dato curioso: Las patitas delanteras de los mapaches son tan sensibles que pueden "ver" con el tacto.',
    sprites: cfgBase(1.6, 4)
  },
  {
    id: 'ardillas', piso: 2, corralIdx: 3, nombre: 'Ardillas', icono: '🐿️', emoji: '🐿️', comida: 'semillas',
    meta: 'Mes 12 completado', descripcion: 'Pequeñas y vivaces, saltan hacia las semillas y nueces del comedero.',
    curioso: 'Dato curioso: Las ardillas ayudan a plantar miles de árboles al olvidar dónde escondieron algunas semillas.',
    sprites: cfgBase(1.45, 4)
  },
  {
    id: 'tortugas', piso: 2, corralIdx: 4, nombre: 'Tortugas', icono: '🐢', emoji: '🐢', comida: 'hojas',
    meta: 'Mes 13 completado', descripcion: 'Caminan sin prisa por la paja hasta su ración de hojas verdes frescas.',
    curioso: 'Dato curioso: El caparazón de una tortuga está formado por unas 60 placas óseas fusionadas.',
    sprites: cfgSpritesGenero('tortuga', 1.5, 4)
  },
  {
    id: 'koalas', piso: 2, corralIdx: 5, nombre: 'Koalas', icono: '🐨', emoji: '🐨', comida: 'hojas',
    meta: 'Mes 14 completado', descripcion: 'De orejitas peludas y carácter tranquilo, saborean hojas aromáticas de eucalipto.',
    curioso: 'Dato curioso: Obtienen casi toda el agua que necesitan directamente de las hojas de eucalipto.',
    sprites: {
      tipo: 'acciones_4x2',
      cols: 4,
      rows: 2,
      flipX: true,
      escala: 1.55,
      offsetY: 4,
      M: {
        caminar: '/sprites/koalas/macho/caminar.png',
        comer: '/sprites/koalas/macho/comer.png',
        dormir: '/sprites/koalas/macho/dormir.png',
        acariciar: '/sprites/koalas/macho/acariciar.png',
        jugar: '/sprites/koalas/macho/jugar.png',
        beber: '/sprites/koalas/macho/beber.png',
        idle: '/sprites/koalas/macho/idle.png'
      },
      F: {}
    }
  },
  {
    id: 'lobos', piso: 2, corralIdx: 6, nombre: 'Lobos Negros', icono: '🐺', emoji: '🐺', comida: 'frutas',
    meta: 'Mes 15 completado', descripcion: 'De pelaje oscuro y esponjoso, conviven en completa armonía en su corral.',
    curioso: 'Dato curioso: Los lobos son sumamente leales a su familia y se comunican con gran expresividad.',
    sprites: cfgBase(1.85, 6)
  },
  {
    id: 'buhos', piso: 2, corralIdx: 7, nombre: 'Búhos Dorados', icono: '🦉', emoji: '🦉', comida: 'semillas',
    meta: 'Mes 16 completado', descripcion: 'Redonditos y suaves, de plumaje blanco y dorado, picotean semillas con serenidad.',
    curioso: 'Dato curioso: Sus plumas tienen bordes aterciopelados que hacen su vuelo casi silencioso.',
    sprites: cfgBase(1.5, 4)
  },
  {
    id: 'canguros', piso: 2, corralIdx: 8, nombre: 'Canguros', icono: '🦘', emoji: '🦘', comida: 'hojas',
    meta: 'Mes 21 completado', descripcion: 'Alegres y ágiles, dan pequeños saltitos rumbo a sus hojas frescas.',
    curioso: 'Dato curioso: Usan su fuerte cola como apoyo extra al caminar despacio.',
    sprites: cfgBase(1.9, 6)
  },
  {
    id: 'pinguinos', piso: 2, corralIdx: 9, nombre: 'Pingüinos', icono: '🐧', emoji: '🐧', comida: 'frutas',
    meta: 'Mes 22 completado', descripcion: 'Caminan balanceándose con ternura y adoran el agua fresca del bebedero.',
    curioso: 'Dato curioso: Muchas parejas de pingüinos se reconocen por su canto único entre miles.',
    sprites: cfgBase(1.5, 4)
  },
  {
    id: 'erizos', piso: 2, corralIdx: 10, nombre: 'Erizos', icono: '🦔', emoji: '🦔', comida: 'frutas',
    meta: 'Mes 23 completado', descripcion: 'Pequeñitos y curiosos, olfatean las frutas dulces en su corral.',
    curioso: 'Dato curioso: Un erizo adulto tiene entre 5,000 y 7,000 púas que renueva poco a poco.',
    sprites: cfgBase(1.4, 4)
  },
  {
    id: 'nutrias', piso: 2, corralIdx: 11, nombre: 'Nutrias', icono: '🦦', emoji: '🦦', comida: 'frutas',
    meta: 'Mes 24 completado', descripcion: 'Juguetonas y cariñosas, descansan siempre cerquita una de la otra.',
    curioso: 'Dato curioso: Las nutrias se toman de las patitas al dormir para no separarse.',
    sprites: cfgBase(1.55, 4)
  },

  // --- PISO 3: ALA DERECHA DE CUBIERTA SUPERIOR (4 CORRALES) ---
  {
    id: 'aguilas', piso: 3, corralIdx: 0, nombre: 'Águilas Reales', icono: '🦅', emoji: '🦅', comida: 'semillas',
    meta: 'Mes 25 completado', descripcion: 'Majestuosas y serenas, observan la cubierta superior junto al ventanal.',
    curioso: 'Dato curioso: Su vista es hasta cuatro veces más aguda que la del ojo humano.',
    sprites: cfgBase(1.7, 4)
  },
  {
    id: 'pavos_reales', piso: 3, corralIdx: 1, nombre: 'Pavos Reales', icono: '🦚', emoji: '🦚', comida: 'semillas',
    meta: 'Mes 26 completado', descripcion: 'Sus plumas brillan con tonos turquesa y esmeralda bajo la luz del techo.',
    curioso: 'Dato curioso: El brillo iridiscente de sus plumas proviene de microestructuras que reflejan la luz.',
    sprites: cfgBase(1.75, 4)
  },
  {
    id: 'alpacas', piso: 3, corralIdx: 2, nombre: 'Alpacas', icono: '🦙', emoji: '🦙', comida: 'heno',
    meta: 'Mes 27 completado', descripcion: 'Esponjosas y muy dóciles, disfrutan el heno suave cerca de la familia.',
    curioso: 'Dato curioso: Su lana es extremadamente suave, ligera e hipoalergénica.',
    sprites: cfgBase(1.9, 6)
  },
  {
    id: 'flamencos', piso: 3, corralIdx: 3, nombre: 'Flamencos', icono: '🦩', emoji: '🦩', comida: 'semillas',
    meta: 'Mes 28 completado', descripcion: 'Elegantes y rosados, mantienen el equilibrio con absoluta calma.',
    curioso: 'Dato curioso: Nacen con plumaje grisáceo y adquieren su tono rosado gracias a su alimentación.',
    sprites: cfgBase(1.8, 4)
  }
];

export const TOTAL_ANIMALES_ARCA = LISTA_ANIMALES.length;