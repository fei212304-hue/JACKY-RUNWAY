import { useCallback, useEffect, useRef, useState } from "react";
import { advanceRelayClock, getRelayFrame, timeForLook, type RelayFrame } from "./relay";

export function useJackyClock(count: number, sequenceKey: string, paused: boolean, slow: boolean) {
  const [frame, setFrame] = useState<RelayFrame>(() => getRelayFrame(0, count));
  const elapsedRef = useRef(0);
  const rateRef = useRef(1);
  const pausedRef = useRef(paused);
  const slowRef = useRef(slow);
  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);
  useEffect(() => {
    slowRef.current = slow;
  }, [slow]);
  useEffect(() => {
    elapsedRef.current = 0;
    rateRef.current = 1;
    setFrame(getRelayFrame(0, count));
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
      setFrame(getRelayFrame(next.elapsedMs, count));
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [count, sequenceKey]);
  const jumpTo = useCallback(
    (index: number) => {
      const t = timeForLook(index, count);
      elapsedRef.current = t + 0.001;
      rateRef.current = 1;
      setFrame(getRelayFrame(t + 0.001, count));
    },
    [count],
  );
  return { frame, jumpTo, rate: rateRef.current };
}
