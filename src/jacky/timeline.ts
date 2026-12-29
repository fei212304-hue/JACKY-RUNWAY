/**
 * JACKY RUNWAY — stage timeline.
 *
 * Same rules as the reference implementation: a look lives for its full
 * duration, and at HANDOFF_RATIO (75%) of its life the next look takes over
 * the left column and the previous one keeps playing out (walking off or
 * sliding left) until its own duration is over. At most two layers exist.
 *
 * Works for both stage modes:
 *  - video: durations come from the real <video> metadata (white studio / alpha WebM)
 *  - turntable fallback: durations are 11 000 ms and each layer slides like a look entering from the right
 */
import { clamp, modulo, motionFor } from "./relay";

export const HANDOFF_RATIO = 0.75;
export const TURNTABLE_DURATION_MS = 11_000;
export const VIDEO_FALLBACK_MS = 12_000;
export const VIDEO_START_AGE_MS = 3000;
export const TURNTABLE_START_AGE_MS = 6200;

export interface StageLayer {
  index: number;
  cycle: number;
  ageMs: number;
  progress: number;
  phase: "entering" | "current" | "exiting";
  /** Horizontal offset in % of stage (turntable fallback only; video layers stay at 0). */
  x: number;
  opacity: number;
  zIndex: number;
}

export interface StageFrame {
  elapsedMs: number;
  currentIndex: number;
  currentAgeMs: number;
  currentProgress: number;
  /** 0..1 across the whole filtered collection (used by the progress bar). */
  overallProgress: number;
  layers: StageLayer[];
  remainingMs: number;
}

export interface TimelineOptions {
  /** Pre-roll inside the first look so first paint is never an empty frame. */
  startAgeMs?: number;
  handoffRatio?: number;
  /** Turntable fallback slides layers in/out; video layers move inside their own frames. */
  slide?: boolean;
  fadeInMs?: number;
}

const FADE_MS = 260;

export function normaliseDurations(durationsMs: number[]): number[] {
  const clean = durationsMs.map((value) => (Number.isFinite(value) && value > 0 ? Math.min(value, 600_000) : VIDEO_FALLBACK_MS));
  return clean.length ? clean : [VIDEO_FALLBACK_MS];
}

export function getStageFrame(elapsedMs: number, durationsMs: number[], options: TimelineOptions = {}): StageFrame {
  const durations = normaliseDurations(durationsMs);
  const count = durations.length;
  const ratio = options.handoffRatio ?? HANDOFF_RATIO;
  const startAge = Math.max(0, options.startAgeMs ?? 0);
  const slide = options.slide ?? false;
  const fadeIn = Math.max(1, options.fadeInMs ?? FADE_MS);
  const elapsed = Number.isFinite(elapsedMs) ? Math.max(0, elapsedMs) : 0;
  const absolute = elapsed + startAge;

  if (count === 1) {
    const d = durations[0];
    const cycle = Math.floor(absolute / d);
    const age = absolute - cycle * d;
    const progress = clamp(age / d, 0, 0.999999);
    const layer: StageLayer = {
      index: 0,
      cycle,
      ageMs: age,
      progress,
      phase: progress < 0.055 ? "entering" : "current",
      x: 0,
      opacity: 1,
      zIndex: 2,
    };
    return { elapsedMs: elapsed, currentIndex: 0, currentAgeMs: age, currentProgress: progress, overallProgress: progress, layers: [layer], remainingMs: d - age };
  }

  // Locate the look that currently owns the left column.
  let cycle = 0;
  let start = 0;
  let guard = 0;
  while (guard < 2_000_000) {
    const d = durations[cycle % count];
    const boundary = start + ratio * d;
    if (absolute < boundary) break;
    start = boundary;
    cycle += 1;
    guard += 1;
  }
  const index = cycle % count;
  const duration = durations[index];
  const age = absolute - start;
  const progress = clamp(age / duration, 0, 0.999999);
  const layers: StageLayer[] = [];

  // Previous look: still on stage while its own duration has not elapsed.
  if (cycle > 0) {
    const prevCycle = cycle - 1;
    const prevIndex = prevCycle % count;
    const prevDuration = durations[prevIndex];
    const prevAge = ratio * prevDuration + age;
    if (prevAge < prevDuration) {
      const prevProgress = clamp(prevAge / prevDuration, 0, 0.999999);
      const motion = slide ? motionFor(prevProgress) : { x: 0, opacity: 1 };
      // Video layers stay fully opaque through the handoff and fade only in the
      // last 22% of their own life, after they have walked off to the left.
      const exit = (prevAge - 0.78 * prevDuration) / (0.22 * prevDuration);
      layers.push({
        index: prevIndex,
        cycle: prevCycle,
        ageMs: prevAge,
        progress: prevProgress,
        phase: "exiting",
        x: motion.x,
        opacity: slide ? motion.opacity : 1 - clamp(exit),
        zIndex: 1,
      });
    }
  }

  const enterMotion = slide ? motionFor(progress) : null;
  layers.push({
    index,
    cycle,
    ageMs: age,
    progress,
    phase: (slide ? progress < 0.055 : age < fadeIn) ? "entering" : "current",
    x: enterMotion ? enterMotion.x : 0,
    opacity: enterMotion ? enterMotion.opacity : clamp(age / fadeIn),
    zIndex: 2,
  });

  const progressInLook = clamp(age / (ratio * duration), 0, 1);
  return {
    elapsedMs: elapsed,
    currentIndex: index,
    currentAgeMs: age,
    currentProgress: progress,
    overallProgress: (index + progressInLook) / count,
    layers,
    remainingMs: Math.max(0, ratio * duration - age),
  };
}

/** Clock value that brings queue position `index` on stage at the standard pre-roll age. */
export function startTimeForLook(index: number, durationsMs: number[], ratio = HANDOFF_RATIO): number {
  const durations = normaliseDurations(durationsMs);
  const count = durations.length;
  const target = ((Math.trunc(index) % count) + count) % count;
  let elapsed = 0;
  for (let position = 0; position < target; position += 1) elapsed += ratio * durations[position];
  return elapsed;
}
