/**
 * Lightweight, zero-asset Web Audio API ringtone generator for 1:1 audio calls.
 * Fails silently if browser autoplay policy blocks audio before user gesture.
 */
let ringTimer: ReturnType<typeof setInterval> | null = null;
let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx || audioCtx.state === 'closed') {
    try {
      audioCtx = new Ctx();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => undefined);
  }
  return audioCtx;
}

function playToneBurst(freqA: number, freqB: number, durationMs: number, volume: number): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationMs / 1000);
    gain.connect(ctx.destination);

    const oscA = ctx.createOscillator();
    oscA.type = 'sine';
    oscA.frequency.setValueAtTime(freqA, now);
    oscA.connect(gain);

    const oscB = ctx.createOscillator();
    oscB.type = 'sine';
    oscB.frequency.setValueAtTime(freqB, now);
    oscB.connect(gain);

    oscA.start(now);
    oscB.start(now);
    oscA.stop(now + durationMs / 1000 + 0.02);
    oscB.stop(now + durationMs / 1000 + 0.02);
  } catch {
    // Ignore autoplay/audio device restrictions
  }
}

export function startIncomingRingtone(): void {
  stopRingtone();
  playToneBurst(523.25, 659.25, 520, 0.06);
  ringTimer = setInterval(() => {
    playToneBurst(523.25, 659.25, 520, 0.06);
  }, 2000);
}

export function startOutgoingRingtone(): void {
  stopRingtone();
  playToneBurst(440, 480, 650, 0.03);
  ringTimer = setInterval(() => {
    playToneBurst(440, 480, 650, 0.03);
  }, 3000);
}

export function stopRingtone(): void {
  if (ringTimer) {
    clearInterval(ringTimer);
    ringTimer = null;
  }
}
