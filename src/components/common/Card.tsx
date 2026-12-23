import React from 'react';
import { usePointerSpotlight } from '../../lib/motion/transitions';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
  glow?: boolean;
  interactive?: boolean;
}

export const Card: React.FC<CardProps> = ({
  children,
  className = '',
  glow = false,
  interactive,
  role,
  tabIndex,
  onClick,
  onKeyDown,
  onPointerMove,
  ...props
}) => {
  const isClickable = interactive ?? Boolean(onClick);
  const spotlight = usePointerSpotlight<HTMLDivElement>();

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(e);
    if (!e.defaultPrevented && isClickable && onClick && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      onClick(e as unknown as React.MouseEvent<HTMLDivElement>);
    }
  };

  return (
    <div
      role={role ?? (isClickable ? 'button' : undefined)}
      tabIndex={tabIndex ?? (isClickable ? 0 : undefined)}
      onClick={onClick}
      onKeyDown={handleKeyDown}
      onPointerMove={(e) => {
        spotlight.onPointerMove(e);
        onPointerMove?.(e);
      }}
      className={`tactile-card p-4 sm:p-5 ${
        glow ? 'card-glow border-accent/40' : ''
      } ${
        isClickable
          ? 'cursor-pointer hover:border-accent/45 hover:-translate-y-0.5 active:scale-[0.985] active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface-canvas select-none'
          : ''
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};
