import React from 'react';
import { AlignDirection, AlignTarget, DistributeAxis } from '@studio-hybrid/core';
import {
  AlignStartVertical,
  AlignCenterVertical,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignCenterHorizontal,
  AlignEndHorizontal,
  AlignHorizontalSpaceBetween,
  AlignVerticalSpaceBetween,
} from 'lucide-react';
import { Icon } from '../ui/Icon';
import { i18n } from '../i18n';

export interface PositionControlsProps {
  selectedCount: number;
  disabled?: boolean;
  target: AlignTarget;
  onTargetChange: (target: AlignTarget) => void;
  onAlign: (direction: AlignDirection) => void;
  onDistribute: (axis: DistributeAxis) => void;
}

export function PositionControls({
  selectedCount,
  disabled = false,
  target,
  onTargetChange,
  onAlign,
  onDistribute,
}: PositionControlsProps) {
  const targetOptions: Array<{ value: AlignTarget; label: string }> =
    selectedCount >= 2
      ? [
          { value: 'selection', label: i18n.toolbar.alignToSelection },
          { value: 'safe-margin', label: i18n.toolbar.alignToMargin },
          { value: 'page', label: i18n.toolbar.alignToPage },
        ]
      : [
          { value: 'safe-margin', label: i18n.toolbar.alignToMargin },
          { value: 'page', label: i18n.toolbar.alignToPage },
        ];

  const alignButtons: Array<{
    dir: AlignDirection;
    label: string;
    icon: typeof AlignStartVertical;
    testId: string;
  }> = [
    { dir: 'left', label: i18n.toolbar.alignLeft, icon: AlignStartVertical, testId: 'align-btn-left' },
    { dir: 'center-x', label: i18n.toolbar.alignCenterH, icon: AlignCenterVertical, testId: 'align-btn-center-x' },
    { dir: 'right', label: i18n.toolbar.alignRight, icon: AlignEndVertical, testId: 'align-btn-right' },
    { dir: 'top', label: i18n.toolbar.alignTop, icon: AlignStartHorizontal, testId: 'align-btn-top' },
    { dir: 'center-y', label: i18n.toolbar.alignCenterV, icon: AlignCenterHorizontal, testId: 'align-btn-center-y' },
    { dir: 'bottom', label: i18n.toolbar.alignBottom, icon: AlignEndHorizontal, testId: 'align-btn-bottom' },
  ];

  const canDistribute = selectedCount >= 3 && !disabled;

  return (
    <div className="space-y-3" data-testid="position-controls">
      {/* Target Switcher */}
      <div>
        <div className="text-[var(--text-2xs)] font-bold uppercase tracking-wider text-[var(--color-text-muted)] mb-1">
          {i18n.toolbar.alignTargetLabel}
        </div>
        <div
          role="radiogroup"
          aria-label={i18n.toolbar.alignTargetLabel}
          className="grid gap-1 bg-[var(--color-surface-muted)] p-1 rounded-[var(--radius-md)] border border-[var(--color-border-muted)]"
          style={{ gridTemplateColumns: `repeat(${targetOptions.length}, minmax(0, 1fr))` }}
        >
          {targetOptions.map((opt) => {
            const isSelected = target === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={isSelected}
                aria-label={opt.label}
                data-testid={`align-target-${opt.value}`}
                disabled={disabled}
                onClick={() => onTargetChange(opt.value)}
                className={`px-2 py-1 text-[var(--text-xs-tight)] font-medium rounded-[var(--radius-sm)] transition duration-[var(--transition-fast)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)] disabled:opacity-40 disabled:pointer-events-none ${
                  isSelected
                    ? 'bg-[var(--color-surface)] text-[var(--color-primary)] shadow-[var(--shadow-sm)] font-semibold'
                    : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Align 6 directions */}
      <div>
        <div className="text-[var(--text-2xs)] font-bold uppercase tracking-wider text-[var(--color-text-muted)] mb-1">
          {i18n.toolbar.alignSection}
        </div>
        <div className="grid grid-cols-3 gap-1">
          {alignButtons.map((btn) => (
            <button
              key={btn.dir}
              type="button"
              data-testid={btn.testId}
              disabled={disabled}
              aria-label={btn.label}
              title={btn.label}
              onClick={() => onAlign(btn.dir)}
              className="h-8 flex items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border-muted)] bg-[var(--color-surface)] text-[var(--color-text)] hover:bg-[var(--color-surface-muted)] hover:border-[var(--color-primary-border)] cursor-pointer disabled:opacity-40 disabled:pointer-events-none transition duration-[var(--transition-fast)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)]"
            >
              <Icon icon={btn.icon} size={15} label={btn.label} />
            </button>
          ))}
        </div>
      </div>

      {/* Distribute (only relevant when multi-selected) */}
      {selectedCount >= 2 && (
        <div>
          <div className="text-[var(--text-2xs)] font-bold uppercase tracking-wider text-[var(--color-text-muted)] mb-1">
            {i18n.toolbar.distributeSection}
          </div>
          <div className="grid grid-cols-2 gap-1">
            <button
              type="button"
              data-testid="distribute-btn-horizontal"
              disabled={!canDistribute}
              aria-label={i18n.toolbar.distributeH}
              title={canDistribute ? i18n.toolbar.distributeH : i18n.toolbar.distributeMinHint}
              onClick={() => onDistribute('horizontal')}
              className="h-8 px-2 flex items-center justify-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border-muted)] bg-[var(--color-surface)] text-[var(--color-text)] hover:bg-[var(--color-surface-muted)] cursor-pointer disabled:opacity-40 disabled:pointer-events-none transition duration-[var(--transition-fast)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)]"
            >
              <Icon icon={AlignHorizontalSpaceBetween} size={15} label={i18n.toolbar.distributeH} />
              <span className="text-[var(--text-xs-tight)] font-medium">{i18n.toolbar.distributeHLabel}</span>
            </button>
            <button
              type="button"
              data-testid="distribute-btn-vertical"
              disabled={!canDistribute}
              aria-label={i18n.toolbar.distributeV}
              title={canDistribute ? i18n.toolbar.distributeV : i18n.toolbar.distributeMinHint}
              onClick={() => onDistribute('vertical')}
              className="h-8 px-2 flex items-center justify-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border-muted)] bg-[var(--color-surface)] text-[var(--color-text)] hover:bg-[var(--color-surface-muted)] cursor-pointer disabled:opacity-40 disabled:pointer-events-none transition duration-[var(--transition-fast)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)]"
            >
              <Icon icon={AlignVerticalSpaceBetween} size={15} label={i18n.toolbar.distributeV} />
              <span className="text-[var(--text-xs-tight)] font-medium">{i18n.toolbar.distributeVLabel}</span>
            </button>
          </div>
          {selectedCount < 3 && (
            <p className="text-[var(--text-2xs)] text-[var(--color-text-muted)] mt-1 leading-tight">
              {i18n.toolbar.distributeMinHint}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
