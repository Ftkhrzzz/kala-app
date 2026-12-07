import confetti from "canvas-confetti";

const HUG_COLORS = ["#FB7185", "#F43F5E", "#EC4899", "#FDA4AF"];
const HEART_SVG_PATH =
  "M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z";

let cachedHeartShape: confetti.Shape | null = null;

function getHeartShape(): confetti.Shape {
  if (cachedHeartShape) return cachedHeartShape;
  try {
    if (typeof confetti.shapeFromPath === "function") {
      cachedHeartShape = confetti.shapeFromPath({ path: HEART_SVG_PATH });
      return cachedHeartShape;
    }
  } catch {
    // Fallback gracefully if Path2D/shapeFromPath is unsupported
  }
  return "circle";
}

export interface HugHeartOptions {
  originY?: number;
  intensity?: "send" | "reply";
}

/**
 * Triggers gentle floating heart particles instead of generic party confetti.
 */
export function triggerHugHearts(options?: HugHeartOptions): void {
  if (typeof window === "undefined") return;

  const originY = options?.originY ?? 0.8;
  const isReply = options?.intensity === "reply";
  const heartShape = getHeartShape();

  const baseOptions: confetti.Options = {
    origin: { x: 0.5, y: originY },
    colors: HUG_COLORS,
    shapes: [heartShape],
    flat: true,
    disableForReducedMotion: true,
    zIndex: 9999,
  };

  confetti({
    ...baseOptions,
    particleCount: isReply ? 26 : 18,
    spread: isReply ? 68 : 54,
    startVelocity: isReply ? 26 : 22,
    scalar: 1.5,
    gravity: 0.48,
    decay: 0.92,
    ticks: 150,
  });

  window.setTimeout(() => {
    confetti({
      ...baseOptions,
      particleCount: isReply ? 14 : 10,
      spread: isReply ? 80 : 66,
      startVelocity: 17,
      scalar: 1.0,
      gravity: 0.38,
      decay: 0.92,
      ticks: 130,
    });
  }, 150);
}
