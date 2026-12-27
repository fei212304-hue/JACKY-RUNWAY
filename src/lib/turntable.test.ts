import { describe, expect, it } from "vitest";
import {
  TURNTABLE_CYCLE_MS,
  TURNTABLE_HOLD_MS,
  TURNTABLE_TURN_MS,
  TURNTABLE_VIEW_WIDTHS,
  getTurntableFrame,
  turntablePhaseLabel,
} from "./turntable";

describe("turntable · timing", () => {
  it("has the expected loop length and four aligned views", () => {
    expect(TURNTABLE_CYCLE_MS).toBe(6200);
    expect(TURNTABLE_VIEW_WIDTHS).toEqual([377, 204, 311, 204]);
    expect(TURNTABLE_HOLD_MS.reduce((a, b) => a + b, 0) + TURNTABLE_TURN_MS * 4).toBe(TURNTABLE_CYCLE_MS);
  });

  it("opens with a crisp full-width front view", () => {
    const frame = getTurntableFrame(0);
    expect(frame.phase).toBe("hold");
    expect(frame.currentView).toBe(0);
    expect(frame.incomingOpacity).toBe(0);
    expect(frame.currentOpacity).toBe(1);
    expect(frame.currentScaleX).toBe(1);
    expect(frame.targetWidth).toBe(377);
    expect(turntablePhaseLabel(frame)).toBe("FRONT");
    expect(frame.progress).toBe(0);
  });

  it("holds every view in the expected front → left side → back → right side order", () => {
    // Starts of each hold: 0, 1800, 3100, 4900.
    for (const [start, view, width] of [
      [0, 0, 377],
      [1800, 1, 204],
      [3100, 2, 311],
      [4900, 3, 204],
    ] as const) {
      const startFrame = getTurntableFrame(start);
      expect(startFrame.phase).toBe("hold");
      expect(startFrame.currentView).toBe(view);
      expect(startFrame.incomingOpacity).toBe(0);
      expect(startFrame.targetWidth).toBe(width);
      expect(startFrame.currentScaleX).toBe(1);
      // A moment before the next turn it is still the same crisp hold.
      const before = getTurntableFrame(start + TURNTABLE_HOLD_MS[view] - 1);
      expect(before.currentView).toBe(view);
      expect(before.currentOpacity).toBe(1);
    }
  });

  it("wraps exactly to the opening frame after 6200 ms", () => {
    expect(getTurntableFrame(TURNTABLE_CYCLE_MS)).toEqual(getTurntableFrame(0));
    expect(getTurntableFrame(-1).phase).toBe("turn");
    expect(getTurntableFrame(-1).currentView).toBe(3);
    expect(getTurntableFrame(6200 * 3 + 3100)).toEqual(getTurntableFrame(3100));
  });
});

describe("turntable · silhouette-width turn", () => {
  it("interpolates projected width from front to side without jumping", () => {
    let previous = getTurntableFrame(1000).targetWidth;
    for (let t = 1000; t < 1800; t += 20) {
      const frame = getTurntableFrame(t);
      expect(frame.targetWidth).toBeLessThanOrEqual(previous + 1e-9);
      expect(frame.currentScaleX).toBeCloseTo(frame.targetWidth / 377, 9);
      expect(frame.incomingScaleX).toBeCloseTo(frame.targetWidth / 204, 9);
      previous = frame.targetWidth;
    }
    expect(getTurntableFrame(1000).targetWidth).toBeCloseTo(377, 6);
    expect(getTurntableFrame(1800).targetWidth).toBeCloseTo(204, 6);
  });

  it("is symmetric at the midpoint: both views share one projected width", () => {
    const mid = getTurntableFrame(1400);
    expect(mid.phase).toBe("turn");
    expect(mid.currentView).toBe(0);
    expect(mid.incomingView).toBe(1);
    expect(mid.targetWidth).toBeCloseTo((377 + 204) / 2, 6);
    expect(mid.currentScaleX).toBeCloseTo(mid.targetWidth / 377, 9);
    expect(mid.incomingScaleX).toBeCloseTo(mid.targetWidth / 204, 9);
    expect(mid.currentOpacity).toBeCloseTo(0.5, 6);
    expect(mid.incomingOpacity).toBeCloseTo(0.5, 6);
  });

  it("keeps the dissolve to a short midpoint window instead of ghosting the whole turn", () => {
    const at20 = getTurntableFrame(1160); // raw = 0.2
    expect(at20.phase).toBe("turn");
    expect(at20.currentOpacity).toBe(1);
    expect(at20.incomingOpacity).toBe(0);
    expect(at20.currentScaleX).toBeLessThan(1);
    const at36 = getTurntableFrame(1288); // raw = 0.36
    expect(at36.currentOpacity).toBe(1);
    expect(at36.incomingOpacity).toBe(0);
    const at80 = getTurntableFrame(1640); // raw = 0.8
    expect(at80.currentOpacity).toBe(0);
    expect(at80.incomingOpacity).toBe(1);
    // The sum of opacities is always one; no hole / flash frame.
    for (let t = 1000; t <= 1800; t += 7) {
      const frame = getTurntableFrame(t);
      expect(frame.currentOpacity + frame.incomingOpacity).toBeCloseTo(1, 9);
      expect(frame.currentScaleX).toBeGreaterThan(0);
      expect(frame.incomingScaleX).toBeGreaterThan(0);
    }
  });

  it("widens from side to back, narrows back to side, then widens side to front", () => {
    expect(getTurntableFrame(2300).targetWidth).toBeCloseTo(204, 6);
    expect(getTurntableFrame(2700).targetWidth).toBeCloseTo((204 + 311) / 2, 5);
    expect(getTurntableFrame(3100).targetWidth).toBeCloseTo(311, 6);
    expect(getTurntableFrame(4500).targetWidth).toBeCloseTo((311 + 204) / 2, 5);
    expect(getTurntableFrame(4900).targetWidth).toBeCloseTo(204, 6);
    expect(getTurntableFrame(5400).targetWidth).toBeCloseTo(204, 6);
    expect(getTurntableFrame(5800).targetWidth).toBeCloseTo((204 + 377) / 2, 5);
    expect(getTurntableFrame(6200).targetWidth).toBeCloseTo(377, 6);
  });

  it("keeps progress bounded and monotonically increasing within a cycle", () => {
    let last = -1;
    for (let t = 0; t < TURNTABLE_CYCLE_MS; t += 31) {
      const p = getTurntableFrame(t).progress;
      expect(p).toBeGreaterThanOrEqual(0);
      expect(p).toBeLessThan(1);
      expect(p).toBeGreaterThan(last);
      last = p;
    }
  });

  it("accepts custom measured widths and rejects malformed ones", () => {
    const custom = [400, 200, 300, 200];
    expect(getTurntableFrame(1400, custom).targetWidth).toBe(300);
    expect(getTurntableFrame(1400, custom).currentScaleX).toBe(0.75);
    expect(() => getTurntableFrame(0, [1, 2, 3])).toThrow(RangeError);
    expect(() => getTurntableFrame(0, [377, 0, 311, 204])).toThrow(RangeError);
    expect(getTurntableFrame(Number.NaN)).toEqual(getTurntableFrame(0));
  });

  it("labels all four hold views for the caption", () => {
    expect(turntablePhaseLabel(getTurntableFrame(0))).toBe("FRONT");
    expect(turntablePhaseLabel(getTurntableFrame(1800))).toBe("SIDE");
    expect(turntablePhaseLabel(getTurntableFrame(3100))).toBe("BACK");
    expect(turntablePhaseLabel(getTurntableFrame(4900))).toBe("SIDE");
  });
});
