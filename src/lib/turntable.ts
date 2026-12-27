/**
 * Pure timing for the single-model front → side → back turntable.
 *
 * Four views share one 720 × 960 transparent canvas and sit on the same baseline:
 *   0 FRONT · 1 SIDE (left profile) · 2 BACK · 3 SIDE (right profile, mirror)
 *
 * Each hold shows one crisp view. During a turn the silhouette's projected
 * width is interpolated between the two natural silhouette widths; the pixels
 * themselves only cross-dissolve for a very short window around the midpoint.
 * That reads as a paper-doll turn rather than a long ghosted double exposure.
 */

export const TURNTABLE_VIEW_COUNT = 4;
/** Natural silhouette widths measured from the aligned 720 × 960 cutouts. */
export const TURNTABLE_VIEW_WIDTHS = [377, 204, 311, 204] as const;
export const TURNTABLE_HOLD_MS = [1000, 500, 1000, 500] as const;
export const TURNTABLE_TURN_MS = 800;
export const TURNTABLE_CYCLE_MS =
  TURNTABLE_HOLD_MS.reduce((sum, value) => sum + value, 0) + TURNTABLE_TURN_MS * TURNTABLE_VIEW_COUNT;
const TURN_FADE_START = 0.46;
const TURN_FADE_SPAN = 0.08;

export interface TurntableFrame {
  /** The view that owns most of the pixels (or all of them during a hold). */
  dominantView: number;
  /** Outgoing view during a turn; same as dominant during a hold. */
  currentView: number;
  /** Incoming view during a turn; same as current during a hold. */
  incomingView: number;
  /** 0 = crisp hold, (0,1) = silhouette-width interpolation / short dissolve. */
  transition: number;
  currentOpacity: number;
  incomingOpacity: number;
  /**
   * Horizontal scale around the centre-bottom axis. 1 means the cutout's
   * natural silhouette width. Both views are scaled toward the same projected
   * width while turning, so the silhouette narrows or widens continuously.
   */
  currentScaleX: number;
  incomingScaleX: number;
  /** Projected silhouette width in the normalized 720-wide frame. */
  targetWidth: number;
  /** 0..1 position in the full loop (for a matching progress indicator). */
  progress: number;
  phase: "hold" | "turn";
}

export function easeInOutQuad(t: number): number {
  const x = Math.min(1, Math.max(0, t));
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
}

/** Smoothstep for the very short cross-dissolve window. */
function smooth(t: number): number {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
}

function modulo(value: number, divisor: number): number {
  return ((value % divisor) + divisor) % divisor;
}

/**
 * Deterministic frame lookup. Negative or huge elapsed values wrap naturally.
 */
export function getTurntableFrame(
  elapsedMs: number,
  widths: readonly number[] = TURNTABLE_VIEW_WIDTHS,
): TurntableFrame {
  if (widths.length !== TURNTABLE_VIEW_COUNT || widths.some((width) => !Number.isFinite(width) || width <= 0)) {
    throw new RangeError("turntable widths must contain four positive finite numbers");
  }
  const time = modulo(Number.isFinite(elapsedMs) ? elapsedMs : 0, TURNTABLE_CYCLE_MS);
  let cursor = 0;
  for (let index = 0; index < TURNTABLE_VIEW_COUNT; index += 1) {
    const hold = TURNTABLE_HOLD_MS[index];
    if (time < cursor + hold) {
      return {
        dominantView: index,
        currentView: index,
        incomingView: index,
        transition: 0,
        currentOpacity: 1,
        incomingOpacity: 0,
        currentScaleX: 1,
        incomingScaleX: 1,
        targetWidth: widths[index],
        progress: time / TURNTABLE_CYCLE_MS,
        phase: "hold",
      };
    }
    cursor += hold;
    if (time < cursor + TURNTABLE_TURN_MS) {
      const raw = (time - cursor) / TURNTABLE_TURN_MS;
      const eased = easeInOutQuad(raw);
      const next = (index + 1) % TURNTABLE_VIEW_COUNT;
      const targetWidth = widths[index] + (widths[next] - widths[index]) * eased;
      const fade = smooth((raw - TURN_FADE_START) / TURN_FADE_SPAN);
      return {
        dominantView: fade < 0.5 ? index : next,
        currentView: index,
        incomingView: next,
        transition: eased,
        currentOpacity: 1 - fade,
        incomingOpacity: fade,
        currentScaleX: targetWidth / widths[index],
        incomingScaleX: targetWidth / widths[next],
        targetWidth,
        progress: time / TURNTABLE_CYCLE_MS,
        phase: "turn",
      };
    }
    cursor += TURNTABLE_TURN_MS;
  }
  // Unreachable with a valid array, kept as a type-safe fallback.
  return getTurntableFrame(0, widths);
}

/** Short human-facing phase label used by the stage caption / status chip. */
export function turntablePhaseLabel(frame: TurntableFrame): string {
  if (frame.phase === "hold") return ["FRONT", "SIDE", "BACK", "SIDE"][frame.dominantView];
  return frame.dominantView === 0
    ? "FRONT"
    : frame.dominantView === 1
      ? "SIDE"
      : frame.dominantView === 2
        ? "BACK"
        : "SIDE";
}
