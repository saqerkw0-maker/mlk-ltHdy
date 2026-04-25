/**
 * Audio unlock utility
 *
 * Mobile browsers (Chrome Android, Safari iOS) block audio playback and
 * Web Speech API until the user has interacted with the page.
 *
 * Call `setupAudioUnlock()` once at app start.  The first click/touch will
 * automatically "warm up" both the Web Audio API context and the Speech
 * Synthesis engine so that subsequent programmatic playback works.
 */

let _unlocked = false;

export function isAudioUnlocked(): boolean {
  return _unlocked;
}

function doUnlock(): void {
  if (_unlocked) return;
  _unlocked = true;

  // ── 1. Resume / create Web Audio Context ──────────────────────────────
  try {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (Ctor) {
      const ctx = new Ctor();
      ctx.resume().catch(() => {});
      // Dispose after a moment — we just needed to un-suspend it
      setTimeout(() => ctx.close().catch(() => {}), 800);
    }
  } catch {}

  // ── 2. Pre-warm Speech Synthesis ──────────────────────────────────────
  // Speaking a zero-width-space with volume=0 inside a user-gesture
  // callback is the standard trick to unlock the speech engine on mobile.
  if ('speechSynthesis' in window) {
    try {
      window.speechSynthesis.getVoices(); // trigger async voice load
      const warmUp       = new SpeechSynthesisUtterance('\u00a0'); // non-breaking space
      warmUp.volume      = 0;
      warmUp.lang        = 'ar-SA';
      warmUp.rate        = 1;
      window.speechSynthesis.speak(warmUp);
      // Cancel shortly after — we just needed the gesture context, not actual audio
      setTimeout(() => {
        try { window.speechSynthesis.cancel(); } catch {}
      }, 300);
    } catch {}
  }
}

/**
 * Register one-time click + touch listeners that will unlock audio.
 * Returns a cleanup function.
 */
export function setupAudioUnlock(): () => void {
  const handler = () => doUnlock();
  document.addEventListener('click',      handler, { capture: true, once: true });
  document.addEventListener('touchstart', handler, { capture: true, once: true });
  document.addEventListener('keydown',    handler, { capture: true, once: true });
  return () => {
    document.removeEventListener('click',      handler, { capture: true });
    document.removeEventListener('touchstart', handler, { capture: true });
    document.removeEventListener('keydown',    handler, { capture: true });
  };
}

/**
 * Call this directly to unlock immediately (e.g. inside a button onClick).
 */
export function unlockAudioNow(): void {
  doUnlock();
}
