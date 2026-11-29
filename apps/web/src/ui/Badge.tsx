import React from 'react';

export type BadgeVariant = 'default' | 'primary' | 'success' | 'warning' | 'danger';

export interface BadgeProps {
  variant?: BadgeVariant;
  children: React.ReactNode;
  className?: string;
}

const variantClasses: Record<BadgeVariant, string> = {
  default: 'bg-[var(--color-surface-muted)] text-[var(--color-text-muted)] border border-[var(--color-border)]',
  primary: 'bg-[var(--color-primary-surface)] text-[var(--color-primary)] border border-[var(--color-primary-border)]',
  success: 'bg-[var(--color-success-surface)] text-[var(--color-success)] border border-[var(--color-success-border)]',
  warning: 'bg-[var(--color-warning-surface)] text-[var(--color-warning)] border border-[var(--color-warning-border)]',
  danger: 'bg-[var(--color-danger-surface)] text-[var(--color-danger)] border border-[var(--color-danger-border)]',
};

export function Badge({ variant = 'default', children, className = '' }: BadgeProps) {
  return (
    <span
      className={[
        'inline-flex items-center px-1.5 py-0.5',
        'rounded-[var(--radius-sm)]',
        'text-[var(--text-xs)] font-medium leading-tight',
        'select-none',
        variantClasses[variant],
        className,
      ].join(' ')}
    >
      {children}
    </span>
  );
}
