import { describe, expect, it } from "vitest";
import { FILTERS, LOOKS, countForFilter, findProduct, formatPrice, lookTotal, looksForFilter } from "./looks";
import { addLine, addWholeLook, cartCount, cartTotal, changeQty, lineKey, removeLine, sanitizeCart } from "./cart";
import { HANDOFF_MS, HANDOFF_RATIO, LOOK_DURATION_MS, START_AGE_MS, advanceRelayClock, getRelayFrame, motionFor, timeForLook } from "./relay";
import { getStageFrame, startTimeForLook } from "./timeline";

describe("JACKY RUNWAY · collection data", () => {
  it("contains four looks, each with four distinct retail pieces", () => {
    expect(LOOKS).toHaveLength(4);
    for (const look of LOOKS) {
      expect(look.pieces).toHaveLength(4);
      expect(new Set(look.pieces.map((piece) => piece.id)).size).toBe(4);
      expect(look.pieces.every((piece) => piece.price > 0 && piece.sizes.length > 0)).toBe(true);
      expect(look.views).toHaveLength(4);
      expect(look.views.map((view) => view.id)).toEqual(["front", "side", "back", "side-alt"]);
    }
    expect(new Set(LOOKS.flatMap((look) => look.pieces.map((piece) => piece.id))).size).toBe(16);
  });

  it("matches the reference titles and category rhythm", () => {
    expect(LOOKS.map((look) => look.title)).toEqual([
      "A gilded gesture",
      "Emerald in the air",
      "The scarlet hour",
      "A study in ink",
    ]);
    expect(LOOKS.map((look) => look.category)).toEqual(["EVENING", "OUTERWEAR", "EVENING", "TAILORING"]);
    expect(LOOKS.every((look) => look.videoUrl === `./videos/${look.id}.webm`)).toBe(true);
    expect(FILTERS).toEqual(["ALL", "OUTERWEAR", "EVENING", "TAILORING", "CASUAL"]);
    expect(FILTERS.map((filter) => countForFilter(LOOKS, filter))).toEqual([4, 1, 2, 1, 0]);
    expect(looksForFilter(LOOKS, "EVENING").map((look) => look.index)).toEqual([1, 3]);
    expect(looksForFilter(LOOKS, "CASUAL")).toEqual([]);
  });

  it("calculates whole-look totals dynamically from the pieces", () => {
    expect(LOOKS.map(lookTotal)).toEqual([10980, 8560, 9670, 8660]);
    expect(formatPrice(10980)).toBe("¥10,980");
    const look = LOOKS[0];
    expect(lookTotal(look)).toBe(look.pieces.reduce((sum, piece) => sum + piece.price, 0));
  });

  it("maps every thumbnail to its own look and finds products by id", () => {
    expect(LOOKS[0].pieces[0].thumbnail).toBe("./jacky/products/look-01/piece-01.webp");
    expect(LOOKS[3].pieces[3].thumbnail).toBe("./jacky/products/look-04/piece-04.webp");
    expect(findProduct("look-02", "look-02-piece-03")?.piece.name).toBe("The amber tassel charm");
    expect(findProduct("look-02", "missing")).toBeNull();
  });
});

