/**
 * JACKY RUNWAY relay clock — pure, deterministic and testable without a browser.
 * Each look turns on its own turntable for 11s. At 75% the next look enters
 * from the right while the previous one glides out to the left. A new layer
 * only fades in on its own clock (never a poster or a blank first frame).
 */
export const LOOK_DURATION_MS = 11_000;
export const HANDOFF_RATIO = 0.75;
export const HANDOFF_MS = LOOK_DURATION_MS * HANDOFF_RATIO;
export const EXIT_WINDOW_MS = LOOK_DURATION_MS - HANDOFF_MS;
/** Start Look 01 one complete turntable revolution in, standing front-facing. */
export const START_AGE_MS = 6_200;
export const ENTRY_X = 34;
export const HANDOFF_X = 0;
export const EXIT_X = -40;
export const SLOW_RATE = 0.6;

export interface RelayLayer {
  index: number;
  cycle: number;
  ageMs: number;
  progress: number;
  phase: "entering" | "current" | "exiting";
  x: number;
  opacity: number;
  zIndex: number;
}

export interface RelayFrame {
  elapsedMs: number;
  currentIndex: number;
  currentAgeMs: number;
  currentProgress: number;
  layers: RelayLayer[];
  remainingMs: number;
}

export const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
export const modulo = (value: number, divisor: number) => ((value % divisor) + divisor) % divisor;
export const easeInOutCubic = (t: number) => {
  const x = clamp(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

export function motionFor(progress: number): { x: number; opacity: number } {
  const p = clamp(progress, 0, 0.999999);
  let x: number;
  if (p <= HANDOFF_RATIO) {
    const u = p / HANDOFF_RATIO;
    x = ENTRY_X + (HANDOFF_X - ENTRY_X) * u;
  } else {
    const v = (p - HANDOFF_RATIO) / (1 - HANDOFF_RATIO);
    x = HANDOFF_X + (EXIT_X - HANDOFF_X) * easeInOutCubic(v);
  }
  let opacity = clamp(p / 0.055);
  if (p > HANDOFF_RATIO) {
    const v = (p - HANDOFF_RATIO) / (1 - HANDOFF_RATIO);
    opacity *= 1 - clamp((v - 0.68) / 0.32);
  }
  return { x, opacity };
}

export function getRelayFrame(elapsedMs: number, count: number): RelayFrame {
  if (!Number.isInteger(count) || count < 1) throw new RangeError("count must be a positive integer");
  const elapsed = Number.isFinite(elapsedMs) ? Math.max(0, elapsedMs) : 0;
  const absolute = elapsed + START_AGE_MS;
  const cycle = Math.floor(absolute / HANDOFF_MS);
  const currentAgeMs = clamp(absolute - cycle * HANDOFF_MS, 0, HANDOFF_MS - 0.000001);
  const currentIndex = modulo(cycle, count);
  const make = (layerCycle: number, ageMs: number): RelayLayer => {
    const progress = clamp(ageMs / LOOK_DURATION_MS, 0, 0.999999);
    const motion = motionFor(progress);
    return {
      index: modulo(layerCycle, count),
      cycle: layerCycle,
      ageMs,
      progress,
      phase: progress >= HANDOFF_RATIO ? "exiting" : progress < 0.055 ? "entering" : "current",
      x: motion.x,
      opacity: motion.opacity,
      zIndex: progress >= HANDOFF_RATIO ? 1 : 2,
    };
  };
  const layers: RelayLayer[] = [];
  if (currentAgeMs < EXIT_WINDOW_MS) layers.push(make(cycle - 1, HANDOFF_MS + currentAgeMs));
  layers.push(make(cycle, currentAgeMs));
  return {
    elapsedMs: elapsed,
    currentIndex,
    currentAgeMs,
    currentProgress: currentAgeMs / HANDOFF_MS,
    layers,
    remainingMs: HANDOFF_MS - currentAgeMs,
  };
}

/** Clock value that brings queue position `index` on stage from its front view. */
export function timeForLook(index: number, count: number): number {
  const safeCount = Math.max(1, Math.trunc(count));
  return modulo(Math.trunc(index), safeCount) * HANDOFF_MS;
}

export function advanceRelayClock(
  elapsedMs: number,
  deltaMs: number,
  currentRate: number,
  slow: boolean,
  smoothingMs = 140,
): { elapsedMs: number; rate: number } {
  const dt = Math.max(0, Math.min(deltaMs, 120));
  const target = slow ? SLOW_RATE : 1;
  const blend = 1 - Math.exp(-dt / smoothingMs);
  const rate = currentRate + (target - currentRate) * blend;
  return { elapsedMs: elapsedMs + dt * rate, rate };
}
