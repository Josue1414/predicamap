// src/juego/audioArca.js
export function crearAudioArca() {
  return {
    activo: false,
    ctx: null,
    init() {
      if (!this.ctx && typeof window !== 'undefined') {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    },
    tono(freq, dur, tipo = 'sine', vol = 0.045, delay = 0) {
      if (!this.activo) return;
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = tipo;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(vol, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    },
    chime() {
      this.tono(523.25, 0.14, 'triangle', 0.045, 0);
      this.tono(659.25, 0.16, 'triangle', 0.045, 0.08);
      this.tono(783.99, 0.22, 'triangle', 0.045, 0.16);
    },
    campana() {
      this.tono(880, 0.18, 'triangle', 0.05, 0);
      this.tono(1174.66, 0.25, 'triangle', 0.04, 0.09);
    },
    pop() {
      this.tono(420, 0.08, 'sine', 0.04, 0);
    },
    paloma() {
      this.tono(587.33, 0.18, 'sine', 0.045, 0);
      this.tono(698.46, 0.22, 'sine', 0.045, 0.14);
      this.tono(880.0, 0.30, 'sine', 0.045, 0.28);
    }
  };
}