/**
 * OPEN RUNWAY — deterministic relay engine.
 *
 * This module contains no DOM or media elements: it is the pure timing model
 * behind the real double-<video> relay in the app, inspired by the source tutorial:
 *
 *   one look enters from the right while the previous look dissolves out.
 *   the next look starts at HANDOFF_RATIO of the current look's lifetime.
 *
 * Every function in this file is pure: given a clock value in milliseconds it
 * returns the exact layers that should be on stage.  That makes hand-offs
 * testable without a browser, a timer or a single rAF tick.
 */

export const DEFAULT_DURATION_MS = 10_500;
export const DEFAULT_HANDOFF_RATIO = 0.75;
/** Playback-rate multiplier smoothly approached while hovering over the runway. */
export const SLOW_PLAYBACK_RATE = 0.6;

/** Horizontal offsets are percentages of the video layer's own width. */
export const ENTRY_X = 12;
export const HANDOFF_X = -2;
/**
 * The old whole-frame clip keeps drifting a little further left while it
 * dissolves, but never crosses the editorial column. Fading in place reads far
 * cleaner than sliding a giant close-up across the page text.
 */
export const EXIT_X = -6;

const ENTRANCE_FADE = 0.055;
/**
 * Whole-frame video layers need a gentler cross-dissolve than transparent
 * cut-outs. The outgoing look holds its full opacity briefly after the hand-off
 * while the incoming <video> decodes its first real frame, then dissolves over
 * the next span. With the defaults that is: hold ~1.26s, dissolve ~1.16s —
 * enough for a freshly mounted local clip to reach its first real frame.
 */
const EXIT_FADE_DELAY = 0.12;
const EXIT_FADE_SPAN = 0.11;

export interface RunwayConfig {
  count: number;
  durationMs?: number;
  handoffRatio?: number;
  /** Initial age as a fraction of one full lifetime. 0.25 = already on stage. */
  startAgeRatio?: number;
}

export interface RunwayLayer {
  /** Logical position in the queue, always in [0, count). */
  index: number;
  /** Monotonic performance/cycle number. Used as a React key so old layers never recycle in place. */
  cycle: number;
  /** Age of this layer's lifetime in ms, in [0, durationMs). */
  ageMs: number;
  /** Normalized age in [0, 1). */
  progress: number;
  /** Whether this layer is still "the current look" or is leaving left. */
  phase: "entering" | "current" | "exiting";
  x: number;
  y: number;
  scale: number;
  opacity: number;
  zIndex: number;
}

export interface RunwayFrame {
  /** Virtual clock in ms. */
  elapsedMs: number;
  /** Queue position of the look that owns the editorial information. */
  currentIndex: number;
  /** Age of the current look in ms, in [0, handoffMs). */
  currentAgeMs: number;
  /** How far the current look has advanced before the next hand-off, in [0, 1). */
  currentProgress: number;
  /** One or two layers, ordered oldest first so the newest paints on top. */
  layers: RunwayLayer[];
  durationMs: number;
  handoffRatio: number;
  handoffMs: number;
  remainingMs: number;
}

export class RunwayConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RunwayConfigError";
  }
}

export function clamp(value: number, min = 0, max = 1): number {
  return Math.min(max, Math.max(min, value));
}

export function modulo(value: number, divisor: number): number {
  return ((value % divisor) + divisor) % divisor;
}

