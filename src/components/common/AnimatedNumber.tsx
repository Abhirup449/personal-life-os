import React, { useEffect, useState, useRef } from 'react';

interface AnimatedNumberProps {
  value: number;
  duration?: number; // ms, default 380ms
  formatter?: (n: number) => string;
  className?: string;
}

/**
 * AnimatedNumber component adhering to Emil Kowalski & Designing Fluid Interfaces standards:
 * - Uses requestAnimationFrame with cubic-bezier(0.16, 1, 0.3, 1) spring deceleration
 * - Preserves font-mono / tabular-nums to prevent Cumulative Layout Shift (CLS)
 * - Automatically respects prefers-reduced-motion
 */
export const AnimatedNumber: React.FC<AnimatedNumberProps> = ({
  value,
  duration = 380,
  formatter = (n) => Math.round(n).toLocaleString(),
  className = '',
}) => {
  const [displayValue, setDisplayValue] = useState(value);
  const prevValueRef = useRef(value);
  const animFrameRef = useRef<number | null>(null);

  useEffect(() => {
    // Check for prefers-reduced-motion
    if (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setDisplayValue(value);
      prevValueRef.current = value;
      return;
    }

    const startValue = prevValueRef.current;
    const endValue = value;
    if (startValue === endValue) return;

    const startTime = performance.now();

    // Damped spring cubic-bezier curve approx: 1 - Math.pow(1 - t, 3.5)
    const easeSpring = (t: number): number => {
      return 1 - Math.pow(1 - t, 3.5);
    };

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const easedProgress = easeSpring(progress);
      const current = startValue + (endValue - startValue) * easedProgress;

      setDisplayValue(current);

      if (progress < 1) {
        animFrameRef.current = requestAnimationFrame(step);
      } else {
        setDisplayValue(endValue);
        prevValueRef.current = endValue;
      }
    };

    animFrameRef.current = requestAnimationFrame(step);

    return () => {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, [value, duration]);

  return (
    <span className={`tabular-nums font-mono ${className}`}>
      {formatter(displayValue)}
    </span>
  );
};
