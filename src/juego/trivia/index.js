// src/juego/trivia/index.js
import { PREGUNTAS_BAJO } from './preguntasBajo';
import { PREGUNTAS_MEDIO } from './preguntasMedio';
import { PREGUNTAS_ALTO } from './preguntasAlto';

export const NIVELES_TRIVIA = [
  {
    id: 'bajo',
    titulo: 'Nivel Bajo',
    subtitulo: 'Relatos esenciales',
    puntos: 10,
    color: 'emerald',
    preguntas: PREGUNTAS_BAJO
  },
  {
    id: 'medio',
    titulo: 'Nivel Medio',
    subtitulo: 'Detalles bíblicos',
    puntos: 20,
    color: 'amber',
    preguntas: PREGUNTAS_MEDIO
  },
  {
    id: 'alto',
    titulo: 'Nivel Alto',
    subtitulo: 'Cronología y medidas',
    puntos: 35,
    color: 'rose',
    preguntas: PREGUNTAS_ALTO
  }
];

export const RECOMPENSAS_TRIVIA = [
  {
    id: 'animal_aguilas',
    tipo: 'animal',
    animalId: 'aguilas',
    icono: '🦅',
    titulo: 'Pareja de Águilas Reales',
    descripcion: 'Desbloquea las Águilas Reales en el ala derecha del Piso 3.',
    costo: 40
  },
  {
    id: 'animal_pavos_reales',
    tipo: 'animal',
    animalId: 'pavos_reales',
    icono: '🦚',
    titulo: 'Pareja de Pavos Reales',
    descripcion: 'Desbloquea los Pavos Reales en el Piso 3.',
    costo: 70
  },
  {
    id: 'animal_alpacas',
    tipo: 'animal',
    animalId: 'alpacas',
    icono: '🦙',
    titulo: 'Pareja de Alpacas',
    descripcion: 'Desbloquea las Alpacas en el Piso 3.',
    costo: 100
  },
  {
    id: 'animal_flamencos',
    tipo: 'animal',
    animalId: 'flamencos',
    icono: '🦩',
    titulo: 'Pareja de Flamencos',
    descripcion: 'Desbloquea los Flamencos en el Piso 3.',
    costo: 140
  }
];

export function obtenerNivelTrivia(nivelId) {
  return NIVELES_TRIVIA.find((n) => n.id === nivelId) || NIVELES_TRIVIA[0];
}