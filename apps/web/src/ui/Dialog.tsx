import React from 'react';
import * as RadixDialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { IconButton } from './IconButton';

export type DialogSize = 'sm' | 'md' | 'lg' | 'xl';

export interface DialogProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: React.ReactNode;
  title: string;
  description?: string;
  size?: DialogSize;
  children: React.ReactNode;
}

const sizeClasses: Record<DialogSize, string> = {
  sm: 'sm:max-w-sm',
  md: 'sm:max-w-md',
  lg: 'sm:max-w-xl',
  xl: 'sm:max-w-2xl',
};

export function Dialog({
  open,
  onOpenChange,
  trigger,
  title,
  description,
  size = 'md',
  children,
}: DialogProps) {
  return (
    <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
      {trigger && <RadixDialog.Trigger asChild>{trigger}</RadixDialog.Trigger>}
      <RadixDialog.Portal>
        <RadixDialog.Overlay
          className={[
            'fixed inset-0 z-[var(--z-dialog)]',
            'bg-[var(--color-backdrop)] backdrop-blur-sm',
            'data-[state=open]:animate-in data-[state=open]:fade-in-0',
            'data-[state=closed]:animate-out data-[state=closed]:fade-out-0',
          ].join(' ')}
        />
        <RadixDialog.Content
          className={[
            'fixed z-[var(--z-dialog)] top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2',
            'w-[calc(100vw-2rem)] sm:w-full max-h-[85vh]',
            sizeClasses[size],
            'flex flex-col',
            'rounded-[var(--radius-xl)] bg-[var(--color-surface)] shadow-[var(--shadow-lg)]',
            'border border-[var(--color-border)]',
            'overflow-hidden',
            'focus:outline-none',
            'data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95',
            'data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95',
          ].join(' ')}
        >
          <div className="flex items-start justify-between gap-4 px-6 pt-6 pb-3 shrink-0">
            <div className="min-w-0 flex-1">
              <RadixDialog.Title className="text-[var(--text-lg)] font-semibold text-[var(--color-text)] leading-snug">
                {title}
              </RadixDialog.Title>
              {description && (
                <RadixDialog.Description className="mt-1 text-[var(--text-sm)] text-[var(--color-text-muted)]">
                  {description}
                </RadixDialog.Description>
              )}
            </div>
            <RadixDialog.Close asChild>
              <IconButton icon={X} label="Tutup" size="sm" className="shrink-0" />
            </RadixDialog.Close>
          </div>
          <div className="flex-1 min-h-0 overflow-y-auto px-6 pb-6 pt-1">
            {children}
          </div>
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}
