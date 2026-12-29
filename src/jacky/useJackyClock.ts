import { useCallback, useEffect, useRef, useState } from "react";
import { advanceRelayClock } from "./relay";
import { getStageFrame, normaliseDurations, startTimeForLook, type StageFrame, type TimelineOptions } from "./timeline";

/**
 * rAF-driven runway clock. It owns only time; whether a look is rendered as
 * an AI walk film (<video>) or as the turntable fallback is decided upstream.
 */
export function useJackyClock(
  count: number,
  sequenceKey: string,
  paused: boolean,
  slow: boolean,
  durationsMs: number[],
  timeline: TimelineOptions,
) {
  const optionsRef = useRef({ durationsMs, timeline });
  optionsRef.current = { durationsMs, timeline };

  const [frame, setFrame] = useState<StageFrame>(() => getStageFrame(0, durationsMs, timeline));
  const elapsedRef = useRef(0);
  const rateRef = useRef(1);
  const pausedRef = useRef(paused);
  const slowRef = useRef(slow);

  useEffect(() => { pausedRef.current = paused; }, [paused]);
  useEffect(() => { slowRef.current = slow; }, [slow]);

  useEffect(() => {
    elapsedRef.current = 0;
    rateRef.current = 1;
    const { durationsMs: d, timeline: t } = optionsRef.current;
    setFrame(getStageFrame(0, d, t));
  }, [count, sequenceKey]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.max(0, Math.min(120, now - last));
      last = now;
      if (pausedRef.current) return;
      const next = advanceRelayClock(elapsedRef.current, dt, rateRef.current, slowRef.current);
      elapsedRef.current = next.elapsedMs;
      rateRef.current = next.rate;
      const { durationsMs: d, timeline: t } = optionsRef.current;
      setFrame(getStageFrame(next.elapsedMs, d, t));
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [count, sequenceKey]);

  const jumpTo = useCallback(
    (index: number) => {
      const { durationsMs: d, timeline: t } = optionsRef.current;
      const target = startTimeForLook(index, normaliseDurations(d), t.handoffRatio ?? 0.75);
      elapsedRef.current = target;
      rateRef.current = 1;
      setFrame(getStageFrame(target, d, t));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [count],
  );

  return { frame, jumpTo, rate: rateRef.current };
}