describe("JACKY RUNWAY · cart", () => {
  const blue = LOOKS[1];

  it("adds a selected size once, and shows the same line as already added", () => {
    const first = addLine([], blue.id, blue.pieces[0].id, "M");
    expect(first).toHaveLength(1);
    expect(first[0]).toMatchObject({ size: "M", qty: 1, key: "look-02::look-02-piece-01::M" });
    expect(addLine(first, blue.id, blue.pieces[0].id, "M")).toBe(first);
    expect(addLine(first, blue.id, blue.pieces[0].id, "L")).toHaveLength(2);
  });

  it("adds a whole look with each selected size and only fills missing pieces", () => {
    const picked = { [blue.pieces[0].id]: "L", [blue.pieces[1].id]: "ONE SIZE" };
    const whole = addWholeLook([], blue, picked);
    expect(whole).toHaveLength(4);
    expect(cartTotal(whole)).toBe(8560);
    expect(whole.find((line) => line.pieceId === blue.pieces[0].id)?.size).toBe("L");
    expect(addWholeLook(whole, blue, picked)).toBe(whole);
  });

  it("changes quantities within 1–9, removes at zero, counts units and totals", () => {
    let cart = addWholeLook([], blue, {});
    const key = lineKey(blue.id, blue.pieces[0].id, "S");
    expect(cartCount(cart)).toBe(4);
    cart = changeQty(cart, key, 1);
    expect(cart.find((line) => line.key === key)?.qty).toBe(2);
    expect(cartCount(cart)).toBe(5);
    expect(cartTotal(cart)).toBe(8560 + 4800);
    cart = changeQty(cart, key, -99);
    expect(cart).toHaveLength(3);
    expect(removeLine(cart, cart[0].key)).toHaveLength(2);
  });

  it("sanitises corrupt / old storage: bad ids, sizes, qty and duplicate keys are dropped", () => {
    expect(sanitizeCart(null)).toEqual([]);
    expect(sanitizeCart([{ lookId: "x", pieceId: "y", size: "M", qty: 2 }])).toEqual([]);
    expect(sanitizeCart([{ lookId: "look-01", pieceId: "look-01-piece-01", size: "XXXL", qty: 2 }])).toEqual([]);
    const clean = sanitizeCart([
      { lookId: "look-01", pieceId: "look-01-piece-01", size: "M", qty: 27 },
      { lookId: "look-01", pieceId: "look-01-piece-01", size: "M", qty: 1 },
      { lookId: "look-01", pieceId: "look-01-piece-02", size: "ONE SIZE", qty: -5 },
    ]);
    expect(clean).toHaveLength(2);
    expect(clean[0].qty).toBe(9);
    expect(clean[1].qty).toBe(1);
    expect(clean[1].key).toBe("look-01::look-01-piece-02::ONE SIZE");
  });
});

