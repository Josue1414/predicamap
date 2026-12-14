import { buscarRutaAStar } from '../iaEntidades';
import { TECLAS_DIRECCION } from './configuracion';

export function conectarControlesMotor(motor, acciones, interacciones) {
  const { canvas, controlRef, noah, propsRef, estado, teclas } = motor;

  const api = {
    cambiarPiso: (piso) => {
      motor.audio.pop();
      acciones.cambiarPiso(piso);
    },
    cambiarPersonaje: acciones.cambiarPersonaje,
    obtenerPersonajesJugables: acciones.personajesJugables,
    reproducirPop: () => motor.audio.pop(),
    siguienteZoom: interacciones.siguienteZoom,
    llamarTodosAComer: interacciones.llamarTodosAComer,
    alternarAudio: interacciones.alternarAudio,
    cerrarDialogoInterno: acciones.cerrarDialogoYCharla,
    soltarCarga: interacciones.soltarCarga,
    setDireccion: acciones.setDireccion,
    ejecutarAccion: interacciones.ejecutarAccion
  };

  if (controlRef) controlRef.current = api;
  propsRef.current.alCambiarZoom?.(motor.zoom.label);
  propsRef.current.alCambiarPiso?.(estado.pisoActual);
  propsRef.current.alCambiarPersonaje?.({ id: noah.id, nombre: noah.nombre, icono: noah.icono });

  const alPresionarTecla = (event) => {
    const input = event.target instanceof HTMLElement
      && (event.target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(event.target.tagName));
    if (input || propsRef.current.modalBloqueante) return;

    if (event.key === 'Tab') {
      event.preventDefault();
      acciones.cambiarPersonaje();
      return;
    }

    const direccion = TECLAS_DIRECCION[event.key] || TECLAS_DIRECCION[event.key.toLowerCase()];
    if (direccion) {
      event.preventDefault();
      acciones.cancelarAccionNoe();
      if (estado.dialogoAbierto) {
        acciones.cerrarDialogoYCharla();
        propsRef.current.alCerrarDialogo?.();
      }
      noah.ruta = [];
      teclas.add(direccion);
    } else if (event.key === ' ' || event.key.toLowerCase() === 'e') {
      event.preventDefault();
      interacciones.ejecutarAccion();
    }
  };

  const alSoltarTecla = (event) => {
    const direccion = TECLAS_DIRECCION[event.key] || TECLAS_DIRECCION[event.key.toLowerCase()];
    if (direccion) teclas.delete(direccion);
  };

  const alPerderFoco = () => teclas.clear();

  const alHacerClick = (event) => {
    if (propsRef.current.modalBloqueante) return;
    acciones.cancelarAccionNoe();
    if (estado.dialogoAbierto) {
      acciones.cerrarDialogoYCharla();
      propsRef.current.alCerrarDialogo?.();
    }
    const rect = canvas.getBoundingClientRect();
    const destinoX = ((event.clientX - rect.left) / rect.width) * motor.zoom.viewW + estado.camX;
    const destinoY = ((event.clientY - rect.top) / rect.height) * motor.zoom.viewH + estado.camY;
    noah.ruta = buscarRutaAStar(motor.grids[estado.pisoActual], noah.x, noah.y, destinoX - 12, destinoY - 24);
  };

  window.addEventListener('keydown', alPresionarTecla);
  window.addEventListener('keyup', alSoltarTecla);
  window.addEventListener('blur', alPerderFoco);
  canvas.addEventListener('pointerdown', alHacerClick);

  return () => {
    window.removeEventListener('keydown', alPresionarTecla);
    window.removeEventListener('keyup', alSoltarTecla);
    window.removeEventListener('blur', alPerderFoco);
    canvas.removeEventListener('pointerdown', alHacerClick);
    if (controlRef?.current === api) controlRef.current = null;
  };
}
