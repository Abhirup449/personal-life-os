import React from 'react';
import { usePointerSpotlight } from '../../lib/motion/transitions';

export interface SpotlightSurfaceProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
  interactive?: boolean;
  highlight?: boolean;
  asRegionLabel?: string;
}

/**
 * 1px top-lit specular glass container with pointer-tracking radial spotlight.
 * Falls back cleanly on touch devices and prefers-reduced-motion.
 */
export const SpotlightSurface: React.FC<SpotlightSurfaceProps> = ({
  children,
  className = '',
  interactive = false,
  highlight = false,
  asRegionLabel,
  onClick,
  onKeyDown,
  onPointerMove,
  role,
  tabIndex,
  ...props
}) => {
  const spotlight = usePointerSpotlight<HTMLDivElement>();
  const isClickable = interactive || Boolean(onClick);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(e);
    if (!e.defaultPrevented && isClickable && onClick && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      onClick(e as unknown as React.MouseEvent<HTMLDivElement>);
    }
  };

  return (
    <div
      role={role ?? (asRegionLabel ? 'region' : isClickable ? 'button' : undefined)}
      aria-label={asRegionLabel}
      tabIndex={tabIndex ?? (isClickable ? 0 : undefined)}
      onClick={onClick}
      onKeyDown={handleKeyDown}
      onPointerMove={(e) => {
        spotlight.onPointerMove(e);
        onPointerMove?.(e);
      }}
      className={`tactile-card ${
        highlight ? 'card-glow border-accent/40' : ''
      } ${
        isClickable
          ? 'cursor-pointer hover:border-accent/45 hover:-translate-y-0.5 active:scale-[0.99] active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface-canvas select-none'
          : ''
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};