describe("JACKY RUNWAY · double-layer relay", () => {
  it("uses the reference timing: 11s life, 75% handoff, 2.75s exit window", () => {
    expect(LOOK_DURATION_MS).toBe(11_000);
    expect(HANDOFF_RATIO).toBe(0.75);
    expect(HANDOFF_MS).toBe(8250);
    expect(LOOK_DURATION_MS - HANDOFF_MS).toBe(2750);
    expect(START_AGE_MS).toBe(6200);
  });

  it("opens on the first look in crisp front view already 75% through its turn cycle", () => {
    const frame = getRelayFrame(0, 4);
    expect(frame.currentIndex).toBe(0);
    expect(frame.currentAgeMs).toBe(6200);
    expect(frame.layers).toHaveLength(1);
    expect(frame.layers[0]).toMatchObject({ index: 0, phase: "current", opacity: 1, zIndex: 2 });
    expect(frame.layers[0].x).toBeGreaterThan(0);
    expect(frame.layers[0].x).toBeLessThan(10);
  });

  it("shows the previous look exiting left while the next already exists as a separate layer", () => {
    // elapsed 2050 → absolute age 8250 → handoff instant.
    const frame = getRelayFrame(2050, 4);
    expect(frame.currentIndex).toBe(1);
    expect(frame.currentAgeMs).toBeCloseTo(0, 5);
    expect(frame.layers).toHaveLength(2);
    const [previous, next] = frame.layers;
    expect(previous).toMatchObject({ index: 0, phase: "exiting", opacity: 1, x: 0, zIndex: 1 });
    expect(next).toMatchObject({ index: 1, phase: "entering", opacity: 0, x: 34, zIndex: 2 });
  });

  it("keeps both looks opaque but spatially separated through the main handoff", () => {
    const frame = getRelayFrame(2800, 4); // new look age 750ms
    expect(frame.layers).toHaveLength(2);
    const [previous, next] = frame.layers;
    expect(previous.index).toBe(0);
    expect(next.index).toBe(1);
    expect(previous.opacity).toBe(1);
    expect(next.opacity).toBe(1);
    expect(previous.x).toBeLessThan(0);
    expect(next.x).toBeGreaterThan(20);
    expect(next.x - previous.x).toBeGreaterThan(20);
    expect(previous.zIndex).toBeLessThan(next.zIndex);
  });

  it("recycles the old layer after 2.75s; never leaves more than two layers", () => {
    for (let t = 0; t < 33_000; t += 110) {
      const frame = getRelayFrame(t, 4);
      expect(frame.layers.length).toBeGreaterThanOrEqual(1);
      expect(frame.layers.length).toBeLessThanOrEqual(2);
      expect(frame.layers.every((layer) => layer.opacity >= 0 && layer.opacity <= 1)).toBe(true);
      expect(frame.layers.every((layer) => layer.x >= -40 && layer.x <= 34)).toBe(true);
    }
    expect(getRelayFrame(4800, 4).layers).toHaveLength(1); // elapsed since handoff > 2750
  });

  it("motion slides out left and fades at the end instead of cutting to a blank frame", () => {
    const atHandoff = motionFor(0.75);
    const earlyExit = motionFor(0.82);
    const lateExit = motionFor(0.995);
    expect(atHandoff.x).toBe(0);
    expect(atHandoff.opacity).toBe(1);
    expect(earlyExit.x).toBeLessThan(0);
    expect(earlyExit.x).toBeGreaterThan(-40);
    expect(lateExit.x).toBeLessThan(-35);
    expect(lateExit.opacity).toBeLessThan(0.2);
    expect(motionFor(0).opacity).toBe(0);
    expect(motionFor(0.3).opacity).toBe(1);
  });

  it("walks all four looks in order and loops back to the first", () => {
    expect([0, 1, 2, 3, 4, 5].map((i) => getRelayFrame(i * HANDOFF_MS, 4).currentIndex)).toEqual([0, 1, 2, 3, 0, 1]);
    const looped = getRelayFrame(4 * HANDOFF_MS, 4);
    const opening = getRelayFrame(0, 4);
    expect(looped.currentIndex).toBe(opening.currentIndex);
    expect(looped.currentAgeMs).toBe(opening.currentAgeMs);
    expect(looped.layers.map((layer) => [layer.index, layer.ageMs, layer.x, layer.opacity])).toEqual(
      opening.layers.map((layer) => [layer.index, layer.ageMs, layer.x, layer.opacity]),
    );
  });

  it("jumpTo values always land on the chosen look at its front view start", () => {
    for (let i = 0; i < 4; i += 1) {
      const frame = getRelayFrame(timeForLook(i, 4), 4);
      expect(frame.currentIndex).toBe(i);
      expect(frame.currentAgeMs).toBeCloseTo(START_AGE_MS, 2);
    }
    expect(getRelayFrame(timeForLook(2, 2), 2).currentIndex).toBe(0);
  });

  it("works for a single filtered look and invalid counts are rejected", () => {
    for (let t = 0; t < 25_000; t += 777) {
      const frame = getRelayFrame(t, 1);
      expect(frame.currentIndex).toBe(0);
      expect(frame.layers.every((layer) => layer.index === 0)).toBe(true);
    }
    expect(() => getRelayFrame(0, 0)).toThrow(RangeError);
    expect(() => getRelayFrame(0, 1.5)).toThrow(RangeError);
  });

  it("smooths hover slowdown toward 0.6 and restores to 1 without snapping", () => {
    let elapsed = 0;
    let rate = 1;
    for (let i = 0; i < 30; i += 1) {
      const next = advanceRelayClock(elapsed, 16, rate, true);
      elapsed = next.elapsedMs;
      rate = next.rate;
    }
    expect(rate).toBeGreaterThan(0.6);
    expect(rate).toBeLessThan(0.7);
    for (let i = 0; i < 40; i += 1) {
      const next = advanceRelayClock(elapsed, 16, rate, false);
      elapsed = next.elapsedMs;
      rate = next.rate;
    }
    expect(rate).toBeGreaterThan(0.96);
    expect(advanceRelayClock(100, -50, 1, false).elapsedMs).toBe(100);
    expect(advanceRelayClock(100, 500, 1, false).elapsedMs).toBe(220); // clamp big tab-switch frames
  });
});

