import { useRef, useCallback } from 'react';
import type { GameSettings, SfxEvent } from '../types';

export type { SfxEvent };

export function useSound(settings: Pick<GameSettings, 'soundEnabled' | 'sfxEnabled' | 'soundVolume' | 'customSfx'>) {
  const audioCtxRef = useRef<AudioContext | null>(null);

  const getCtx = useCallback((): AudioContext | null => {
    if (!settings.soundEnabled || !(settings.sfxEnabled ?? true)) return null;
    try {
      if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
        audioCtxRef.current = new (
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
        )();
      }
      if (audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume();
      }
      return audioCtxRef.current;
    } catch { return null; }
  }, [settings.soundEnabled, settings.sfxEnabled]);

  const masterVol = Math.max(0, Math.min(1, settings.soundVolume ?? 0.72));

  // ── Tone: single oscillator with linear ADSR envelope ──
  const tone = useCallback((
    ctx: AudioContext,
    freq: number, startSec: number, durSec: number, vol: number,
    type: OscillatorType = 'sine',
    freqEnd?: number,
    attackSec = 0.01,
  ) => {
    try {
      const osc  = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = type;
      const t0 = ctx.currentTime + startSec;
      osc.frequency.setValueAtTime(freq, t0);
      if (freqEnd !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), t0 + durSec);
      }
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(vol, t0 + attackSec);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + durSec);
      osc.start(t0);
      osc.stop(t0 + durSec + 0.05);
    } catch {}
  }, []);

  // ── Noise burst (filtered white noise for drums / whooshes) ──
  const noise = useCallback((
    ctx: AudioContext,
    startSec: number, durSec: number, vol: number,
    filterType: BiquadFilterType = 'bandpass',
    filterFreq = 800, filterQ = 1,
  ) => {
    try {
      const bufSize = Math.ceil(ctx.sampleRate * (durSec + 0.05));
      const buf     = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data    = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
      const src    = ctx.createBufferSource();
      src.buffer   = buf;
      const filter = ctx.createBiquadFilter();
      filter.type            = filterType;
      filter.frequency.value = filterFreq;
      filter.Q.value         = filterQ;
      const gain = ctx.createGain();
      const t0   = ctx.currentTime + startSec;
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(vol, t0 + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + durSec);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(t0);
      src.stop(t0 + durSec + 0.05);
    } catch {}
  }, []);

  // ── Play a data-URL audio file ──
  const playAudioData = useCallback((data: string, vol: number): boolean => {
    try {
      const audio = new Audio(data);
      audio.volume = Math.max(0, Math.min(1, vol));
      audio.play();
      return true;
    } catch { return false; }
  }, []);

  const play = useCallback((event: SfxEvent) => {
    if (!settings.soundEnabled || !(settings.sfxEnabled ?? true)) return;

    const v   = masterVol;
    const sfx = settings.customSfx ?? {};

    // Custom upload takes priority
    if (sfx[event]) { playAudioData(sfx[event]!, v); return; }

    const ctx = getCtx();
    if (!ctx) return;

    switch (event) {

      // ── بداية الجولة ──────────────────────────────────
      case 'roundStart': {
        // Deep kick
        tone(ctx, 90, 0,    0.35, v * 0.75, 'sine', 40);
        noise(ctx,    0,    0.09, v * 0.45, 'bandpass', 140, 0.8);
        // Ascending arpeggio (خماسي)
        [330, 415, 494, 622, 784].forEach((f, i) =>
          tone(ctx, f, 0.12 + i * 0.08, 0.22, v * 0.28, 'sine')
        );
        // Bright whoosh at end
        tone(ctx,  784, 0.60, 0.45, v * 0.32, 'sine');
        noise(ctx,      0.60, 0.22, v * 0.18, 'highpass', 1800, 0.5);
        break;
      }

      // ── إجابة صحيحة ───────────────────────────────────
      case 'correct': {
        tone(ctx,  523, 0,    0.12, v * 0.38, 'sine');
        tone(ctx,  659, 0.09, 0.14, v * 0.32, 'sine');
        // Victory chord
        [523, 659, 784, 1047].forEach(f =>
          tone(ctx, f, 0.20, 0.55, v * 0.22, 'sine')
        );
        tone(ctx, 1047, 0.20, 0.50, v * 0.15, 'triangle');
        tone(ctx, 1568, 0.20, 0.35, v * 0.08, 'triangle');
        break;
      }

      // ── إجابة خاطئة ───────────────────────────────────
      case 'wrong': {
        tone(ctx,  180, 0,    0.18, v * 0.48, 'sawtooth', 110);
        tone(ctx,  130, 0.15, 0.32, v * 0.38, 'sawtooth', 80);
        noise(ctx,      0,    0.10, v * 0.22, 'lowpass', 200, 0.8);
        break;
      }

      // ── إعلان الأسرع ──────────────────────────────────
      case 'fastestReveal': {
        // Dramatic kick + tom roll
        tone(ctx, 75,  0,    0.40, v * 0.85, 'sine', 38);
        noise(ctx,     0,    0.13, v * 0.55, 'bandpass', 160, 0.9);
        noise(ctx,     0.10, 0.08, v * 0.30, 'bandpass', 300, 0.7);
        // Rapid ascending scale (رياضي براق)
        [294, 370, 440, 523, 587, 698, 784].forEach((f, i) =>
          tone(ctx, f, 0.18 + i * 0.065, 0.22, v * 0.30, 'sine')
        );
        // Triumphant chord – full
        [587, 740, 880, 1047, 1175].forEach(f =>
          tone(ctx, f, 0.70, 1.30, v * 0.26, 'sine')
        );
        // Shimmer overtones
        [1760, 2093].forEach(f =>
          tone(ctx, f, 0.70, 0.90, v * 0.09, 'triangle')
        );
        // Second hit for emphasis
        tone(ctx,  75, 0.72, 0.30, v * 0.45, 'sine', 40);
        noise(ctx,     0.72, 0.10, v * 0.30, 'bandpass', 160, 0.9);
        break;
      }

      // ── فوز المركز الأول ──────────────────────────────
      case 'winner': {
        // Fanfare melody
        const fanfare = [
          [392, 0,    0.22], [392, 0.22, 0.10], [392, 0.32, 0.10],
          [523, 0.44, 0.30], [494, 0.76, 0.15], [440, 0.93, 0.15],
          [523, 1.10, 0.70],
        ] as const;
        fanfare.forEach(([f, t, d]) => tone(ctx, f, t, d, v * 0.45, 'sine'));
        // Harmonic bass
        fanfare.forEach(([f, t, d]) => tone(ctx, f / 2, t, d, v * 0.18, 'sine'));
        // Chord hits
        [0, 0.44, 1.10].forEach(t =>
          [523, 659, 784].forEach(f => tone(ctx, f, t, 0.18, v * 0.14, 'triangle'))
        );
        // Grand final chord
        [523, 659, 784, 1047, 1318].forEach(f =>
          tone(ctx, f, 1.10, 1.10, v * 0.20, 'sine')
        );
        break;
      }

      // ── نهاية المسابقة ────────────────────────────────
      case 'gameEnd': {
        // Slow majestic build
        [0, 0.35, 0.70, 1.10, 1.55].forEach((t, i) => {
          const base = 196 + i * 65;
          [base, base * 1.25, base * 1.5, base * 2].forEach(f =>
            tone(ctx, f, t, 1.40, v * (0.12 + i * 0.04), 'sine')
          );
        });
        // Grand finale chord + noise swell
        [523, 659, 784, 1047, 1318, 1568].forEach(f =>
          tone(ctx, f, 2.05, 2.50, v * 0.20, 'sine')
        );
        noise(ctx, 2.05, 0.40, v * 0.28, 'bandpass', 600, 0.8);
        tone(ctx, 80, 2.05, 0.50, v * 0.70, 'sine', 40);
        break;
      }

      // ── نبضة المؤقت ───────────────────────────────────
      case 'tick':
        tone(ctx, 920, 0, 0.055, v * 0.15, 'square');
        break;

      // ── العد التنازلي ─────────────────────────────────
      case 'countdown':
        tone(ctx, 460, 0, 0.09, v * 0.28, 'square');
        tone(ctx, 320, 0, 0.09, v * 0.08, 'sine');
        break;
    }
  }, [settings, masterVol, tone, noise, playAudioData, getCtx]);

  return { play };
}
