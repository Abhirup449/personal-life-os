import React from 'react';
import { Button } from './Button';

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}) => {
  return (
    <div className="flex flex-col items-center justify-center p-8 sm:p-12 text-center rounded-2xl border border-dashed border-hairline-strong bg-surface-elevated/60">
      <div className="p-3.5 rounded-2xl bg-surface-subtle border border-hairline text-accent mb-3">
        {icon}
      </div>
      <h4 className="text-base font-semibold text-ink-primary tracking-tight">{title}</h4>
      <p className="text-xs text-ink-muted max-w-sm mt-1 mb-4 leading-relaxed">{description}</p>
      {actionLabel && onAction && (
        <Button variant="secondary" size="sm" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
};
