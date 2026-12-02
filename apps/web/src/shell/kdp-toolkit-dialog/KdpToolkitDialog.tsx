import React, { useState, useMemo } from 'react';
import { Dialog, Select } from '../../ui';
import { t } from '../../i18n';
import { printCostEstimateUsd, royaltyEstimateUsd, ESTIMATE_VERIFIED_ON, spineWidthMm, coverGeometry, gutterMm, type Document } from '@studio-hybrid/core';

export interface KdpToolkitDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  document?: Document;
}

export function KdpToolkitDialog({ open, onOpenChange, document }: KdpToolkitDialogProps) {
  const sourceDocument = document;
  const [pageCount, setPageCount] = useState(sourceDocument?.pages.length || 100);
  const [paper, setPaper] = useState<'white' | 'cream'>((sourceDocument?.meta.paper as 'white' | 'cream') || 'white');
  const [listPrice, setListPrice] = useState(7.99);

  const printCost = useMemo(() => printCostEstimateUsd(pageCount), [pageCount]);
  const royalty = useMemo(() => royaltyEstimateUsd(listPrice, printCost), [listPrice, printCost]);

  const inRange = Number.isFinite(printCost);
  let gutter: number | null = null;
  let spine: number | null = null;
  let geometry = null;
  if (inRange && sourceDocument) {
    gutter = gutterMm(pageCount);
    spine = spineWidthMm(pageCount, paper);
    geometry = coverGeometry({ ...sourceDocument.meta, paper }, pageCount);
  }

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
              data-testid="kdp-page-count"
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

        {inRange && (
          <div className="bg-[var(--color-surface-muted)] border border-[var(--color-border-muted)] p-3 rounded-[var(--radius-md)] space-y-2 text-[var(--text-sm)]">
            <div className="flex justify-between">
              <span>{t('kdpToolkit.spine')}</span>
              <span className="font-mono" data-testid="kdp-spine-width">{spine?.toFixed(2)} mm</span>
            </div>
            <div className="flex justify-between">
              <span>{t('kdpToolkit.gutter')}</span>
              <span className="font-mono" data-testid="kdp-gutter">{gutter?.toFixed(1)} mm</span>
            </div>
            <div className="flex justify-between">
              <span>{t('kdpToolkit.coverWidth')}</span>
              <span className="font-mono" data-testid="kdp-cover-width">{geometry?.totalWidthMm.toFixed(2)} mm</span>
            </div>
            <div className="flex justify-between">
              <span>{t('kdpToolkit.coverHeight')}</span>
              <span className="font-mono" data-testid="kdp-cover-height">{geometry?.totalHeightMm.toFixed(2)} mm</span>
            </div>
          </div>
        )}

        {!inRange && (
          <p data-testid="kdp-page-range-message" className="text-[var(--color-warning)] text-[var(--text-xs)]">
            {t('kdpToolkit.rangeMessage')}
          </p>
        )}

        <p data-testid="kdp-verification-date" className="text-[var(--text-xs-tight)] text-[var(--color-text-muted)] italic">
          {t('kdpToolkit.verifiedDate')} {ESTIMATE_VERIFIED_ON}
        </p>
        <div className="pt-2 border-t border-[var(--color-border-muted)] mt-4 flex justify-between items-center text-[var(--text-2xs)] text-[var(--color-text-muted)] font-mono">
          <span>{t('appName')} Studio</span>
          <span>v{(import.meta as unknown as { env?: { APP_VERSION?: string } }).env?.APP_VERSION || '0.1.0'}</span>
        </div>
      </div>
    </Dialog>
  );
}
