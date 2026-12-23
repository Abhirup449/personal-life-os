import React, { useLayoutEffect, useRef, useState } from 'react';

export interface SegmentedOption<T extends string> {
  id: T;
  label: string;
  badge?: string | number;
}

interface SegmentedControlProps<T extends string> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  roleType?: 'tablist' | 'radiogroup';
  size?: 'sm' | 'md';
  className?: string;
}

/**
 * Tactile segmented control with hardware-accelerated sliding indicator pill
 * and minimum 44px touch targets.
 */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  roleType = 'tablist',
  size = 'md',
  className = '',
}: SegmentedControlProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [indicator, setIndicator] = useState<{ left: number; width: number } | null>(null);

  useLayoutEffect(() => {
    const updatePosition = () => {
      const activeEl = itemRefs.current[value];
      const containerEl = containerRef.current;
      if (!activeEl || !containerEl) return;
      const containerRect = containerEl.getBoundingClientRect();
      const activeRect = activeEl.getBoundingClientRect();
      setIndicator({
        left: activeRect.left - containerRect.left,
        width: activeRect.width,
      });
    };

    updatePosition();
    window.addEventListener('resize', updatePosition);
    return () => window.removeEventListener('resize', updatePosition);
  }, [value, options]);

  const itemRole = roleType === 'radiogroup' ? 'radio' : 'tab';

  return (
    <div
      ref={containerRef}
      role={roleType}
      aria-label={ariaLabel}
      className={`relative inline-flex items-center p-1 rounded-xl bg-surface-elevated border border-hairline shadow-[inset_0_1px_0_var(--border-specular)] w-fit max-w-full overflow-x-auto ${className}`}
    >
      {indicator && (
        <span
          aria-hidden="true"
          className="absolute left-0 top-1 bottom-1 rounded-lg bg-accent shadow-glow-sm transition-[transform,width] duration-200 ease-expo pointer-events-none"
          style={{
            width: `${indicator.width}px`,
            transform: `translate3d(${indicator.left}px, 0, 0)`,
          }}
        />
      )}

      {options.map((opt) => {
        const isActive = opt.id === value;
        return (
          <button
            key={opt.id}
            ref={(el) => {
              itemRefs.current[opt.id] = el;
            }}
            type="button"
            role={itemRole}
            aria-selected={roleType === 'tablist' ? isActive : undefined}
            aria-checked={roleType === 'radiogroup' ? isActive : undefined}
            onClick={() => onChange(opt.id)}
            className={`relative z-10 min-h-[40px] sm:min-h-[44px] ${
              size === 'sm' ? 'px-3 text-xs' : 'px-3.5 sm:px-4 text-xs'
            } rounded-lg font-semibold whitespace-nowrap flex items-center gap-1.5 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
              isActive
                ? 'text-accent-contrast font-bold'
                : 'text-ink-muted hover:text-ink-primary'
            }`}
          >
            <span>{opt.label}</span>
            {opt.badge !== undefined && (
              <span
                className={`font-mono text-[10px] px-1.5 py-0.5 rounded-full ${
                  isActive
                    ? 'bg-black/15 text-accent-contrast'
                    : 'bg-surface-subtle text-ink-muted'
                }`}
              >
                {opt.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
