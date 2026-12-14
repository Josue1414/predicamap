import { WORLD_W, WORLD_H } from '../mapaArca';

export const SPAWNS_POR_PISO = {
  1: { x: 928, y: 416 },
  2: { x: 928, y: 416 },
  3: { x: 560, y: 294 }
};

export const TECLAS_DIRECCION = {
  ArrowUp: 'up', w: 'up',
  ArrowDown: 'down', s: 'down',
  ArrowLeft: 'left', a: 'left',
  ArrowRight: 'right', d: 'right'
};

export function calcularVistaResponsiva(zoomBase, canvas) {
  const rect = canvas.getBoundingClientRect();
  const aspect = rect.width > 0 && rect.height > 0
    ? rect.width / rect.height
    : (zoomBase.viewW / zoomBase.viewH);
  const viewH = Math.min(WORLD_H, zoomBase.viewH);
  const viewW = Math.min(WORLD_W, Math.max(220, Math.round(viewH * aspect)));
  return { label: zoomBase.label, viewW, viewH };
}
