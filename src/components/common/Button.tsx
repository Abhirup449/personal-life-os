import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  icon,
  className = '',
  disabled,
  ...props
}) => {
  const baseStyles =
    'inline-flex items-center justify-center font-semibold rounded-xl transition-[transform,background-color,border-color,box-shadow,opacity,color] duration-150 ease-expo focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface-canvas disabled:opacity-50 disabled:cursor-not-allowed select-none active:scale-[0.97] hover:-translate-y-0.5 active:translate-y-0';

  const sizeStyles = {
    sm: 'text-xs px-3 py-1.5 min-h-[36px] gap-1.5',
    md: 'text-sm px-4 py-2 min-h-[40px] gap-2',
    lg: 'text-base px-5 py-2.5 min-h-[44px] gap-2.5',
  }[size];

  const variantStyles = {
    primary:
      'bg-accent hover:brightness-110 text-accent-contrast font-bold shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_8px_20px_-6px_var(--accent-soft)] border border-accent/40',
    secondary:
      'bg-surface-subtle hover:bg-surface-elevated text-ink-primary border border-hairline-strong hover:border-accent/40 shadow-[inset_0_1px_0_var(--border-specular)]',
    outline:
      'bg-transparent hover:bg-surface-subtle text-ink-body hover:text-ink-primary border border-hairline-strong hover:border-accent/50',
    danger:
      'bg-status-negative/10 hover:bg-status-negative/20 text-status-negative border border-status-negative/30',
    ghost:
      'bg-transparent hover:bg-surface-subtle/80 text-ink-muted hover:text-ink-primary',
  }[variant];

  return (
    <button
      className={`${baseStyles} ${sizeStyles} ${variantStyles} ${className}`}
      disabled={disabled}
      {...props}
    >
      {icon && <span className="shrink-0">{icon}</span>}
      {children}
    </button>
  );
};
