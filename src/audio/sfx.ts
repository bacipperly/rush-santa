// Procedural sound effects with the Web Audio API (SFX-01). No audio files.
import { loadSave } from '../state';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let muted = loadSave().muted;

/** Must be called from a tap: Safari won't play sound until then (SFX-01). */
export function unlockAudio(): void {
  try {
    if (!ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.8;
      master.connect(ctx.destination);
      // iOS: play a silent buffer inside the gesture to fully unlock output
      const buf = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(master);
      src.start(0);
    }
    if (ctx.state === 'suspended') void ctx.resume();
  } catch {
    // no audio available: game still plays
  }
}

export function suspendAudio(): void {
  if (ctx && ctx.state === 'running') void ctx.suspend();
}

export function setMuted(m: boolean): void {
  muted = m;
  if (master && ctx) master.gain.setTargetAtTime(m ? 0 : 0.8, ctx.currentTime, 0.02);
}

export function isMuted(): boolean {
  return muted;
}

function ready(): AudioContext | null {
  if (!ctx || !master || ctx.state !== 'running') return null;
  return ctx;
}

function tone(freq: number, dur: number, opts: { type?: OscillatorType; vol?: number; at?: number; slideTo?: number; attack?: number } = {}): void {
  const c = ready();
  if (!c || !master) return;
  const t0 = c.currentTime + (opts.at ?? 0);
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = opts.type ?? 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  if (opts.slideTo) osc.frequency.exponentialRampToValueAtTime(opts.slideTo, t0 + dur);
  const vol = opts.vol ?? 0.2;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + (opts.attack ?? 0.01));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(dur: number, opts: { vol?: number; at?: number; freq?: number; q?: number; slideTo?: number } = {}): void {
  const c = ready();
  if (!c || !master) return;
  const t0 = c.currentTime + (opts.at ?? 0);
  const len = Math.max(1, Math.floor(c.sampleRate * dur));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.setValueAtTime(opts.freq ?? 1200, t0);
  if (opts.slideTo) f.frequency.exponentialRampToValueAtTime(opts.slideTo, t0 + dur);
  f.Q.value = opts.q ?? 1;
  const g = c.createGain();
  const vol = opts.vol ?? 0.2;
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f).connect(g).connect(master);
  src.start(t0);
}

function bell(freq: number, at = 0, vol = 0.12): void {
  tone(freq, 0.5, { type: 'triangle', vol, at });
  tone(freq * 2.76, 0.25, { type: 'sine', vol: vol * 0.4, at });
}

export const sfx = {
  /** Button press confirmation (FLY-02). */
  tick: () => tone(1500, 0.05, { type: 'square', vol: 0.06 }),
  whoosh: () => noise(0.35, { vol: 0.25, freq: 600, slideTo: 2400, q: 2 }),
  poof: () => {
    noise(0.4, { vol: 0.35, freq: 900, slideTo: 300, q: 0.8 });
    bell(1318, 0.05);
    bell(1760, 0.12);
  },
  boing: () => tone(220, 0.35, { type: 'triangle', vol: 0.25, slideTo: 520 }),
  boop: () => tone(660, 0.14, { type: 'sine', vol: 0.2, slideTo: 440 }),
  star: () => {
    bell(1568, 0, 0.1);
    bell(2093, 0.07, 0.1);
  },
  cloud: () => noise(0.5, { vol: 0.2, freq: 400, q: 0.5 }),
  jingle: () => {
    [0, 0.12, 0.24, 0.36, 0.48].forEach((t, i) => bell([1047, 1175, 1319, 1568, 2093][i], t));
  },
  countTick: () => tone(1200 + Math.random() * 300, 0.06, { type: 'triangle', vol: 0.07 }),
  hoHo: () => {
    [0, 0.28, 0.56].forEach((t) => {
      tone(150, 0.22, { type: 'sawtooth', vol: 0.12, at: t, slideTo: 120 });
      noise(0.15, { vol: 0.08, at: t, freq: 500 });
    });
  },
  rooster: () => {
    tone(700, 0.15, { type: 'sawtooth', vol: 0.06, slideTo: 900 });
    tone(900, 0.2, { type: 'sawtooth', vol: 0.06, at: 0.15, slideTo: 1100 });
    tone(1100, 0.5, { type: 'sawtooth', vol: 0.06, at: 0.35, slideTo: 700 });
  },
  land: () => {
    noise(0.6, { vol: 0.3, freq: 300, slideTo: 150, q: 0.7 });
    bell(784, 0.1);
    bell(1047, 0.25);
  },
  sunrise: () => {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.9, { type: 'sine', vol: 0.1, at: i * 0.18, attack: 0.1 }));
  },
  cheer: () => {
    [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6].forEach((t) => bell(1047 + Math.random() * 1000, t, 0.08));
  },
};
