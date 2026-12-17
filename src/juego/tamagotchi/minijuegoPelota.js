// src/juego/tamagotchi/minijuegoPelota.js
import { ESCENARIO_TAMAGOTCHI } from './catalogoTamagotchi';

const GRAVEDAD = 980;
const RADIO_PELOTA = 30;
const REBOTE_SUELO = 0.58;
const REBOTE_PARED = 0.72;
const TIEMPO_AVISO_INACTIVO = 12;
const TIEMPO_LIMITE_INACTIVO = 15;

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

export function crearMinijuegoPelota({ emitir, alAnotarPase, alTerminar }) {
  const limites = {
    minY: 380,
    maxY: 504
  };

  const minXEnY = (py) => (py < 394 ? 368 : 186);

  const maxXEnY = (py) => {
    const t = clamp((py - limites.minY) / (limites.maxY - limites.minY), 0, 1);
    return Math.round(740 + t * (895 - 740));
  };

  let activo = false;
  let fase = 'esperando'; // 'esperando' | 'arrastrando' | 'lanzada' | 'devolviendo'
  let x = 480;
  let y = 450;
  let z = 0;
  let vx = 0;
  let vy = 0;
  let vz = 0;
  let rot = 0;

  let toques = 0;
  let tiempoFase = 0;
  let tiempoInactivo = 0;
  let pulso = 0;
  let empujonesRestantes = 0;
  let modoActivo = 'lanzar';
  let cooldownRobo = 0;
  let cooldownEmpujon = 0;
  let retrasoReaccion = 0;
  let avisoCombo = null;
  const historialDrag = [];

  const elegirEmpujonesJuguetones = () => {
    const r = Math.random();
    if (r < 0.25) return 0; // Atrapa al primer intento
    if (r < 0.72) return 1; // La empuja y persigue 1 rebote extra
    return 2;               // La empuja y persigue 2 rebotes extra
  };

  const lanzarHacia = (destX, destY, fuerzaExtra = 0, alturaMax = 420) => {
    const dx = destX - x;
    const dy = destY - y;
    const dist = Math.hypot(dx, dy);
    const vel = clamp(dist * 2.0 + fuerzaExtra, 175, 510);
    if (dist > 1) {
      vx = (dx / dist) * vel;
      vy = (dy / dist) * vel * 0.72;
    } else {
      vx = (Math.random() > 0.5 ? 1 : -1) * 210;
      vy = (Math.random() - 0.5) * 70;
    }
    vz = clamp(230 + dist * 0.42, 220, alturaMax);
  };

  const iniciar = (animalX, animalY) => {
    activo = true;
    fase = 'esperando';
    toques = 0;
    tiempoFase = 0;
    tiempoInactivo = 0;
    empujonesRestantes = 0;
    modoActivo = 'lanzar';
    cooldownRobo = 0;
    cooldownEmpujon = 0;
    retrasoReaccion = 0;
    avisoCombo = null;
    historialDrag.length = 0;

    y = clamp(Math.max(animalY + 18, 452), limites.minY + 24, limites.maxY - 6);
    x = clamp(animalX > 480 ? animalX - 105 : animalX + 105, minXEnY(y) + 36, maxXEnY(y) - 36);
    z = 0;
    vx = 0;
    vy = 0;
    vz = 0;
    emitir?.(x, y - 16, 'brillo', 6);
  };

  const detener = () => {
    activo = false;
    fase = 'esperando';
    empujonesRestantes = 0;
    cooldownRobo = 0;
    avisoCombo = null;
    historialDrag.length = 0;
  };

  const sobrePelota = (px, py) => Math.hypot(px - x, py - (y - z - RADIO_PELOTA * 0.7)) < 64;

  const onPointerDown = (p) => {
    if (!activo) return null;

    if (sobrePelota(p.x, p.y)) {
      const esRobo = fase === 'lanzada' && cooldownRobo <= 0;
      if (esRobo) {
        toques += 1;
        cooldownRobo = 0.75;
        emitir?.(x, y - 22, 'brillo', 8);
        emitir?.(x, y - 34, 'corazon', 4);
        avisoCombo = {
          texto: modoActivo === 'quitar' ? `⚡ ¡Quitada! (${toques})` : `⚡ ¡Robada! (${toques})`,
          x,
          y: y - 50,
          vida: 1.15
        };
        alAnotarPase?.(toques, 'robo');
      }
      fase = 'arrastrando';
      vx = 0;
      vy = 0;
      vz = 0;
      z = Math.max(z, 26);
      tiempoInactivo = 0;
      historialDrag.length = 0;
      historialDrag.push({ x: p.x, y: p.y, t: performance.now() });
      return 'drag';
    }

    const destY = clamp(p.y, limites.minY, limites.maxY);
    const minX = minXEnY(destY);
    const maxX = maxXEnY(destY);
    if (
      (fase === 'esperando' || fase === 'devolviendo')
      && p.x >= minX - 24 && p.x <= maxX + 24
      && p.y >= limites.minY - 36 && p.y <= limites.maxY + 28
    ) {
      const destX = clamp(p.x, minX, maxX);
      lanzarHacia(destX, destY, 35);
      tiempoInactivo = 0;
      fase = 'lanzada';
      tiempoFase = 0;
      empujonesRestantes = elegirEmpujonesJuguetones();
      retrasoReaccion = 0.22;
      cooldownEmpujon = 0.25;
      emitir?.(destX, destY - 8, 'brillo', 4);
      return 'toss';
    }

    return null;
  };

  const onPointerMove = (p) => {
    if (!activo || fase !== 'arrastrando') return false;
    const ahora = performance.now();
    y = clamp(p.y + 18, limites.minY, limites.maxY);
    x = clamp(p.x, minXEnY(y), maxXEnY(y));
    z = 32;
    tiempoInactivo = 0;

    historialDrag.push({ x: p.x, y: p.y, t: ahora });
    while (historialDrag.length > 6) historialDrag.shift();
    return true;
  };

  const onPointerUp = () => {
    if (fase !== 'arrastrando') return false;

    const ultimo = historialDrag[historialDrag.length - 1];
    const primero = historialDrag[0];
    let seLanzo = false;

    if (ultimo && primero && ultimo.t > primero.t) {
      const dtSeg = Math.max(0.016, (ultimo.t - primero.t) / 1000);
      const rawVx = (ultimo.x - primero.x) / dtSeg * 0.85;
      const rawVy = (ultimo.y - primero.y) / dtSeg * 0.65;
      const rapidez = Math.hypot(rawVx, rawVy);
      if (rapidez > 65) {
        vx = clamp(rawVx, -620, 620);
        vy = clamp(rawVy, -260, 260);
        vz = clamp(220 + rapidez * 0.42, 220, 460);
        seLanzo = true;
      }
    }

    historialDrag.length = 0;
    tiempoInactivo = 0;
    tiempoFase = 0;

    if (seLanzo) {
      fase = 'lanzada';
      empujonesRestantes = elegirEmpujonesJuguetones();
      retrasoReaccion = 0.22;
      cooldownEmpujon = 0.25;
    } else if (modoActivo === 'quitar') {
      const destY = clamp(y, limites.minY + 20, limites.maxY - 12);
      const destX = x > 480 ? minXEnY(destY) + 45 : maxXEnY(destY) - 45;
      lanzarHacia(destX, destY, 20, 300);
      fase = 'lanzada';
      retrasoReaccion = 0.35;
      cooldownEmpujon = 0.35;
    } else {
      vx = 0;
      vy = 0;
      vz = 40;
      fase = 'esperando';
    }
    return true;
  };

  const actualizarFisica = (dt) => {
    x += vx * dt;
    y += vy * dt;
    vz -= GRAVEDAD * dt;
    z += vz * dt;

    if (z <= 0) {
      z = 0;
      if (Math.abs(vz) > 55) vz = -vz * REBOTE_SUELO;
      else vz = 0;
      const friccion = Math.pow(fase === 'devolviendo' ? 0.08 : 0.22, dt);
      vx *= friccion;
      vy *= friccion;
    } else {
      const friccionAire = Math.pow(0.86, dt);
      vx *= friccionAire;
      vy *= friccionAire;
    }

    if (y < limites.minY) { y = limites.minY; vy = Math.abs(vy) * REBOTE_PARED; }
    if (y > limites.maxY) { y = limites.maxY; vy = -Math.abs(vy) * REBOTE_PARED; }

    const minX = minXEnY(y);
    const maxX = maxXEnY(y);
    if (x < minX) {
      if (y < 394 && x < 342) {
        y = 394;
        vy = Math.abs(vy) * REBOTE_PARED;
      } else {
        x = minX;
        vx = Math.abs(vx) * REBOTE_PARED;
      }
    }
    if (x > maxX) { x = maxX; vx = -Math.abs(vx) * REBOTE_PARED; }

    rot += (vx * dt) / RADIO_PELOTA;
  };

  const actualizar = (dt, posAnimal, mantenerActivo, modo = 'lanzar') => {
    if (!activo) return null;

    modoActivo = modo;
    if (cooldownRobo > 0) cooldownRobo = Math.max(0, cooldownRobo - dt);
    pulso += dt;
    tiempoFase += dt;
    if (cooldownEmpujon > 0) cooldownEmpujon = Math.max(0, cooldownEmpujon - dt);
    if (retrasoReaccion > 0) retrasoReaccion = Math.max(0, retrasoReaccion - dt);

    if (avisoCombo) {
      avisoCombo.y -= 28 * dt;
      avisoCombo.vida -= dt;
      if (avisoCombo.vida <= 0) avisoCombo = null;
    }

    if (fase !== 'arrastrando') {
      actualizarFisica(dt);
    }

    const dx = x - posAnimal.x;
    const dy = y - posAnimal.y;
    const dist = Math.hypot(dx, dy);
    const mirarPelota = Math.abs(dx) > 6 ? (dx < 0 ? -1 : 1) : null;

    if (fase === 'esperando') {
      if (modo === 'quitar') {
        fase = 'lanzada';
        retrasoReaccion = 0;
        cooldownEmpujon = 0.15;
        return { destino: { x, y, esPelota: true }, animForzada: null, facingForzado: mirarPelota };
      }
      tiempoInactivo += dt;
      if (tiempoInactivo >= TIEMPO_LIMITE_INACTIVO) {
        detener();
        alTerminar?.('inactividad');
        return null;
      }
      return {
        destino: null,
        animForzada: 'idle',
        facingForzado: mirarPelota
      };
    }

    if (fase === 'arrastrando') {
      return {
        destino: null,
        animForzada: 'feliz',
        facingForzado: mirarPelota
      };
    }

    if (fase === 'lanzada') {
      if (modo === 'quitar') {
        tiempoInactivo += dt;
        if (tiempoInactivo >= TIEMPO_LIMITE_INACTIVO) {
          detener();
          alTerminar?.('inactividad');
          return null;
        }
      }

      if (retrasoReaccion > 0) {
        return {
          destino: null,
          animForzada: 'feliz',
          facingForzado: mirarPelota
        };
      }

      if (cooldownEmpujon <= 0 && dist < 62 && z < 64) {
        // Empujón juguetón: la bota hacia otro lado y la sigue persiguiendo unos segundos
        if (modo === 'quitar' || empujonesRestantes > 0) {
          if (modo !== 'quitar') empujonesRestantes -= 1;
          cooldownEmpujon = modo === 'quitar' ? 0.58 : 0.45;
          const reboteY = limites.minY + 16 + Math.random() * (limites.maxY - limites.minY - 26);
          const reboteX = x > 480
            ? minXEnY(reboteY) + 25 + Math.random() * 180
            : maxXEnY(reboteY) - 25 - Math.random() * 180;
          lanzarHacia(reboteX, reboteY, 25, 340);
          emitir?.(x, y - 20, 'brillo', 5);

          return {
            destino: { x, y, esPelota: true },
            animForzada: null,
            facingForzado: mirarPelota
          };
        }

        // Ahora sí la atrapa y la devuelve suavemente al centro para el usuario
        toques += 1;
        fase = 'devolviendo';
        tiempoFase = 0;
        tiempoInactivo = 0;

        const centroX = 480 + (Math.random() - 0.5) * 140;
        const centroY = clamp(454 + (Math.random() - 0.5) * 26, limites.minY + 30, limites.maxY - 6);
        lanzarHacia(centroX, centroY, -20, 290);

        emitir?.(x, y - 24, 'brillo', 6);
        emitir?.(posAnimal.x, posAnimal.y - 125, 'corazon', 4);
        avisoCombo = { texto: `🪢 +1 (${toques})`, x, y: y - 48, vida: 1.1 };
        alAnotarPase?.(toques);

        return {
          destino: null,
          animForzada: 'feliz',
          facingForzado: mirarPelota
        };
      }

      return {
        destino: { x, y, esPelota: true },
        animForzada: null,
        facingForzado: mirarPelota
      };
    }

    if (fase === 'devolviendo') {
      const quieta = z === 0 && Math.hypot(vx, vy) < 22;
      if ((quieta && tiempoFase > 0.45) || tiempoFase > 1.6) {
        vx = 0;
        vy = 0;
        vz = 0;
        z = 0;
        fase = 'esperando';
        tiempoFase = 0;
      }
      return {
        destino: null,
        animForzada: tiempoFase < 0.7 ? 'feliz' : 'idle',
        facingForzado: mirarPelota
      };
    }

    return null;
  };

  const dibujar = (ctx, hojaRegalos, colPelota, imgListaFn) => {
    if (!activo) return;

    const factorAltura = clamp(1 - z / 280, 0.45, 1);
    const drawY = y - z - RADIO_PELOTA * 0.72;

    ctx.save();
    ctx.fillStyle = `rgba(26, 14, 6, ${(0.36 * factorAltura).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(x, y + 3, RADIO_PELOTA * 0.95 * factorAltura, 9 * factorAltura, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (fase === 'esperando' || fase === 'arrastrando') {
      const radioHalo = RADIO_PELOTA + 6 + Math.sin(pulso * 4.5) * 3;
      ctx.save();
      ctx.strokeStyle = fase === 'arrastrando' ? 'rgba(254, 240, 138, 0.9)' : 'rgba(253, 224, 71, 0.65)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.arc(x, drawY, radioHalo, 0, Math.PI * 2);
      ctx.stroke();

      if (fase === 'esperando' && toques === 0) {
        ctx.setLineDash([]);
        ctx.font = '800 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#241208';
        ctx.lineWidth = 3.5;
        ctx.strokeText('Arrastra o toca el suelo', x, drawY - RADIO_PELOTA - 14);
        ctx.fillStyle = '#fef08a';
        ctx.fillText('Arrastra o toca el suelo', x, drawY - RADIO_PELOTA - 14);
      }
      ctx.restore();
    }

    const colActiva = ESCENARIO_TAMAGOTCHI.regaloCol.pelota_cuerda ?? colPelota ?? 1;

    ctx.save();
    ctx.translate(x, drawY);
    ctx.rotate(rot);
    if (imgListaFn(hojaRegalos)) {
      const fw = hojaRegalos.img.naturalWidth / 4;
      const fh = hojaRegalos.img.naturalHeight;
      const tam = RADIO_PELOTA * 2.25;
      ctx.drawImage(hojaRegalos.img, colActiva * fw, 0, fw, fh, -tam / 2, -tam / 2, tam, tam);
    } else {
      ctx.fillStyle = colActiva === 3 ? '#2563eb' : '#dc2626';
      ctx.strokeStyle = '#2b1608';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, RADIO_PELOTA, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    if (tiempoInactivo >= TIEMPO_AVISO_INACTIVO && fase !== 'arrastrando') {
      const restantes = Math.max(1, Math.ceil(TIEMPO_LIMITE_INACTIVO - tiempoInactivo));
      const flotar = Math.sin(pulso * 7) * 3;
      ctx.save();
      ctx.font = '900 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#241208';
      ctx.lineWidth = 4;
      ctx.strokeText(`? (${restantes}s)`, x, drawY - RADIO_PELOTA - 14 + flotar);
      ctx.fillStyle = '#fef08a';
      ctx.fillText(`? (${restantes}s)`, x, drawY - RADIO_PELOTA - 14 + flotar);
      ctx.restore();
    }

    if (avisoCombo) {
      ctx.save();
      ctx.globalAlpha = clamp(avisoCombo.vida, 0, 1);
      ctx.font = '900 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#2b1608';
      ctx.lineWidth = 4;
      ctx.strokeText(avisoCombo.texto, avisoCombo.x, avisoCombo.y);
      ctx.fillStyle = '#fde047';
      ctx.fillText(avisoCombo.texto, avisoCombo.x, avisoCombo.y);
      ctx.restore();
    }
  };

  return {
    estaActivo: () => activo,
    obtenerY: () => y,
    iniciar,
    detener,
    onPointerDown,
    onPointerMove,
    onPointerUp,
    actualizar,
    dibujar
  };
}