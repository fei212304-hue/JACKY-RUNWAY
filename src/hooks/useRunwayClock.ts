import { useCallback, useEffect, useRef, useState } from "react";
import {
  DEFAULT_DURATION_MS,
  DEFAULT_HANDOFF_RATIO,
  advanceClock,
  getRunwayFrame,
  timeForLook,
  type RunwayFrame,
} from "../lib/runway-engine";

interface ClockOptions {
  count: number;
  /** Changes when the ordered queue changes (filter or new GitHub data). */
  sequenceKey: string;
  paused: boolean;
  slow: boolean;
  durationMs?: number;
  handoffRatio?: number;
}

interface ClockApi {
  frame: RunwayFrame;
  /** Currently smoothed playback rate (1 normal, approaching 0.6 on hover). */
  rate: number;
  /** Jump so that `queueIndex` owns the stage; keeps the pause state untouched. */
  jumpTo: (queueIndex: number) => void;
}

/**
 * Drives the pure relay engine with requestAnimationFrame.
 * Hover-slowdown is smoothed over ~140ms instead of snapping from 1.0 to 0.6.
 */
export function useRunwayClock({
  count,
  sequenceKey,
  paused,
  slow,
  durationMs = DEFAULT_DURATION_MS,
  handoffRatio = DEFAULT_HANDOFF_RATIO,
}: ClockOptions): ClockApi {
  const configRef = useRef({ count, durationMs, handoffRatio });
  configRef.current = { count, durationMs, handoffRatio };

  const [frame, setFrame] = useState<RunwayFrame>(() =>
    getRunwayFrame(0, { count, durationMs, handoffRatio }),
  );
  const virtualRef = useRef(0);
  const rateRef = useRef(1);
  const pausedRef = useRef(paused);
  const slowRef = useRef(slow);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    slowRef.current = slow;
  }, [slow]);

  // A new queue starts again from the first look already walking in.
  useEffect(() => {
    virtualRef.current = 0;
    rateRef.current = 1;
    setFrame(getRunwayFrame(0, configRef.current));
  }, [count, durationMs, handoffRatio, sequenceKey]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(120, Math.max(0, now - last));
      last = now;
      if (pausedRef.current) return;

      const next = advanceClock(virtualRef.current, dt, rateRef.current, slowRef.current);
      virtualRef.current = next.elapsedMs;
      rateRef.current = next.rate;
      setFrame(getRunwayFrame(next.elapsedMs, configRef.current));
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [sequenceKey]);

  const jumpTo = useCallback((queueIndex: number) => {
    const cfg = configRef.current;
    const n = cfg.count;
    if (n < 1) return;
    const target = ((Math.trunc(queueIndex) % n) + n) % n;
    const elapsed = timeForLook(target, cfg);
    virtualRef.current = elapsed;
    rateRef.current = 1;
    setFrame(getRunwayFrame(elapsed, cfg));
  }, []);

  return { frame, jumpTo, rate: rateRef.current };
}
