import { useEffect, useRef } from 'react';
import './EstilosJuego.css';
import { crearAccionesPersonaje } from './motor/accionesPersonaje';
import { iniciarBucleJuego } from './motor/bucleJuego';
import { conectarControlesMotor } from './motor/controles';
import { crearMundo } from './motor/crearMundo';
import { crearInteraccionesMotor } from './motor/interacciones';

export default function MotorJuego({
  controlRef, desbloqueadosIds = [], pisoInicial = 1, personajeInicial = 'noe',
  incluirNoeNpc = false, familiaresVisiblesIds = null, modalBloqueante = false,
  alCambiarPiso, alCambiarZoom, alCambiarCarga, alCambiarPersonaje,
  alMostrarDialogo, alAvanzarDialogo, alCerrarDialogo, alMostrarToast,
  alAbrirColeccion, alAbrirBitacora, alActualizarFamilia, alCambiarObjetivo,
  alAssetsListos
}) {
  const canvasRef = useRef(null);
  const propsRef = useRef({});

  useEffect(() => {
    propsRef.current = {
      desbloqueadosIds, modalBloqueante, alCambiarPiso, alCambiarZoom,
      familiaresVisiblesIds,
      alCambiarCarga, alCambiarPersonaje, alMostrarDialogo, alCerrarDialogo,
      alAvanzarDialogo, alMostrarToast, alAbrirColeccion, alAbrirBitacora,
      alActualizarFamilia, alCambiarObjetivo, alAssetsListos
    };
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    const contextoCanvas = canvas?.getContext('2d');
    if (!canvas || !contextoCanvas) return undefined;

    const motor = crearMundo({
      canvas,
      contextoCanvas,
      controlRef,
      propsRef,
      pisoInicial,
      personajeInicial,
      incluirNoeNpc
    });
    const acciones = crearAccionesPersonaje(motor);
    const interacciones = crearInteraccionesMotor(motor, acciones);
    const desconectarControles = conectarControlesMotor(motor, acciones, interacciones);
    const detenerBucle = iniciarBucleJuego(motor, acciones);

    return () => {
      detenerBucle();
      desconectarControles();
    };
  }, [controlRef, incluirNoeNpc, personajeInicial, pisoInicial]);

  return (
    <canvas
      ref={canvasRef}
      className="block h-full w-full touch-none"
      aria-label="Juego interactivo del Arca de Noé"
      role="img"
    />
  );
}
