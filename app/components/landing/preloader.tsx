'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

const PROGRESS_MS = 900;
const EXIT_MS = 650;
const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const EASE_MOVE = [0.77, 0, 0.175, 1] as const;

export function Preloader() {
  const reduceMotion = useReducedMotion();
  const [done, setDone] = useState(false);
  const [skipped, setSkipped] = useState(false);
  const finishedRef = useRef(false);
  const barRef = useRef<HTMLDivElement>(null);

  const finish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setDone(true);
  }, []);

  useEffect(() => {
    if (reduceMotion) {
      finishedRef.current = true;
      setSkipped(true);
      return;
    }
    const safety = window.setTimeout(finish, PROGRESS_MS + 240);
    return () => window.clearTimeout(safety);
  }, [reduceMotion, finish]);

  useEffect(() => {
    if (reduceMotion || skipped) return;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      if (finishedRef.current) return;
      const t = Math.min(1, (now - start) / PROGRESS_MS);
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      if (barRef.current) barRef.current.style.transform = `scaleX(${eased})`;
      if (t < 1) raf = requestAnimationFrame(tick);
      else finish();
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [reduceMotion, skipped, finish]);

  if (skipped) return null;

  return (
    <AnimatePresence>
      {!done && (
        <motion.div aria-hidden="true" className="fixed inset-0 z-[200] overflow-hidden">
          <motion.div
            className="absolute left-1/2 top-1/2 flex flex-col items-center justify-center rounded-full bg-primary"
            style={{
              width: '200vmax',
              height: '200vmax',
              marginLeft: '-100vmax',
              marginTop: '-100vmax',
              willChange: 'transform',
            }}
            initial={{ transform: 'translateY(0vh) scale(1)' }}
            animate={{ transform: 'translateY(0vh) scale(1)' }}
            exit={{ transform: 'translateY(-160vh) scale(0.5)' }}
            transition={{ duration: EXIT_MS / 1000, ease: EASE_MOVE }}
          >
            <div className="flex flex-col items-center px-6 text-center">
              <span className="block overflow-hidden pb-2">
                <motion.span
                  className="block font-display text-[clamp(3.5rem,12vw,8.5rem)] font-semibold leading-none tracking-tight text-primary-foreground"
                  initial={{ transform: 'translateY(110%)' }}
                  animate={{ transform: 'translateY(0%)' }}
                  transition={{ duration: 0.8, ease: EASE_OUT }}
                >
                  ReBites
                </motion.span>
              </span>
              <div className="mt-8 h-[3px] w-[min(420px,60vw)] overflow-hidden rounded-full bg-secondary/20">
                <div
                  ref={barRef}
                  className="h-full w-full origin-left rounded-full bg-secondary"
                  style={{ transform: 'scaleX(0)' }}
                />
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
