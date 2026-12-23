import React from 'react';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'brand' | 'teal' | 'emerald' | 'amber' | 'blue' | 'rose' | 'muted';
  size?: 'sm' | 'md';
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'brand',
  size = 'md',
  className = '',
}) => {
  const sizeStyles = size === 'sm' ? 'text-[10px] px-2 py-0.5' : 'text-[11px] px-2.5 py-1';

  const variantStyles = {
    brand: 'bg-accent-soft text-accent border border-accent-border',
    teal: 'bg-accent-soft text-accent border border-accent-border',
    emerald: 'bg-status-positive/10 text-status-positive border border-status-positive/25',
    amber: 'bg-status-warning/10 text-status-warning border border-status-warning/25',
    blue: 'bg-accent-soft text-accent border border-accent-border',
    rose: 'bg-status-negative/10 text-status-negative border border-status-negative/25',
    muted: 'bg-surface-subtle text-ink-muted border border-hairline',
  }[variant];

  return (
    <span className={`inline-flex items-center font-mono font-medium rounded-full ${sizeStyles} ${variantStyles} ${className}`}>
      {children}
    </span>
  );
};