export function easeInOutCubic(t: number): number {
  const x = clamp(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function easeOutCubic(t: number): number {
  const x = clamp(t);
  return 1 - Math.pow(1 - x, 3);
}

function resolveConfig(config: RunwayConfig): Required<RunwayConfig> {
  const {
    count,
    durationMs = DEFAULT_DURATION_MS,
    handoffRatio = DEFAULT_HANDOFF_RATIO,
    startAgeRatio = 0.25,
  } = config;

  if (!Number.isInteger(count) || count < 1) {
    throw new RunwayConfigError("count must be an integer of at least 1");
  }
  if (!Number.isFinite(durationMs) || durationMs < 1_000) {
    throw new RunwayConfigError("durationMs must be finite and at least 1000");
  }
  if (!Number.isFinite(handoffRatio) || handoffRatio <= 0.5 || handoffRatio >= 1) {
    throw new RunwayConfigError("handoffRatio must be strictly between 0.5 and 1");
  }
  if (!Number.isFinite(startAgeRatio) || startAgeRatio < 0 || startAgeRatio >= handoffRatio) {
    throw new RunwayConfigError("startAgeRatio must be in [0, handoffRatio)");
  }

  return { count, durationMs, handoffRatio, startAgeRatio };
}

/** Position and opacity as a pure function of normalized lifetime. */
export function layerMotion(progress: number, handoffRatio: number): Pick<RunwayLayer, "x" | "y" | "scale" | "opacity"> {
  const p = clamp(progress, 0, 1);
  let x: number;
  if (p <= handoffRatio) {
    // Slow, constant runway walk from the right toward centre-left.
    const u = handoffRatio === 0 ? 1 : p / handoffRatio;
    x = ENTRY_X + (HANDOFF_X - ENTRY_X) * u;
  } else {
    // The outgoing look accelerates left, clearing the stage for the next one.
    const v = (p - handoffRatio) / (1 - handoffRatio);
    x = HANDOFF_X + (EXIT_X - HANDOFF_X) * easeInOutCubic(v);
  }

  const fadeIn = clamp(p / ENTRANCE_FADE);
  const remaining = 1 - handoffRatio;
  const hold = Math.min(EXIT_FADE_DELAY, remaining * 0.48);
  const span = Math.min(EXIT_FADE_SPAN, remaining - hold);
  const fadeOutStart = handoffRatio + hold;
  const fadeOutEnd = fadeOutStart + span;
  const fadeOut = p <= fadeOutStart ? 1 : clamp((fadeOutEnd - p) / span);
  const opacity = Math.min(fadeIn, fadeOut);
  const settle = easeOutCubic(clamp(p / Math.max(handoffRatio, 0.001)));
  const scale = 0.955 + 0.045 * settle;
  // A barely perceptible sway keeps the paper-couture alive without distracting.
  const sway = Math.sin(p * Math.PI * 2) * 0.7;
  return { x, y: sway, scale, opacity };
}

/** Virtual clock value that puts `queueIndex` on stage as the current look. */
export function timeForLook(queueIndex: number, config: RunwayConfig): number {
  const { durationMs, handoffRatio } = resolveConfig(config);
  let index = queueIndex;
  if (!Number.isFinite(index) || index < 0) index = 0;
  const handoffMs = durationMs * handoffRatio;
  // getRunwayFrame(t) adds startAgeRatio * D to t before splitting into cycles.
  // At t = target * handoffMs that offset is exactly the new look's starting age.
  // Keeping the same offset as frame zero makes prev/next feel like real hand-offs.
  return index * handoffMs;
}

/**
 * Return everything the stage needs to paint at `elapsedMs`.
 *
 * @example getRunwayFrame(0, { count: 4 }) -> currentIndex 0, age = 0.25D
 */
export function getRunwayFrame(elapsedMs: number, rawConfig: RunwayConfig): RunwayFrame {
  const config = resolveConfig(rawConfig);
  const { count, durationMs, handoffRatio, startAgeRatio } = config;
  const handoffMs = durationMs * handoffRatio;
  const exitWindowMs = durationMs - handoffMs;
  const startOffsetMs = startAgeRatio * durationMs;

  // Look j starts at j * handoffMs - startOffsetMs and lives for durationMs.
  // Therefore the current cycle number is floor((elapsed + startOffset) / handoffMs).
  const elapsed = Number.isFinite(elapsedMs) ? elapsedMs : 0;
  const cycle = Math.floor((elapsed + startOffsetMs) / handoffMs);
  const currentAgeMs = clamp(elapsed + startOffsetMs - cycle * handoffMs, 0, handoffMs - 0.000001);
  const currentIndex = modulo(cycle, count);
  const currentProgress = currentAgeMs / handoffMs;

  const layers: RunwayLayer[] = [];

  const makeLayer = (layerCycle: number, ageMs: number): RunwayLayer => {
    const progress = clamp(ageMs / durationMs, 0, 0.999999);
    const motion = layerMotion(progress, handoffRatio);
    const phase: RunwayLayer["phase"] =
      progress >= handoffRatio ? "exiting" : progress < 0.12 ? "entering" : "current";
    return {
      index: modulo(layerCycle, count),
      cycle: layerCycle,
      ageMs,
      progress,
      phase,
      x: motion.x,
      y: motion.y,
      scale: motion.scale,
      opacity: motion.opacity,
      // The look that owns the editorial info always paints above the outgoing one.
      zIndex: phase === "exiting" ? 1 : 2,
    };
  };

  // The previous look keeps exiting for `exitWindowMs` while the new one walks in.
  if (currentAgeMs < exitWindowMs) {
    const previousAge = handoffMs + currentAgeMs;
    if (previousAge < durationMs) layers.push(makeLayer(cycle - 1, previousAge));
  }
  layers.push(makeLayer(cycle, currentAgeMs));

  return {
    elapsedMs: elapsed,
    currentIndex,
    currentAgeMs,
    currentProgress: clamp(currentProgress, 0, 0.999999),
    layers,
    durationMs,
    handoffRatio,
    handoffMs,
    remainingMs: Math.max(0, handoffMs - currentAgeMs),
  };
}

/**
 * Advance a virtual clock by a real frame delta while smoothly approaching the
 * requested playback rate.  Kept pure so hover-slowdown behaviour can be unit
 * tested alongside the hand-off geometry.
 */
export function advanceClock(
  elapsedMs: number,
  deltaMs: number,
  currentRate: number,
  slow: boolean,
  smoothingMs = 140,
): { elapsedMs: number; rate: number } {
  const dt = Math.max(0, Math.min(deltaMs, 120));
  const target = slow ? SLOW_PLAYBACK_RATE : 1;
  const blend = 1 - Math.exp(-dt / smoothingMs);
  const rate = currentRate + (target - currentRate) * blend;
  return { elapsedMs: elapsedMs + dt * rate, rate };
}

/** Evenly spaced percentages for the tiny progress indicator. */
export function stageProgress(elapsedMs: number, config: RunwayConfig): number {
  const frame = getRunwayFrame(elapsedMs, config);
  const cycle = Math.floor((frame.elapsedMs + (config.startAgeRatio ?? 0.25) * frame.durationMs) / frame.handoffMs);
  const count = config.count;
  // Total traversed / full rotation.
  const position = (modulo(cycle, count) + frame.currentProgress) / count;
  return clamp(position);
}
