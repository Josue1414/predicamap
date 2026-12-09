// Fachada publica del cargador de sprites del Arca.
import { LISTA_ANIMALES } from '../utilidades/animalitos';
import { precargarAssetsPNG } from './sprites/cacheAssets';
import { generarSpriteSheetAnimal } from './sprites/animales';
import { generarPropsSprites } from './sprites/props';
import { generarSpriteNoe } from './sprites/personajes';
import { preRenderizarPiso } from './sprites/pisos';

export { cargarImagenCache, precargarAssetsPNG, obtenerFondoPNGPiso } from './sprites/cacheAssets';
export { px, sombraOval } from './sprites/canvas';
export { generarSpriteSheetAnimal, dibujarSpriteAnimal } from './sprites/animales';
export { generarPropsSprites } from './sprites/props';
export { generarSpriteNoe, dibujarSpriteNoe, dibujarFamiliar } from './sprites/personajes';
export { dibujarLupislupis } from './sprites/lupislupis';
export { preRenderizarPiso } from './sprites/pisos';

export function generarAssetsIniciales() {
  precargarAssetsPNG();
  const props = generarPropsSprites();
  const noe = generarSpriteNoe();
  const animales = {};
  LISTA_ANIMALES.forEach((a) => {
    animales[a.id] = {
      M: generarSpriteSheetAnimal(a.id, 'M'),
      F: generarSpriteSheetAnimal(a.id, 'F')
    };
  });
  const fondos = { 1: preRenderizarPiso(1), 2: preRenderizarPiso(2), 3: preRenderizarPiso(3) };
  return { props, noe, animales, fondos };
}
