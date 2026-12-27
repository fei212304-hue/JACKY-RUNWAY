import { describe, expect, it } from "vitest";
import {
  DEFAULT_DURATION_MS,
  DEFAULT_HANDOFF_RATIO,
  ENTRY_X,
  EXIT_X,
  HANDOFF_X,
  RunwayConfigError,
  SLOW_PLAYBACK_RATE,
  advanceClock,
  getRunwayFrame,
  layerMotion,
  stageProgress,
  timeForLook,
} from "./runway-engine";

const COUNT = 7;
const D = DEFAULT_DURATION_MS;
const H = D * DEFAULT_HANDOFF_RATIO;
const R = D - H;
const config = { count: COUNT, durationMs: D, handoffRatio: DEFAULT_HANDOFF_RATIO };

describe("runway-engine · configuration", () => {
  it("rejects impossible queues and timings", () => {
    expect(() => getRunwayFrame(0, { count: 0 })).toThrow(RunwayConfigError);
    expect(() => getRunwayFrame(0, { count: 1.5 })).toThrow(/integer/);
    expect(() => getRunwayFrame(0, { count: 3, durationMs: 500 })).toThrow(/durationMs/);
    expect(() => getRunwayFrame(0, { count: 3, handoffRatio: 0.5 })).toThrow(/handoffRatio/);
    expect(() => getRunwayFrame(0, { count: 3, handoffRatio: 1 })).toThrow(/handoffRatio/);
    expect(() => getRunwayFrame(0, { count: 3, startAgeRatio: 0.9 })).toThrow(/startAgeRatio/);
  });

  it("accepts a single-look rotation (essential for filters with one item)", () => {
    const frame = getRunwayFrame(0, { count: 1 });
    expect(frame.currentIndex).toBe(0);
    expect(frame.layers).toHaveLength(1);
    expect(() => getRunwayFrame(123_456, { count: 1 })).not.toThrow();
  });
});

describe("runway-engine · the opening frame", () => {
  it("opens with look 0 already at 25% of its lifetime, alone on stage", () => {
    const frame = getRunwayFrame(0, config);
    expect(frame.currentIndex).toBe(0);
    expect(frame.currentAgeMs).toBeCloseTo(R, 5);
    expect(frame.layers).toHaveLength(1);
    expect(frame.layers[0]).toMatchObject({ index: 0, cycle: 0, phase: "current", zIndex: 2 });
    expect(frame.layers[0].progress).toBeCloseTo(0.25, 5);
    expect(frame.layers[0].opacity).toBe(1);
    expect(frame.remainingMs).toBeCloseTo(H - R, 5);
  });

  it("places the opening film frame slightly right of centre, drifting gently left", () => {
    const layer = getRunwayFrame(0, config).layers[0];
    expect(layer.x).toBeGreaterThan(0);
    expect(layer.x).toBeLessThan(ENTRY_X);
    expect(layer.x).toBeCloseTo(7.33, 1);
    expect(layer.scale).toBeLessThan(1);
    expect(layer.scale).toBeGreaterThan(0.98);
  });
});

