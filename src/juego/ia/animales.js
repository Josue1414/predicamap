// src/juego/ia/animales.js
import { LISTA_ANIMALES } from '../../utilidades/animalitos';
import { obtenerCorralAnimal } from '../mapaArca';

const DURACION_SUENO_SEG = 300;

function elegirDestinoCorral(inst) {
  const r = inst.corral;
  inst.targetX = r.x + 36 + Math.random() * (r.w - 72);
  inst.targetY = r.y + 48 + Math.random() * (r.h - 108);
  inst.state = 'walk';
  inst.stateTimer = 4.0 + Math.random() * 3.0;
  inst.frame = 0;
}

export function crearInstanciasAnimales() {
  const lista = [];
  LISTA_ANIMALES.forEach((esp, idx) => {
    const r = obtenerCorralAnimal(esp);
    const feederX = r.x + r.w / 2;
    const feederY = r.y + r.h - 46;

    ['M', 'F'].forEach((genero, gIdx) => {
      const startX = r.x + (gIdx === 0 ? 58 : r.w - 58);
      const startY = r.y + 84 + gIdx * 12;
      const empiezaDormido = esp.id === 'koalas' && gIdx === 0;
      lista.push({
        especieId: esp.id,
        piso: esp.piso,
        genero,
        corral: r,
        feederX: feederX + (gIdx === 0 ? -24 : 24),
        feederY,
        waterX: r.x + r.w - (gIdx === 0 ? 96 : 42),
        waterY: r.y + 30,
        x: startX,
        y: startY,
        targetX: startX,
        targetY: startY,
        petTargetX: startX,
        petTargetY: startY,
        petLookX: startX,
        facingLeft: gIdx === 1,
        state: empiezaDormido ? 'sleep' : 'walk',
        stateTimer: empiezaDormido ? DURACION_SUENO_SEG : 3.0 + ((idx * 0.7 + gIdx * 1.3) % 4.5),
        eatCooldown: 14 + ((idx * 1.9 + gIdx * 2.1) % 14),
        drinkCooldown: 18 + ((idx * 1.3 + gIdx * 3.7) % 16),
        playCooldown: 16 + ((idx * 2.1 + gIdx * 2.9) % 18),
        sleepCooldown: 45 + ((idx * 3.7 + gIdx * 5.3) % 50),
        animTimer: empiezaDormido ? 0 : Math.random() * 0.4,
        frame: empiezaDormido ? 0 : Math.floor(Math.random() * 4),
        speedWalk: esp.id === 'tortugas' ? 18 : 30,
        speedApproach: esp.id === 'tortugas' ? 30 : 54
      });
    });
  });
  return lista;
}

function elegirSiguienteActividad(inst, instancias) {
  if (inst.eatCooldown <= 0) {
    inst.state = 'approach';
    inst.stateTimer = 10;
    inst.frame = 0;
  } else if (inst.drinkCooldown <= 0) {
    inst.state = 'approach_water';
    inst.stateTimer = 10;
    inst.frame = 0;
  } else if (inst.playCooldown <= 0) {
    inst.state = 'play';
    inst.stateTimer = 5.5 + Math.random() * 2.0; // 5.5 - 7.5 s jugando
    inst.animTimer = 0;
    inst.frame = 0;
    const pareja = instancias.find((o) =>
      o !== inst && o.especieId === inst.especieId && (o.state === 'walk' || o.state === 'pause')
    );
    if (pareja && Math.hypot(pareja.x - inst.x, pareja.y - inst.y) < 95) {
      pareja.state = 'play';
      pareja.stateTimer = inst.stateTimer;
      pareja.animTimer = 0;
      pareja.frame = 0;
      pareja.playCooldown = 24 + Math.random() * 18;
    }
  } else if (inst.sleepCooldown <= 0) {
    inst.state = 'sleep';
    inst.stateTimer = DURACION_SUENO_SEG;
    inst.animTimer = 0;
    inst.frame = 0;
  } else {
    inst.state = 'pause';
    inst.stateTimer = 6.0 + Math.random() * 3.0; // 6 - 9 s en idle tranquilo
    inst.animTimer = 0;
    inst.frame = 0;
  }
}

