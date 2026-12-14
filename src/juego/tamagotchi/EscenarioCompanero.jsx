// src/juego/tamagotchi/EscenarioCompanero.jsx
import { useEffect, useLayoutEffect, useRef } from 'react';
import { cargarImagenCache } from '../sprites/cacheAssets';
import { obtenerAtmosferaArca } from '../atmosferaArca';
import {
  ESCENARIO_TAMAGOTCHI,
  obtenerLayoutEscenario
} from './catalogoTamagotchi';
import { crearMinijuegoPelota } from './minijuegoPelota';
import { dibujarAnimal } from './EscenarioCompanero/dibujadorAnimal';
import {
  dibujarAguaTina,
  dibujarAtmosferaFrontal,
  dibujarCieloExterior,
  dibujarFondoCalado,
  dibujarHazVentana
} from './EscenarioCompanero/dibujadoresAmbiente';
import { crearControladorMovimiento } from './EscenarioCompanero/controlMovimiento';
import { STAGE_H, STAGE_W, clamp, dentroDe, imgLista } from './EscenarioCompanero/escenarioUtils';

export default function EscenarioCompanero({
  mascota,
  accionVisual,
  modoFrotarBano = false,
  modoPelota = 'lanzar',
  usandoManjar = false,
  desbloqueadosCount = 0,
  alCariciaDirecta,
  alFrotarBano,
  alTocarEstacion,
  alAnotarPasePelota,
  alTerminarJuegoPelota
}) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    mascota, accionVisual, modoFrotarBano, modoPelota, usandoManjar,
    desbloqueadosCount, alCariciaDirecta, alFrotarBano,
    alTocarEstacion, alAnotarPasePelota, alTerminarJuegoPelota
  });

  useLayoutEffect(() => {
    stateRef.current = {
      mascota, accionVisual, modoFrotarBano, modoPelota, usandoManjar,
      desbloqueadosCount, alCariciaDirecta, alFrotarBano,
      alTocarEstacion, alAnotarPasePelota, alTerminarJuegoPelota
    };
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return undefined;

    const layout = obtenerLayoutEscenario();
    const { estaciones, areaCaminable } = layout;
    const pos = { x: estaciones.centro.x, y: estaciones.centro.y };
    const particulas = [];
    const erroresReportados = new Set();
    const fondoEstado = { valor: null, errores: erroresReportados };

    let tiempo = 0;
    let tiempoEnAccion = 0;
    let frameIdx = 0;
    let animTimer = 0;
    let ultimaAccionRender = '';
    let ultimoTs = 0;
    let rafId = 0;
    let arrastrando = false;
    let ultimoFroteTs = 0;

    cargarImagenCache(ESCENARIO_TAMAGOTCHI.fondoUrl);
    cargarImagenCache(ESCENARIO_TAMAGOTCHI.propsAlimentos.url);
    cargarImagenCache(ESCENARIO_TAMAGOTCHI.propsRegalos.url);
    if (ESCENARIO_TAMAGOTCHI.usarSpriteAgua && ESCENARIO_TAMAGOTCHI.propsAgua?.url) {
      cargarImagenCache(ESCENARIO_TAMAGOTCHI.propsAgua.url);
    }

    const reportarError = (entrada, url) => {
      if (entrada?.error && !erroresReportados.has(url)) {
        erroresReportados.add(url);
        console.warn(`[Tamagotchi] Sprite faltante o con nombre/extensión distinta: ${url}`);
      }
    };

    const emitir = (x, y, tipo, cant = 5) => {
      for (let i = 0; i < cant; i++) {
        particulas.push({
          x: x + (Math.random() - 0.5) * 90,
          y: y + (Math.random() - 0.5) * 48,
          vx: (Math.random() - 0.5) * 34,
          vy: -32 - Math.random() * 34,
          tipo,
          tam: 10 + Math.random() * 8,
          vida: 0.95 + Math.random() * 0.45
        });
      }
    };

    const pelota = crearMinijuegoPelota({
      areaCaminable,
      emitir,
      alAnotarPase: (pases, tipo) => stateRef.current.alAnotarPasePelota?.(pases, tipo),
      alTerminar: () => stateRef.current.alTerminarJuegoPelota?.()
    });
    const movimiento = crearControladorMovimiento({ estaciones, areaCaminable, pelota });

    const coordenadasStage = (e) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) / rect.width) * STAGE_W,
        y: ((e.clientY - rect.top) / rect.height) * STAGE_H
      };
    };

    const sobreAnimal = (x, y) => Math.hypot(x - pos.x, y - (pos.y - 84)) < 98;

    const onPointerDown = (e) => {
      const p = coordenadasStage(e);
      if (pelota.estaActivo()) {
        const res = pelota.onPointerDown(p);
        if (res === 'drag') {
          canvas.setPointerCapture?.(e.pointerId);
          return;
        }
        if (res === 'toss') return;

        if (sobreAnimal(p.x, p.y)) {
          emitir(p.x, p.y - 10, 'corazon', 3);
        }
        return;
      }

      const tocaAnimal = sobreAnimal(p.x, p.y);
      if (stateRef.current.modoFrotarBano && (tocaAnimal || dentroDe(p.x, p.y, estaciones.banar?.hitbox))) {
        arrastrando = true;
        canvas.setPointerCapture?.(e.pointerId);
        emitir(p.x, p.y, 'burbuja', 7);
        stateRef.current.alFrotarBano?.();
        ultimoFroteTs = performance.now();
        return;
      }

      const regalos = stateRef.current.mascota?.regalos || [];
      const posPelota = layout.regalosPos?.pelota_cuerda;
      if (
        !pelota.estaActivo()
        && regalos.includes('pelota_cuerda')
        && posPelota
        && Math.hypot(p.x - posPelota.x, p.y - posPelota.y) < 34
      ) {
        stateRef.current.alTocarEstacion?.('jugar');
        return;
      }

      for (const id of ['comer', 'beber', 'banar', 'dormir']) {
        if (dentroDe(p.x, p.y, estaciones[id]?.hitbox)) {
          if (tocaAnimal && movimiento.estado.enEstacionActual === id) break;
          stateRef.current.alTocarEstacion?.(id);
          return;
        }
      }

      if (tocaAnimal) {
        arrastrando = true;
        canvas.setPointerCapture?.(e.pointerId);
        emitir(p.x, p.y, 'corazon', 5);
        stateRef.current.alCariciaDirecta?.();
        ultimoFroteTs = performance.now();
        return;
      }

      const acc = stateRef.current.accionVisual;
      if (acc === 'idle' || acc === 'sucio' || acc === 'triste' || acc === 'feliz') {
        movimiento.ponerDestinoLibre(p.x, p.y);
        emitir(movimiento.estado.destino.x, movimiento.estado.destino.y - 6, 'brillo', 3);
      }
    };

    const onPointerMove = (e) => {
      const p = coordenadasStage(e);
      if (pelota.onPointerMove(p)) return;
      if (!arrastrando) return;
      const ahora = performance.now();
      if (ahora - ultimoFroteTs < 240) return;
      const enZonaFrote = sobreAnimal(p.x, p.y)
        || (stateRef.current.modoFrotarBano && dentroDe(p.x, p.y, estaciones.banar?.hitbox));
      if (!enZonaFrote) return;
      ultimoFroteTs = ahora;
      if (stateRef.current.modoFrotarBano) {
        emitir(p.x, p.y, 'burbuja', 6);
        stateRef.current.alFrotarBano?.();
      } else {
        emitir(p.x, p.y, 'corazon', 2);
      }
    };

    const onPointerUp = () => {
      pelota.onPointerUp();
      arrastrando = false;
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);

    const dibujarAguaBebedero = (atm, accion) => {
      const bebiendo = accion === 'beber';
      if (ESCENARIO_TAMAGOTCHI.usarSpriteAgua && ESCENARIO_TAMAGOTCHI.propsAgua?.url) {
        const cfg = ESCENARIO_TAMAGOTCHI.propsAgua;
        const sprite = cargarImagenCache(cfg.url);
        if (imgLista(sprite) && layout.aguaSpritePos) {
          const col = Math.floor(tiempo * (bebiendo ? 7 : 3)) % cfg.cols;
          const fw = sprite.img.naturalWidth / cfg.cols;
          const fh = sprite.img.naturalHeight / cfg.rows;
          const p = layout.aguaSpritePos;
          ctx.save();
          ctx.globalAlpha = atm.oscuridad > 0.6 ? 0.78 : 0.94;
          ctx.drawImage(sprite.img, col * fw, 0, fw, fh, p.x - p.w / 2, p.y - p.h / 2, p.w, p.h);
          ctx.restore();
          return;
        }
        reportarError(sprite, cfg.url);
      }
      if (!layout.aguaPoligono) return;
      const pts = layout.aguaPoligono;
      let cx = 0; let cy = 0;
      let minX = Infinity; let maxX = -Infinity;
      let minY = Infinity; let maxY = -Infinity;
      pts.forEach(([px, py]) => {
        cx += px; cy += py;
        minX = Math.min(minX, px); maxX = Math.max(maxX, px);
        minY = Math.min(minY, py); maxY = Math.max(maxY, py);
      });
      cx /= pts.length; cy /= pts.length;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.closePath();
      const grad = ctx.createLinearGradient(minX, minY, maxX, maxY);
      if (atm.oscuridad >= 0.72) {
        grad.addColorStop(0, 'rgba(30,64,110,0.88)');
        grad.addColorStop(0.55, 'rgba(56,114,168,0.86)');
        grad.addColorStop(1, 'rgba(22,48,86,0.92)');
      } else if (atm.atardecer > 0.25) {
        grad.addColorStop(0, 'rgba(84,152,186,0.86)');
        grad.addColorStop(0.5, 'rgba(214,178,152,0.84)');
        grad.addColorStop(1, 'rgba(58,126,160,0.90)');
      } else {
        grad.addColorStop(0, 'rgba(72,168,206,0.88)');
        grad.addColorStop(0.5, 'rgba(138,214,236,0.90)');
        grad.addColorStop(1, 'rgba(56,146,186,0.92)');
      }
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.clip();
      ctx.strokeStyle = 'rgba(24,54,72,0.48)';
      ctx.lineWidth = 4;
      ctx.stroke();
      const fase = (tiempo * (bebiendo ? 2.6 : 0.75)) % 1;
      for (let i = 0; i < (bebiendo ? 3 : 2); i++) {
        const p = (fase + i / (bebiendo ? 3 : 2)) % 1;
        const rx = (bebiendo ? 7 : 5) + p * (bebiendo ? 30 : 22);
        ctx.strokeStyle = `rgba(235,250,255,${((1 - p) * (bebiendo ? 0.70 : 0.40)).toFixed(2)})`;
        ctx.lineWidth = 1.6;
        ctx.save();
        ctx.translate(cx + (bebiendo ? 12 : 0), cy + (bebiendo ? -2 : 0));
        ctx.rotate(-0.36);
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, rx * 0.28, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      ctx.strokeStyle = 'rgba(255,255,245,0.42)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - 28, cy + 10);
      ctx.lineTo(cx + 12, cy - 5);
      ctx.stroke();
      ctx.restore();
    };

    const dibujarProps = (m, accion, atm, manjarActivo) => {
      dibujarAguaBebedero(atm, accion);
      dibujarAguaTina(
        ctx,
        layout,
        atm,
        tiempo,
        accion === 'banar' || movimiento.estado.enEstacionActual === 'banar'
      );

      const regalos = m?.regalos || [];
      const hojaAlimentos = cargarImagenCache(ESCENARIO_TAMAGOTCHI.propsAlimentos.url);
      const hojaRegalos = cargarImagenCache(ESCENARIO_TAMAGOTCHI.propsRegalos.url);
      reportarError(hojaAlimentos, ESCENARIO_TAMAGOTCHI.propsAlimentos.url);
      reportarError(hojaRegalos, ESCENARIO_TAMAGOTCHI.propsRegalos.url);

      const mostrarComida = accion === 'comer' || (m && m.hambre > 45);
      if (mostrarComida && imgLista(hojaAlimentos)) {
        const col = manjarActivo
          ? ESCENARIO_TAMAGOTCHI.alimentoColPorEspecie.manjar
          : (ESCENARIO_TAMAGOTCHI.alimentoColPorEspecie[m?.especieId]
            ?? ESCENARIO_TAMAGOTCHI.alimentoColPorEspecie.default);
        const fw = hojaAlimentos.img.naturalWidth / ESCENARIO_TAMAGOTCHI.propsAlimentos.cols;
        const fh = hojaAlimentos.img.naturalHeight;
        const c = estaciones.comer;
        ctx.save();
        if (layout.comidaClip) {
          ctx.beginPath();
          ctx.moveTo(layout.comidaClip[0][0], layout.comidaClip[0][1]);
          for (let i = 1; i < layout.comidaClip.length; i++) {
            ctx.lineTo(layout.comidaClip[i][0], layout.comidaClip[i][1]);
          }
          ctx.closePath();
          ctx.clip();
        }
        ctx.translate(c.propX, c.propY);
        if (c.propRot) ctx.rotate(c.propRot);
        if (c.propFlipX && col === 0) ctx.scale(-1, 1);
        ctx.drawImage(hojaAlimentos.img, col * fw, 0, fw, fh, -c.propW / 2, -c.propH / 2, c.propW, c.propH);
        ctx.restore();
      }

      if (imgLista(hojaRegalos)) {
        const fw = hojaRegalos.img.naturalWidth / ESCENARIO_TAMAGOTCHI.propsRegalos.cols;
        const fh = hojaRegalos.img.naturalHeight;
        ['jarron_olivo', 'pelota_cuerda'].forEach((id) => {
          if (!regalos.includes(id)) return;
          if (id === 'pelota_cuerda' && pelota.estaActivo()) return;
          const p = layout.regalosPos[id];
          ctx.drawImage(hojaRegalos.img, ESCENARIO_TAMAGOTCHI.regaloCol[id] * fw, 0, fw, fh, p.x - p.w / 2, p.y - p.h / 2, p.w, p.h);
        });
        if (regalos.includes('lampara_barro')) {
          const lp = layout.lampara;
          const col = ESCENARIO_TAMAGOTCHI.regaloCol.lampara_barro;
          ctx.drawImage(hojaRegalos.img, col * fw, 0, fw, fh, lp.propX - lp.propW / 2, lp.propY - lp.propH / 2, lp.propW, lp.propH);
        }
      }

      if (atm.lamparasIntensidad > 0.12 || atm.hayLluvia) {
        const lp = layout.lampara;
        const flicker = Math.sin(tiempo * 14) * 1.6;
        ctx.save();
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.ellipse(lp.llamaX, lp.llamaY - flicker * 0.4, 4.5, 8 + flicker * 0.4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.ellipse(lp.llamaX, lp.llamaY + 1, 2.2, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    };

    const tick = (ts) => {
      const dt = ultimoTs ? Math.min((ts - ultimoTs) / 1000, 0.05) : 0;
      ultimoTs = ts;
      tiempo += dt;
      tiempoEnAccion += dt;
      const { mascota: m, accionVisual: accProp, usandoManjar: manjar, desbloqueadosCount: cnt } = stateRef.current;

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.clearRect(0, 0, STAGE_W, STAGE_H);
      const atm = obtenerAtmosferaArca(tiempo, cnt);
      dibujarCieloExterior(ctx, layout, atm, tiempo);
      dibujarFondoCalado(ctx, layout, fondoEstado);
      dibujarHazVentana(ctx, layout, atm);

      let accionRender = accProp;
      if (m) {
        accionRender = movimiento.actualizar(
          dt,
          accProp,
          pos,
          Boolean(m.durmiendo),
          stateRef.current.modoPelota
        );
        dibujarProps(m, accionRender, atm, manjar);

        if (accionRender !== ultimaAccionRender) {
          ultimaAccionRender = accionRender;
          tiempoEnAccion = 0;
          frameIdx = 0;
          animTimer = 0;
          if (accionRender === 'feliz' || accionRender === 'abrazo') emitir(pos.x, pos.y - 125, 'corazon', 7);
          if (accionRender === 'banar') emitir(pos.x, pos.y - 95, 'burbuja', 10);
          if (accionRender === 'musica') emitir(pos.x, pos.y - 135, 'nota', 6);
          if (accionRender === 'truco' || accionRender === 'tesoro' || accionRender === 'comer') emitir(pos.x, pos.y - 120, 'brillo', 7);
        }

        const hojaRegalos = cargarImagenCache(ESCENARIO_TAMAGOTCHI.propsRegalos.url);
        const colPelota = ESCENARIO_TAMAGOTCHI.regaloCol.pelota_cuerda;
        const pelotaDetras = pelota.estaActivo() && pelota.obtenerY() < pos.y;
        if (pelotaDetras) pelota.dibujar(ctx, hojaRegalos, colPelota, imgLista);

        const vel = dibujarAnimal(ctx, {
          mascota: m,
          accionActual: accionRender,
          pos,
          escalaActual: movimiento.estado.escalaActual,
          facing: movimiento.estado.facing,
          enEstacionActual: movimiento.estado.enEstacionActual,
          tiempo,
          tiempoAccion: tiempoEnAccion,
          frameIdx,
          layout,
          areaCaminable,
          reportarError
        });

        if (!pelotaDetras && pelota.estaActivo()) pelota.dibujar(ctx, hojaRegalos, colPelota, imgLista);
        animTimer += dt;
        if (animTimer >= vel) {
          animTimer = 0;
          frameIdx = (frameIdx + 1) % 4;
        }
      }

      for (let i = particulas.length - 1; i >= 0; i--) {
        const p = particulas[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vida -= dt;
        if (p.vida <= 0) { particulas.splice(i, 1); continue; }
        ctx.save();
        ctx.globalAlpha = clamp(p.vida, 0, 1);
        if (p.tipo === 'corazon') {
          ctx.fillStyle = '#fb7185';
          ctx.font = `bold ${Math.round(p.tam + 8)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillText('♥', p.x, p.y);
        } else if (p.tipo === 'burbuja') {
          ctx.strokeStyle = '#e0f2fe';
          ctx.fillStyle = 'rgba(186,230,253,0.25)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.tam * 0.65, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else if (p.tipo === 'nota') {
          ctx.fillStyle = '#fde047';
          ctx.font = `bold ${Math.round(p.tam + 8)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillText('♪', p.x, p.y);
        } else {
          ctx.fillStyle = '#fef08a';
          ctx.font = `bold ${Math.round(p.tam + 6)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillText('✦', p.x, p.y);
        }
        ctx.restore();
      }

      dibujarAtmosferaFrontal(ctx, layout, atm, tiempo);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={STAGE_W}
      height={STAGE_H}
      className="w-full h-full object-contain touch-none cursor-pointer"
      aria-label="Escenario HD de cuidado del compañero"
    />
  );
}