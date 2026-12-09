import { WORLD_W, WORLD_H, esPosicionValida } from '../mapaArca';

const CELL = 20;
const GRID_W = Math.floor(WORLD_W / CELL);
const GRID_H = Math.floor(WORLD_H / CELL);
const FOOT_OX = 12;
const FOOT_OY = 24;

// 1. CUADRÍCULA TRANSITABLE Y PATHFINDING A*
// ============================================================
export function construirGridsTransitables(propsSprites) {
  const grids = {};
  [1, 2, 3].forEach((piso) => {
    const g = Array.from({ length: GRID_H }, () => Array(GRID_W).fill(false));
    for (let gy = 0; gy < GRID_H; gy++) {
      for (let gx = 0; gx < GRID_W; gx++) {
        const wx = gx * CELL + CELL / 2 - FOOT_OX;
        const wy = gy * CELL + CELL / 2 - FOOT_OY;
        g[gy][gx] = esPosicionValida(piso, wx, wy, 24, 30, propsSprites);
      }
    }
    grids[piso] = g;
  });
  return grids;
}

function celdaTransitableMasCercana(grid, cx, cy, radioMax = 10) {
  const gx = Math.max(0, Math.min(GRID_W - 1, cx));
  const gy = Math.max(0, Math.min(GRID_H - 1, cy));
  if (grid[gy][gx]) return [gx, gy];

  for (let r = 1; r <= radioMax; r++) {
    let mejor = null;
    let mejorD = Infinity;
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
        const nx = gx + dx;
        const ny = gy + dy;
        if (nx >= 0 && nx < GRID_W && ny >= 0 && ny < GRID_H && grid[ny][nx]) {
          const d = dx * dx + dy * dy;
          if (d < mejorD) {
            mejorD = d;
            mejor = [nx, ny];
          }
        }
      }
    }
    if (mejor) return mejor;
  }
  return [gx, gy];
}

export function buscarRutaAStar(grid, sx, sy, ex, ey) {
  if (!grid) return [];
  const [scx, scy] = celdaTransitableMasCercana(grid, Math.floor((sx + FOOT_OX) / CELL), Math.floor((sy + FOOT_OY) / CELL), 6);
  const [ecx, ecy] = celdaTransitableMasCercana(grid, Math.floor((ex + FOOT_OX) / CELL), Math.floor((ey + FOOT_OY) / CELL), 12);
  if (scx === ecx && scy === ecy) return [];

  const total = GRID_W * GRID_H;
  const gScore = new Float32Array(total).fill(Infinity);
  const fScore = new Float32Array(total).fill(Infinity);
  const padre = new Int32Array(total).fill(-1);
  const cerrado = new Uint8Array(total);
  const abierto = [];

  const idx = (x, y) => y * GRID_W + x;
  const startIdx = idx(scx, scy);
  const endIdx = idx(ecx, ecy);

  gScore[startIdx] = 0;
  fScore[startIdx] = Math.hypot(ecx - scx, ecy - scy);
  abierto.push(startIdx);

  let mejorIdx = startIdx;
  let mejorDist = Math.hypot(ecx - scx, ecy - scy);

  const dirs = [
    [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
    [1, 1, 1.414], [-1, 1, 1.414], [1, -1, 1.414], [-1, -1, 1.414]
  ];

  while (abierto.length > 0) {
    let bestPos = 0;
    for (let i = 1; i < abierto.length; i++) {
      if (fScore[abierto[i]] < fScore[abierto[bestPos]]) bestPos = i;
    }
    const curr = abierto[bestPos];
    abierto[bestPos] = abierto[abierto.length - 1];
    abierto.pop();

    if (cerrado[curr]) continue;
    cerrado[curr] = 1;

    const cx = curr % GRID_W;
    const cy = Math.floor(curr / GRID_W);

    if (curr === endIdx) { mejorIdx = curr; break; }
    const distEnd = Math.hypot(ecx - cx, ecy - cy);
    if (distEnd < mejorDist) { mejorDist = distEnd; mejorIdx = curr; }

    for (const [dx, dy, costo] of dirs) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx < 0 || nx >= GRID_W || ny < 0 || ny >= GRID_H || !grid[ny][nx]) continue;
      if (dx !== 0 && dy !== 0 && (!grid[cy][nx] || !grid[ny][cx])) continue;

      const nIdx = idx(nx, ny);
      if (cerrado[nIdx]) continue;

      const tentG = gScore[curr] + costo;
      if (tentG < gScore[nIdx]) {
        padre[nIdx] = curr;
        gScore[nIdx] = tentG;
        fScore[nIdx] = tentG + Math.hypot(ecx - nx, ecy - ny);
        abierto.push(nIdx);
      }
    }
  }

  const celdas = [];
  let cur = mejorIdx;
  while (cur !== -1 && cur !== startIdx) {
    celdas.push([cur % GRID_W, Math.floor(cur / GRID_W)]);
    cur = padre[cur];
  }
  celdas.reverse();

  const ruta = [];
  for (let i = 0; i < celdas.length; i++) {
    const [gx, gy] = celdas[i];
    if (i > 0 && i < celdas.length - 1) {
      const [px, py] = celdas[i - 1];
      const [nx, ny] = celdas[i + 1];
      if ((gx - px) === (nx - gx) && (gy - py) === (ny - gy)) continue;
    }
    ruta.push({
      x: gx * CELL + CELL / 2 - FOOT_OX,
      y: gy * CELL + CELL / 2 - FOOT_OY
    });
  }
  return ruta;
}
