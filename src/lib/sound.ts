export type SoundEffect = "hug" | "battery" | "notify" | "success";

const SOUND_STORAGE_KEY = "kala_sound_enabled";

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;

  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === "suspended") {
    void sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function isSoundEnabled(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const val = localStorage.getItem(SOUND_STORAGE_KEY);
    return val === null ? true : val === "true";
  } catch {
    return true;
  }
}

export function setSoundEnabled(enabled: boolean): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(SOUND_STORAGE_KEY, String(enabled));
  } catch {
    // ignore storage quota/privacy mode errors
  }
}

interface ToneSpec {
  freq: number;
  delay: number;
  duration: number;
  gain: number;
  type: OscillatorType;
}

const SOUND_PATTERNS: Record<SoundEffect, ToneSpec[]> = {
  // Hangat & lembut saat pelukan
  hug: [
    { freq: 523.25, delay: 0, duration: 0.28, gain: 0.13, type: "sine" },
    { freq: 659.25, delay: 0.085, duration: 0.3, gain: 0.13, type: "sine" },
    { freq: 783.99, delay: 0.17, duration: 0.36, gain: 0.14, type: "sine" },
  ],
  // Naik jernih saat baterai hati diisi / pulih
  battery: [
    { freq: 587.33, delay: 0, duration: 0.14, gain: 0.1, type: "triangle" },
    { freq: 739.99, delay: 0.065, duration: 0.15, gain: 0.11, type: "triangle" },
    { freq: 880.0, delay: 0.13, duration: 0.16, gain: 0.12, type: "sine" },
    { freq: 1174.66, delay: 0.195, duration: 0.28, gain: 0.14, type: "sine" },
  ],
  // Ding minimalis saat notif penting masuk
  notify: [
    { freq: 880.0, delay: 0, duration: 0.18, gain: 0.12, type: "sine" },
    { freq: 1174.66, delay: 0.09, duration: 0.25, gain: 0.12, type: "sine" },
  ],
  // Resolusi ceria saat target / kesepakatan selesai
  success: [
    { freq: 523.25, delay: 0, duration: 0.16, gain: 0.12, type: "sine" },
    { freq: 659.25, delay: 0.075, duration: 0.18, gain: 0.12, type: "sine" },
    { freq: 1046.5, delay: 0.15, duration: 0.3, gain: 0.13, type: "sine" },
  ],
};

export function playSound(effect: SoundEffect): void {
  if (!isSoundEnabled()) return;

  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = SOUND_PATTERNS[effect];

    for (const note of notes) {
      const start = now + note.delay;
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();

      osc.type = note.type;
      osc.frequency.setValueAtTime(note.freq, start);

      gainNode.gain.setValueAtTime(0.0001, start);
      gainNode.gain.exponentialRampToValueAtTime(note.gain, start + 0.015);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, start + note.duration);

      osc.connect(gainNode);
      gainNode.connect(ctx.destination);

      osc.start(start);
      osc.stop(start + note.duration + 0.02);
    }
  } catch {
    // Abaikan error Web Audio pada browser yang membatasi audio
  }
}
