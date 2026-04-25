import { useRef, useCallback } from 'react';

type SoundType = 'start' | 'tick' | 'correct' | 'wrong' | 'win' | 'countdown';

export function useSound(enabled: boolean) {
  const audioCtxRef = useRef<AudioContext | null>(null);

  const getAudioCtx = useCallback(() => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    }
    return audioCtxRef.current;
  }, []);

  const playTone = useCallback((freq: number, duration: number, type: OscillatorType = 'sine', volume = 0.3) => {
    if (!enabled) return;
    try {
      const ctx = getAudioCtx();
      const oscillator = ctx.createOscillator();
      const gainNode = ctx.createGain();
      oscillator.connect(gainNode);
      gainNode.connect(ctx.destination);
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(freq, ctx.currentTime);
      gainNode.gain.setValueAtTime(volume, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      oscillator.start(ctx.currentTime);
      oscillator.stop(ctx.currentTime + duration);
    } catch {}
  }, [enabled, getAudioCtx]);

  const playChord = useCallback((freqs: number[], duration: number, type: OscillatorType = 'sine', volume = 0.2) => {
    freqs.forEach(f => playTone(f, duration, type, volume));
  }, [playTone]);

  const play = useCallback((sound: SoundType) => {
    if (!enabled) return;
    switch (sound) {
      case 'start':
        playTone(523, 0.15, 'sine', 0.3);
        setTimeout(() => playTone(659, 0.15, 'sine', 0.3), 150);
        setTimeout(() => playTone(784, 0.3, 'sine', 0.35), 300);
        break;
      case 'tick':
        playTone(800, 0.08, 'square', 0.15);
        break;
      case 'countdown':
        playTone(440, 0.12, 'square', 0.25);
        break;
      case 'correct':
        playTone(523, 0.1, 'sine', 0.3);
        setTimeout(() => playChord([659, 784, 1047], 0.5, 'sine', 0.25), 100);
        break;
      case 'wrong':
        playTone(200, 0.15, 'sawtooth', 0.3);
        setTimeout(() => playTone(150, 0.25, 'sawtooth', 0.25), 150);
        break;
      case 'win':
        [0, 100, 200, 350, 500].forEach((t, i) => {
          setTimeout(() => playChord([523 + i * 80, 659 + i * 60, 784 + i * 40], 0.4, 'sine', 0.2), t);
        });
        break;
    }
  }, [enabled, playTone, playChord]);

  return { play };
}