describe("runway-engine · double-layer hand-off", () => {
  it("hands over at 75% and starts the next look at age zero", () => {
    const handoverTime = H - R;
    const frame = getRunwayFrame(handoverTime, config);
    expect(frame.currentIndex).toBe(1);
    expect(frame.currentAgeMs).toBeCloseTo(0, 5);
    expect(frame.currentProgress).toBe(0);
    expect(frame.layers).toHaveLength(2);

    const [leaving, arriving] = frame.layers;
    expect(leaving.index).toBe(0);
    expect(leaving.cycle).toBe(0);
    expect(leaving.phase).toBe("exiting");
    expect(leaving.progress).toBeCloseTo(DEFAULT_HANDOFF_RATIO, 5);
    expect(leaving.zIndex).toBe(1);
    expect(leaving.opacity).toBe(1);

    expect(arriving.index).toBe(1);
    expect(arriving.cycle).toBe(1);
    expect(arriving.phase).toBe("entering");
    expect(arriving.progress).toBeCloseTo(0, 5);
    expect(arriving.zIndex).toBe(2);
    expect(arriving.opacity).toBe(0);
    expect(arriving.x).toBeCloseTo(ENTRY_X, 5);
  });

  it("lets the previous look keep leaving while the new one enters from the right", () => {
    const frame = getRunwayFrame(H - R + 500, config);
    expect(frame.layers).toHaveLength(2);
    const leaving = frame.layers.find((layer) => layer.phase === "exiting")!;
    const arriving = frame.layers.find((layer) => layer.cycle === 1)!;
    expect(leaving.x).toBeLessThan(HANDOFF_X);
    expect(arriving.x).toBeGreaterThan(0);
    expect(arriving.x).toBeLessThan(ENTRY_X);
    expect(arriving.opacity).toBeGreaterThan(0);
    expect(arriving.opacity).toBeLessThan(1);
    expect(leaving.zIndex).toBeLessThan(arriving.zIndex);
  });

  it("recycles only the leaving layer after the exit window and never exceeds two layers", () => {
    // R ms after hand-off the old look reaches age D and must be gone.
    const frame = getRunwayFrame(H, config);
    expect(frame.layers).toHaveLength(1);
    expect(frame.layers[0].index).toBe(1);
    expect(frame.layers[0].phase).toBe("current");

    for (let t = 0; t < H * (COUNT + 2); t += 173) {
      const current = getRunwayFrame(t, config);
      expect(current.layers.length).toBeGreaterThanOrEqual(1);
      expect(current.layers.length).toBeLessThanOrEqual(2);
      expect(new Set(current.layers.map((layer) => layer.cycle)).size).toBe(current.layers.length);
      expect(current.layers.at(-1)!.index).toBe(current.currentIndex);
    }
  });

  it("loops the fourth-style rotation back to look 0 without a blank frame", () => {
    const wrapStart = COUNT * H - R;
    const atWrap = getRunwayFrame(wrapStart, config);
    expect(atWrap.currentIndex).toBe(0);
    expect(atWrap.layers.map((layer) => layer.index)).toEqual([COUNT - 1, 0]);
    expect(atWrap.layers.at(-1)!.opacity).toBe(0);
    // 1ms later the new look is already a little visible; there is no gap.
    expect(getRunwayFrame(wrapStart + 1, config).layers.at(-1)!.opacity).toBeGreaterThan(0);
    expect(getRunwayFrame(wrapStart - 1, config).currentIndex).toBe(COUNT - 1);
  });

  it("loops one remaining look seamlessly using two generations", () => {
    const single = { count: 1, durationMs: D, handoffRatio: DEFAULT_HANDOFF_RATIO };
    const frame = getRunwayFrame(H - R + 100, single);
    expect(frame.layers).toHaveLength(2);
    expect(frame.layers[0].cycle).toBe(0);
    expect(frame.layers[1].cycle).toBe(1);
    expect(frame.layers.every((layer) => layer.index === 0)).toBe(true);
    expect(frame.layers[0].phase).toBe("exiting");
    const later = getRunwayFrame(H + 100, single);
    expect(later.layers).toHaveLength(1);
    expect(later.layers[0].cycle).toBe(1);
    expect(later.currentIndex).toBe(0);
  });
});

