import React from 'react';

interface SectionHeaderProps {
  index?: string;
  eyebrow?: string;
  title: string;
  subtitle?: string;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
  size?: 'hero' | 'section';
}

/**
 * Editorial section header with numbered index cadence (e.g. "01 / OVERVIEW"),
 * tight-tracked display title, tabular metadata subtitle, and right-aligned actions.
 */
export const SectionHeader: React.FC<SectionHeaderProps> = ({
  index,
  eyebrow,
  title,
  subtitle,
  badge,
  actions,
  className = '',
  size = 'section',
}) => {
  return (
    <div
      className={`flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-hairline min-w-0 ${className}`}
    >
      <div className="space-y-1.5 min-w-0 flex-1">
        {(index || eyebrow) && (
          <div className="flex items-center gap-2.5 flex-wrap">
            {index && (
              <span className="font-mono text-[11px] font-semibold tracking-[0.16em] uppercase text-accent">
                {index}
              </span>
            )}
            {index && eyebrow && (
              <span className="text-ink-faint text-xs font-mono">/</span>
            )}
            {eyebrow && (
              <span className="font-mono text-[11px] font-medium tracking-[0.14em] uppercase text-ink-muted">
                {eyebrow}
              </span>
            )}
            {badge}
          </div>
        )}
        <h2
          className={`font-display font-bold tracking-tight text-ink-primary break-words ${
            size === 'hero'
              ? 'text-hero'
              : 'text-2xl sm:text-3xl tracking-[-0.025em]'
          }`}
        >
          {title}
        </h2>
        {subtitle && (
          <p className="text-xs sm:text-sm text-ink-muted max-w-2xl leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>

      {actions && (
        <div className="flex items-center gap-2 flex-wrap w-full lg:w-auto lg:shrink-0 max-w-full">
          {actions}
        </div>
      )}
    </div>
  );
};
