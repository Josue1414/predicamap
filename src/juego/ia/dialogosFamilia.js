// src/juego/ia/dialogosFamilia.js
export const DIALOGOS_FAMILIA = {
  noe: {
    saludos: [
      '¡Qué alegría verte recorriendo el Arca! Todos los animales están en completa paz.',
      'Acabo de revisar las vigas de madera resinosa; el casco está firme y seco.',
      'Gracias por ayudarme a cuidar de cada corral. En equipo todo se hace más ligero.'
    ],
    temas: [
      {
        etiqueta: '🛠️ ¿Cómo va el Arca?',
        respuesta: 'Los tres pisos resisten muy bien. Mantener el orden en las provisiones nos da mucha tranquilidad.'
      },
      {
        etiqueta: '🕊️ Sobre el clima',
        respuesta: 'Cuando subas al Piso 3, asómate al Gran Ventanal. Conforme avanzas en tus metas, el cielo cambia.'
      },
      {
        etiqueta: '🐾 Consejo de cuidado',
        respuesta: 'Si llevas heno o un balde de agua a un corral, la pareja se alegrará muchísimo y correrá a comer.'
      }
    ]
  },
  esposa_noe: {
    saludos: [
      '¡Qué paz se respira hoy en el Arca! Preparé pan recién horneado y fruta en la mesa del Piso 3.',
      'Me encanta ver cómo Lupislupis sube a dormir la siesta en nuestras habitaciones.',
      'No olvides descansar un momento en la cama o comer algo rico cuando termines tu recorrido.'
    ],
    temas: [
      {
        etiqueta: '🍞 ¿Qué hay de comer?',
        respuesta: 'En la mesa del comedor siempre hay pan tibio, manzanas y agua limpia. ¡Acércate y presiona Acción!'
      },
      {
        etiqueta: '🐰 ¿Has visto a Lupislupis?',
        respuesta: 'A veces baja a jugar con mariposas en los pasillos y cuando le da sueño busca una habitación tranquila.'
      },
      {
        etiqueta: '💛 Palabras de ánimo',
        respuesta: 'Cada paso constante cuenta muchísimo. Sigue adelante con calma y alegría.'
      }
    ]
  },
  sem: {
    saludos: [
      'Acabo de revisar los bebederos del Piso 1 y el heno está bien seco. ¡Los animales grandes están contentos!',
      'Los elefantes y los pandas disfrutan mucho cuando alguien se acerca a la cerca a saludarlos.',
      'Si necesitas ayuda con los animales del piso inferior, aquí estoy revisando cada detalle.'
    ],
    temas: [
      {
        etiqueta: '🐘 Animales del Piso 1',
        respuesta: 'Los grandes comen bastante heno y frutas, pero son sumamente tranquilos cuando tienen agua fresca.'
      },
      {
        etiqueta: '📜 Libro de Bitácora',
        respuesta: 'En el Piso 3 puedes abrir la Trivia Bíblica en la Mesa de Bitácora para ganar Hojas de Olivo.'
      },
      {
        etiqueta: '🔔 Hora de comer',
        respuesta: 'Con la campana superior puedes llamar a comer a todas las parejas despiertas del piso actual.'
      }
    ]
  },
  esposa_sem: {
    saludos: [
      'Estoy ordenando las hierbas secas y asegurándome de que no falte alimento en ningún piso.',
      'Me alegra ver los corrales tan limpios y ordenados hoy.',
      'Cada animal tiene su alimento favorito: hojas, frutas, heno o semillas.'
    ],
    temas: [
      {
        etiqueta: '🌿 Provisiones',
        respuesta: 'Guardamos semillas y grano en los sacos del pasillo para que se conserven secos durante el viaje.'
      },
      {
        etiqueta: '💤 Sobre el descanso',
        respuesta: 'Cuando los animales se duermen, descansan varios minutos; solo despiertan antes si los acaricias.'
      },
      {
        etiqueta: '✨ Organización',
        respuesta: 'Puedes revisar en el botón Familia en qué piso estamos todos en cualquier momento.'
      }
    ]
  },
  cam: {
    saludos: [
      'En el Piso 2 los koalas y los zorros disfrutan sus corrales. Da gusto verlos tan sanos.',
      'Los animales de la cubierta media son muy juguetones; a veces se ponen a jugar juntos en pareja.',
      '¡Hola! Justo iba pasando a comprobar que los bebederos estén llenos.'
    ],
    temas: [
      {
        etiqueta: '🐨 Sobre los koalas',
        respuesta: 'A los koalas les fascina el eucalipto fresco y toman siestas muy largas después de comer.'
      },
      {
        etiqueta: '💧 Bebederos',
        respuesta: 'Cuando les da sed caminan solitos al bebedero y se quedan tomando agua con calma.'
      },
      {
        etiqueta: '🗺️ Recorrido',
        respuesta: 'Si haces clic en cualquier rincón o habitación, caminarás automáticamente esquivando las cercas.'
      }
    ]
  },
  esposa_cam: {
    saludos: [
      'Cuidamos las verduras y semillas de la cubierta media; a las ardillas y tortugas les encantan.',
      '¡Qué gusto coincidir contigo en el pasillo! ¿Ya saludaste a los pandas?',
      'Las tortugas caminan sin prisa, pero nunca fallan cuando escuchan la campana de comida.'
    ],
    temas: [
      {
        etiqueta: '🥬 Verduras frescas',
        respuesta: 'En el Piso 2 tenemos cajas con lechuga, zanahorias, bayas y hojas tiernas.'
      },
      {
        etiqueta: '🐢 Animales tranquilos',
        respuesta: 'Observar a las parejas descansar o jugar un rato es lo más relajante del Arca.'
      },
      {
        etiqueta: '🌿 Hojas de Olivo',
        respuesta: 'Respondiendo preguntas en la Trivia puedes traer nuevas parejas al ala derecha del Piso 3.'
      }
    ]
  },
  jafet: {
    saludos: [
      'Acondicionamos 4 corrales en el ala derecha del Piso 3, cerca de la luz del ventanal.',
      '¡Hola! Si te acercas al Gran Ventanal puedes soltar la paloma y verla volar sobre las aguas.',
      'Subir y bajar por las escaleras entre los 3 pisos nos mantiene muy activos.'
    ],
    temas: [
      {
        etiqueta: '🦅 Ala derecha (Piso 3)',
        respuesta: 'Ahí viven las águilas, pavos reales, alpacas y flamencos cuando los desbloqueas.'
      },
      {
        etiqueta: '🌈 El arcoíris',
        respuesta: 'Cuando tienes 10 o más parejas activas, el arcoíris brilla a través del Gran Ventanal.'
      },
      {
        etiqueta: '📖 Preguntas bíblicas',
        respuesta: 'El Nivel Alto de la trivia pone a prueba medidas y cronología del Diluvio.'
      }
    ]
  },
  esposa_jafet: {
    saludos: [
      'Traigo agua fresca para los corrales. ¡Ver a todas las parejas en paz alegra el corazón!',
      '¡Hola! Me da mucho gusto verte cuidando con tanto cariño a todos aquí.',
      'Cuando acaricias desde cualquier lado de la cerca, los animales vienen corriendo a saludarte.'
    ],
    temas: [
      {
        etiqueta: '💧 Cuidado diario',
        respuesta: 'Las estaciones centrales de cada piso siempre tienen agua limpia y pacas de heno listas.'
      },
      {
        etiqueta: '🏡 Vida en familia',
        respuesta: 'Cada pareja de nuestra familia tiene su propia habitación en el ala izquierda del Piso 3.'
      },
      {
        etiqueta: '💬 Charlar un rato',
        respuesta: 'Siempre que te detengas a hablar con nosotros nos quedaremos escuchándote con calma.'
      }
    ]
  }
};

export function obtenerCharlaFamiliar(familiar) {
  const ficha = DIALOGOS_FAMILIA[familiar.id];
  if (!ficha) {
    return {
      texto: familiar.dialogo || '¡Qué gusto saludarte en el Arca!',
      temas: []
    };
  }
  const idx = familiar.indiceSaludo || 0;
  const texto = ficha.saludos[idx % ficha.saludos.length];
  familiar.indiceSaludo = (idx + 1) % ficha.saludos.length;
  return { texto, temas: ficha.temas };
}