describe("runway-engine · geometry and motion", () => {
  it("walks the live look steadily from right to centre-left", () => {
    let previous = Infinity;
    for (let p = 0; p <= 0.75; p += 0.025) {
      const motion = layerMotion(p, 0.75);
      expect(motion.x).toBeLessThanOrEqual(previous + 1e-9);
      expect(motion.opacity).toBeGreaterThanOrEqual(0);
      expect(motion.opacity).toBeLessThanOrEqual(1);
      previous = motion.x;
    }
    expect(layerMotion(0, 0.75).x).toBeCloseTo(ENTRY_X, 6);
    expect(layerMotion(0.75, 0.75).x).toBeCloseTo(HANDOFF_X, 6);
    expect(layerMotion(1, 0.75).x).toBeCloseTo(EXIT_X, 6);
  });

  it("fades in quickly, stays opaque through the reading window and cross-dissolves during exit", () => {
    expect(layerMotion(0, 0.75).opacity).toBe(0);
    expect(layerMotion(0.03, 0.75).opacity).toBeGreaterThan(0.5);
    expect(layerMotion(0.055, 0.75).opacity).toBe(1);
    expect(layerMotion(0.5, 0.75).opacity).toBe(1);
    expect(layerMotion(0.75, 0.75).opacity).toBe(1);
    // The outgoing clip holds full opacity for ~1.26s after the hand-off while
    // the incoming <video> decodes, then dissolves over the next ~1.16s.
    expect(layerMotion(0.78, 0.75).opacity).toBe(1);
    expect(layerMotion(0.8025, 0.75).opacity).toBe(1);
    expect(layerMotion(0.8325, 0.75).opacity).toBe(1);
    expect(layerMotion(0.86, 0.75).opacity).toBe(1);
    expect(layerMotion(0.925, 0.75).opacity).toBeCloseTo(0.5, 6);
    expect(layerMotion(0.96, 0.75).opacity).toBeGreaterThan(0);
    expect(layerMotion(0.98, 0.75).opacity).toBe(0);
    expect(layerMotion(1, 0.75).opacity).toBe(0);
  });

  it("enters with a gentle scale settle and never exceeds its final size", () => {
    expect(layerMotion(0, 0.75).scale).toBeLessThan(layerMotion(0.75, 0.75).scale);
    expect(layerMotion(0.75, 0.75).scale).toBeCloseTo(1, 5);
    expect(layerMotion(0.5, 0.75).scale).toBeLessThanOrEqual(1);
  });

  it("timeForLook lands exactly on each queue position and is reversible through getRunwayFrame", () => {
    for (let target = 0; target < COUNT; target += 1) {
      const t = timeForLook(target, config);
      const frame = getRunwayFrame(t, config);
      expect(frame.currentIndex).toBe(target);
      expect(frame.currentAgeMs).toBeCloseTo(R, 5);
      expect(frame.layers).toHaveLength(1);
    }
    expect(timeForLook(0, config)).toBe(0);
  });

  it("uses the same starting age for timeForLook with custom startAgeRatio", () => {
    const custom = { count: COUNT, durationMs: D, handoffRatio: 0.8, startAgeRatio: 0.3 };
    const t = timeForLook(3, custom);
    const frame = getRunwayFrame(t, custom);
    expect(frame.currentIndex).toBe(3);
    expect(frame.currentAgeMs).toBeCloseTo(0.3 * D, 5);
  });

  it("keeps stageProgress bounded and wraps through a full rotation", () => {
    expect(stageProgress(0, config)).toBeCloseTo((0 + R / H) / COUNT, 6);
    expect(stageProgress(COUNT * H - R + 1, config)).toBeGreaterThan(0);
    expect(stageProgress(COUNT * H - R + 1, config)).toBeLessThan(0.01);
    for (let t = 0; t < D * 2; t += 333) {
      const p = stageProgress(t, config);
      expect(p).toBeGreaterThanOrEqual(0);
      expect(p).toBeLessThanOrEqual(1);
    }
  });
});

describe("runway-engine · hover slowdown & pause clock", () => {
  it("eases playback rate toward 0.6 instead of jumping immediately", () => {
    const first = advanceClock(1_000, 16, 1, true);
    expect(first.rate).toBeLessThan(1);
    expect(first.rate).toBeGreaterThan(SLOW_PLAYBACK_RATE);
    expect(first.elapsedMs).toBeGreaterThan(1_000);
    expect(first.elapsedMs).toBeLessThan(1_016);
  });

  it("approaches the slow target after sustained hover and returns toward 1.0 on leave", () => {
    let clock = { elapsedMs: 0, rate: 1 };
    for (let i = 0; i < 180; i += 1) clock = advanceClock(clock.elapsedMs, 16, clock.rate, true);
    expect(clock.rate).toBeCloseTo(SLOW_PLAYBACK_RATE, 2);
    const before = clock.rate;
    for (let i = 0; i < 60; i += 1) clock = advanceClock(clock.elapsedMs, 16, clock.rate, false);
    expect(clock.rate).toBeGreaterThan(before);
    expect(clock.rate).toBeLessThanOrEqual(1);
  });

  it("advances less virtual time while slow than at full speed", () => {
    let fast = { elapsedMs: 0, rate: 1 };
    let slow = { elapsedMs: 0, rate: SLOW_PLAYBACK_RATE };
    for (let i = 0; i < 30; i += 1) {
      fast = advanceClock(fast.elapsedMs, 16, fast.rate, false);
      slow = advanceClock(slow.elapsedMs, 16, slow.rate, true);
    }
    expect(fast.elapsedMs).toBeCloseTo(480, 1);
    expect(slow.elapsedMs).toBeCloseTo(480 * SLOW_PLAYBACK_RATE, 1);
  });

  it("clamps huge frame gaps (tab was asleep) and ignores negative deltas", () => {
    const asleep = advanceClock(5_000, 60_000, 1, false);
    expect(asleep.elapsedMs - 5_000).toBeLessThanOrEqual(120);
    const negative = advanceClock(5_000, -40, 1, false);
    expect(negative.elapsedMs).toBe(5_000);
  });
});