describe("JACKY RUNWAY · stage timeline", () => {
  const durations = [12_000, 12_000, 12_000, 12_000];

  it("hands over at 75% and keeps the old layer until its own duration ends", () => {
    const before = getStageFrame(8_999, durations);
    expect(before.currentIndex).toBe(0);
    expect(before.layers).toHaveLength(1);

    const at = getStageFrame(9_000, durations);
    expect(at.currentIndex).toBe(1);
    expect(at.layers).toHaveLength(2);
    const [previous, next] = at.layers;
    expect(previous).toMatchObject({ index: 0, phase: "exiting", opacity: 1, zIndex: 1 });
    expect(next).toMatchObject({ index: 1, phase: "entering", opacity: 0, zIndex: 2 });

    const mid = getStageFrame(10_400, durations);
    expect(mid.layers.map((layer) => layer.index)).toEqual([0, 1]);
    expect(mid.layers[0].opacity).toBeGreaterThan(0.4);
    expect(mid.layers[0].opacity).toBeLessThan(1);

    const after = getStageFrame(12_001, durations);
    expect(after.currentIndex).toBe(1);
    expect(after.layers).toHaveLength(1);
    expect(after.layers[0].index).toBe(1);
  });

  it("stays within two layers and cycles all four looks", () => {
    for (let t = 0; t < 70_000; t += 250) {
      const frame = getStageFrame(t, durations);
      expect(frame.layers.length).toBeGreaterThanOrEqual(1);
      expect(frame.layers.length).toBeLessThanOrEqual(2);
      expect(frame.layers.every((layer) => layer.opacity >= 0 && layer.opacity <= 1)).toBe(true);
      expect(frame.layers.every((layer) => layer.x === 0)).toBe(true);
    }
    expect([0, 1, 2, 3, 4].map((i) => getStageFrame(i * 9_000, durations).currentIndex)).toEqual([0, 1, 2, 3, 0]);
  });

  it("respects each video's real duration when they differ", () => {
    const mixed = [10_000, 14_000, 12_000];
    expect(getStageFrame(7_499, mixed).currentIndex).toBe(0);
    expect(getStageFrame(7_500, mixed).currentIndex).toBe(1);
    expect(getStageFrame(14_000, mixed).currentIndex).toBe(1);
    expect(getStageFrame(18_000, mixed).currentIndex).toBe(2); // 7.5s + 10.5s
    // 7.5s + 10.5s: Look 01 leaves once its own 10s are over, Look 02 stays on stage
    expect(getStageFrame(9_999, mixed).layers.map((layer) => layer.index)).toEqual([0, 1]);
    expect(getStageFrame(10_000, mixed).layers.map((layer) => layer.index)).toEqual([1]);
    // at 17.9s Look 03 is about to take over, at 18s Look 02 hands it the column
    expect(getStageFrame(17_999, mixed).currentIndex).toBe(1);
    expect(getStageFrame(18_000, mixed).currentIndex).toBe(2);
    expect(getStageFrame(18_000, mixed).layers.map((layer) => layer.index)).toEqual([1, 2]);
  });

  it("startTimeForLook brings the chosen look on stage at the pre-roll age", () => {
    const at = getStageFrame(startTimeForLook(2, durations), durations, { startAgeMs: 3_000 });
    expect(at.currentIndex).toBe(2);
    expect(at.currentAgeMs).toBeCloseTo(3_000, 3);
    for (let i = 0; i < 4; i += 1) {
      const frame = getStageFrame(startTimeForLook(i, durations), durations);
      expect(frame.currentIndex).toBe(i);
    }
  });

  it("keeps a single filtered look pinned and slides only in turntable fallback", () => {
    for (let t = 0; t < 25_000; t += 800) {
      const frame = getStageFrame(t, [11_000], { slide: true, startAgeMs: 6_200 });
      expect(frame.currentIndex).toBe(0);
      expect(frame.layers).toHaveLength(1);
      expect(frame.layers[0].x).toBe(0);
    }
    const sliding = getStageFrame(9_500, [11_000, 11_000], { slide: true });
    expect(sliding.layers).toHaveLength(2);
    expect(sliding.layers[0].x).toBeLessThan(0);
    expect(sliding.layers[1].x).toBeGreaterThan(0);
  });
});