export function actualizarIAAnimales(instancias, dt, desbloqueadosSet, pisoActual, alEmitirParticulas) {
  instancias.forEach((inst) => {
    if (!desbloqueadosSet.has(inst.especieId)) return;

    inst.stateTimer -= dt;
    inst.eatCooldown -= dt;
    inst.drinkCooldown -= dt;
    inst.playCooldown -= dt;
    inst.sleepCooldown -= dt;

    if (inst.state === 'approach_pet') {
      const dx = inst.petTargetX - inst.x;
      const dy = inst.petTargetY - inst.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 8 || inst.stateTimer <= 0) {
        inst.x = inst.petTargetX;
        inst.y = inst.petTargetY;
        inst.facingLeft = inst.petLookX < inst.x;
        inst.state = 'pet';
        inst.stateTimer = 4.5;
        inst.animTimer = 0;
        inst.frame = 0;
        if (inst.piso === pisoActual) alEmitirParticulas(inst.x, inst.y - 18, 4);
      } else {
        inst.x += (dx / dist) * inst.speedApproach * dt;
        inst.y += (dy / dist) * inst.speedApproach * dt;
        inst.facingLeft = dx < 0;
        inst.animTimer += dt;
        if (inst.animTimer >= 0.14) {
          inst.animTimer = 0;
          inst.frame = (inst.frame + 1) % 8;
        }
      }
      return;
    }

    if (inst.state === 'pet') {
      inst.animTimer += dt;
      if (inst.animTimer >= 0.2) {
        inst.animTimer = 0;
        inst.frame = (inst.frame + 1) % 8;
      }
      if (inst.stateTimer <= 0) {
        inst.sleepCooldown = 80 + Math.random() * 60;
        if (inst.eatCooldown <= 0) {
          inst.state = 'approach';
          inst.stateTimer = 10;
        } else {
          elegirDestinoCorral(inst);
        }
      }
      return;
    }

    if (inst.state === 'sleep') {
      inst.animTimer += dt;
      const intervalo = inst.frame < 4 ? 0.38 : 0.5;
      if (inst.animTimer >= intervalo) {
        inst.animTimer = 0;
        inst.frame = inst.frame < 4 ? inst.frame + 1 : 4 + ((inst.frame - 4 + 1) % 4);
      }
      if (inst.stateTimer <= 0) {
        inst.sleepCooldown = 140 + Math.random() * 120;
        elegirDestinoCorral(inst);
      }
      return;
    }

    if (inst.state === 'play') {
      inst.animTimer += dt;
      if (inst.animTimer >= 0.2) {
        inst.animTimer = 0;
        inst.frame = (inst.frame + 1) % 8;
      }
      if (inst.stateTimer <= 0) {
        if (inst.piso === pisoActual) alEmitirParticulas(inst.x, inst.y - 16, 3);
        inst.playCooldown = 22 + Math.random() * 18;
        elegirDestinoCorral(inst);
      }
      return;
    }

    if (inst.state === 'drink') {
      inst.animTimer += dt;
      if (inst.animTimer >= 0.26) {
        inst.animTimer = 0;
        inst.frame = (inst.frame + 1) % 8;
      }
      if (inst.stateTimer <= 0) {
        if (inst.piso === pisoActual) alEmitirParticulas(inst.x, inst.y - 16, 2);
        inst.drinkCooldown = 22 + Math.random() * 16;
        elegirDestinoCorral(inst);
      }
      return;
    }

    if (inst.state === 'approach_water') {
      const dx = inst.waterX - inst.x;
      const dy = inst.waterY - inst.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 6) {
        inst.x = inst.waterX;
        inst.y = inst.waterY;
        inst.state = 'drink';
        inst.stateTimer = 6.0 + Math.random() * 2.0; // 6 - 8 s bebiendo
        inst.facingLeft = inst.genero === 'F';
        inst.animTimer = 0;
        inst.frame = 0;
      } else if (inst.stateTimer <= 0) {
        elegirDestinoCorral(inst);
      } else {
        inst.x += (dx / dist) * inst.speedApproach * dt;
        inst.y += (dy / dist) * inst.speedApproach * dt;
        inst.facingLeft = dx < 0;
        inst.animTimer += dt;
        if (inst.animTimer >= 0.14) {
          inst.animTimer = 0;
          inst.frame = (inst.frame + 1) % 8;
        }
      }
      return;
    }

    if (inst.state === 'walk') {
      const dx = inst.targetX - inst.x;
      const dy = inst.targetY - inst.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 4 || inst.stateTimer <= 0) {
        elegirSiguienteActividad(inst, instancias);
      } else {
        inst.x += (dx / dist) * inst.speedWalk * dt;
        inst.y += (dy / dist) * inst.speedWalk * dt;
        inst.facingLeft = dx < 0;
        inst.animTimer += dt;
        if (inst.animTimer >= 0.2) {
          inst.animTimer = 0;
          inst.frame = (inst.frame + 1) % 8;
        }
      }
    } else if (inst.state === 'pause') {
      inst.animTimer += dt;
      if (inst.animTimer >= 0.3) {
        inst.animTimer = 0;
        inst.frame = (inst.frame + 1) % 8;
      }
      if (inst.stateTimer <= 0) {
        if (inst.eatCooldown <= 0 || inst.drinkCooldown <= 0 || inst.playCooldown <= 0 || inst.sleepCooldown <= 0) {
          elegirSiguienteActividad(inst, instancias);
        } else {
          elegirDestinoCorral(inst);
        }
      }
    } else if (inst.state === 'approach') {
      const dx = inst.feederX - inst.x;
      const dy = inst.feederY - inst.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 5) {
        inst.state = 'eat';
        inst.stateTimer = 6.5 + Math.random() * 2.5; // 6.5 - 9 s comiendo
        inst.facingLeft = inst.genero === 'F';
        inst.animTimer = 0;
        inst.frame = 0;
      } else {
        inst.x += (dx / dist) * inst.speedApproach * dt;
        inst.y += (dy / dist) * inst.speedApproach * dt;
        inst.facingLeft = dx < 0;
        inst.animTimer += dt;
        if (inst.animTimer >= 0.13) {
          inst.animTimer = 0;
          inst.frame = (inst.frame + 1) % 8;
        }
      }
    } else if (inst.state === 'eat') {
      inst.animTimer += dt;
      if (inst.animTimer >= 0.26) {
        inst.animTimer = 0;
        inst.frame = (inst.frame + 1) % 8;
      }
      if (inst.stateTimer <= 0) {
        if (inst.piso === pisoActual) alEmitirParticulas(inst.x, inst.y - 18, 3);
        inst.eatCooldown = 18 + Math.random() * 14;
        elegirDestinoCorral(inst);
      }
    }
  });
}

