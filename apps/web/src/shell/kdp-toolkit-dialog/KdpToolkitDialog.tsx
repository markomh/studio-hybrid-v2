import React, { useState, useMemo } from 'react';
import { Dialog, Select } from '../../ui';
import { t } from '../../i18n';
import { printCostEstimateUsd, royaltyEstimateUsd, ESTIMATE_VERIFIED_ON } from '@studio-hybrid/core';

export interface KdpToolkitDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function KdpToolkitDialog({ open, onOpenChange }: KdpToolkitDialogProps) {
  const [pageCount, setPageCount] = useState(100);
  const [paper, setPaper] = useState<'white' | 'cream'>('white');
  const [listPrice, setListPrice] = useState(7.99);

  const printCost = useMemo(() => printCostEstimateUsd(pageCount), [pageCount]);
  const royalty = useMemo(() => royaltyEstimateUsd(listPrice, printCost), [listPrice, printCost]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={t('kdpToolkit.title')}>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-[var(--text-xs)] font-bold">{t('kdpToolkit.pageCount')}</label>
            <input
              type="number"
              value={pageCount}
              onChange={(e) => setPageCount(Number(e.target.value))}
              className="w-full px-3 py-1 bg-[var(--color-surface-muted)] border border-[var(--color-border-muted)] rounded-[var(--radius-md)] text-[var(--text-xs)] text-[var(--color-text)] font-mono"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[var(--text-xs)] font-bold">{t('kdpToolkit.paper')}</label>
            <Select
              value={paper}
              onChange={(v) => setPaper(v as 'white' | 'cream')}
              options={[
                { value: 'white', label: t('kdpToolkit.paperWhite') },
                { value: 'cream', label: t('kdpToolkit.paperCream') },
              ]}
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-[var(--text-xs)] font-bold">{t('kdpToolkit.listPrice')}</label>
          <input
            type="number"
            value={listPrice}
            onChange={(e) => setListPrice(Number(e.target.value))}
            className="w-full px-3 py-1 bg-[var(--color-surface-muted)] border border-[var(--color-border-muted)] rounded-[var(--radius-md)] text-[var(--text-xs)] text-[var(--color-text)] font-mono"
          />
        </div>

        <div className="bg-[var(--color-surface-muted)] border border-[var(--color-border-muted)] p-3 rounded-[var(--radius-md)] space-y-2 text-[var(--text-sm)]">
          <div className="flex justify-between">
            <span>{t('kdpToolkit.estimatedPrintCost')}</span>
            <span className="font-mono">${printCost.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span>{t('kdpToolkit.estimatedRoyalty')}</span>
            <span className="font-mono">${royalty.toFixed(2)}</span>
          </div>
        </div>

        <p className="text-[var(--text-xs-tight)] text-[var(--color-text-muted)] italic">
          {t('kdpToolkit.verifiedDate')} {ESTIMATE_VERIFIED_ON}
        </p>
        <div className="pt-2 border-t border-[var(--color-border-muted)] mt-4 flex justify-between items-center text-[var(--text-2xs)] text-[var(--color-text-muted)] font-mono">
          <span>{t('appName')} Studio</span>
          <span>v{(import.meta as any).env.APP_VERSION || '0.1.0'}</span>
        </div>
      </div>
    </Dialog>
  );
}