export function acariciarPareja(instancias, especieId, jugadorX = null, jugadorY = null) {
  instancias.forEach((inst) => {
    if (inst.especieId !== especieId) return;
    const r = inst.corral;
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    const jx = jugadorX ?? cx;
    const jy = jugadorY ?? (r.y + r.h);

    // Calcula el punto interior del corral más cercano al lado donde está el jugador
    let tx = Math.max(r.x + 32, Math.min(jx, r.x + r.w - 32));
    let ty = Math.max(r.y + 42, Math.min(jy, r.y + r.h - 34));

    const sep = inst.genero === 'M' ? -20 : 20;
    if (Math.abs(jy - cy) >= Math.abs(jx - cx)) {
      tx = Math.max(r.x + 28, Math.min(tx + sep, r.x + r.w - 28));
    } else {
      ty = Math.max(r.y + 40, Math.min(ty + sep, r.y + r.h - 32));
    }

    inst.petTargetX = tx;
    inst.petTargetY = ty;
    inst.petLookX = jx;
    inst.animTimer = 0;
    inst.frame = 0;

    if (Math.hypot(tx - inst.x, ty - inst.y) < 14) {
      inst.facingLeft = jx < inst.x;
      inst.state = 'pet';
      inst.stateTimer = 4.5;
    } else {
      inst.state = 'approach_pet';
      inst.stateTimer = 10.0;
    }
  });
}

export function llamarParejaAComer(instancias, especieId) {
  instancias.forEach((inst) => {
    if (inst.especieId === especieId && inst.state !== 'sleep') {
      inst.state = 'approach';
      inst.stateTimer = 10;
      inst.eatCooldown = 0;
    }
  });
}