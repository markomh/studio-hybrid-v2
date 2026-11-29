import React, { useState, useEffect } from 'react';
import { Document, kdpData } from '@studio-hybrid/core';
import { Dialog, Button, Select } from '../../ui';
import { useDocumentStore } from '../../store/documentStore';
import { i18n } from '../../i18n';

export interface PageSetupDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  document: Document;
}

type TrimPreset = 'letter' | 'a4' | '6x9' | '8.5x8.5' | 'custom';

const TRIM_DIMENSIONS: Record<Exclude<TrimPreset, 'custom'>, { widthMm: number; heightMm: number }> = {
  letter: { widthMm: 215.9, heightMm: 279.4 },
  a4: { widthMm: 210, heightMm: 297 },
  '6x9': { widthMm: 152.4, heightMm: 228.6 },
  '8.5x8.5': { widthMm: 215.9, heightMm: 215.9 },
};

export function PageSetupDialog({ open, onOpenChange, document }: PageSetupDialogProps) {
  const updatePageSetup = useDocumentStore((state) => state.updatePageSetup);

  const [preset, setPreset] = useState<TrimPreset>(document.meta.trim.preset);
  const [widthMm, setWidthMm] = useState<number>(document.meta.trim.widthMm);
  const [heightMm, setHeightMm] = useState<number>(document.meta.trim.heightMm);
  const [bleedMm, setBleedMm] = useState<number>(document.meta.bleedMm);
  const [paper, setPaper] = useState<'white' | 'cream' | 'color'>(document.meta.paper);
  const [insideMm, setInsideMm] = useState<number>(document.meta.margins.insideMm);
  const [outsideMm, setOutsideMm] = useState<number>(document.meta.margins.outsideMm);
  const [topMm, setTopMm] = useState<number>(document.meta.margins.topMm);
  const [bottomMm, setBottomMm] = useState<number>(document.meta.margins.bottomMm);

  useEffect(() => {
    if (open) {
      setPreset(document.meta.trim.preset);
      setWidthMm(document.meta.trim.widthMm);
      setHeightMm(document.meta.trim.heightMm);
      setBleedMm(document.meta.bleedMm);
      setPaper(document.meta.paper);
      setInsideMm(document.meta.margins.insideMm);
      setOutsideMm(document.meta.margins.outsideMm);
      setTopMm(document.meta.margins.topMm);
      setBottomMm(document.meta.margins.bottomMm);
    }
  }, [open, document]);

  const handlePresetChange = (value: string) => {
    const nextPreset = value as TrimPreset;
    setPreset(nextPreset);
    if (nextPreset !== 'custom' && TRIM_DIMENSIONS[nextPreset]) {
      setWidthMm(TRIM_DIMENSIONS[nextPreset].widthMm);
      setHeightMm(TRIM_DIMENSIONS[nextPreset].heightMm);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updatePageSetup({
      trim: {
        preset,
        widthMm: Number(widthMm) || 215.9,
        heightMm: Number(heightMm) || 279.4,
      },
      bleedMm: Math.max(0, Number(bleedMm) || 0),
      paper,
      margins: {
        insideMm: Math.max(0, Number(insideMm) || 0),
        outsideMm: Math.max(0, Number(outsideMm) || 0),
        topMm: Math.max(0, Number(topMm) || 0),
        bottomMm: Math.max(0, Number(bottomMm) || 0),
      },
    });
    onOpenChange(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={i18n.inspector.pageSetupTitle}
      description={i18n.inspector.pageSetupDesc}
    >
      <form onSubmit={handleSubmit} data-testid="page-setup-form" className="space-y-4">
        {/* Preset Ukuran Trim */}
        <div className="space-y-1">
          <label className="text-[var(--text-xs)] font-semibold text-[var(--color-text)] block">
            {i18n.inspector.pageSetupPreset}
          </label>
          <Select
            data-testid="select-page-setup-preset"
            value={preset}
            onChange={handlePresetChange}
            options={[
              { value: 'letter', label: 'US Letter (215.9 × 279.4 mm)' },
              { value: '6x9', label: 'Trade 6×9 in (152.4 × 228.6 mm)' },
              { value: '8.5x8.5', label: 'Square 8.5×8.5 in (215.9 × 215.9 mm)' },
              { value: 'a4', label: 'A4 International (210 × 297 mm)' },
              { value: 'custom', label: i18n.inspector.pageSetupCustomPreset },
            ]}
          />
        </div>

        {/* Trim Dimensions */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label
              htmlFor="page-setup-width"
              className="text-[var(--text-xs-tight)] font-medium text-[var(--color-text-muted)] block"
            >
              {i18n.inspector.pageSetupWidth}
            </label>
            <input
              id="page-setup-width"
              data-testid="input-page-setup-width"
              type="number"
              step="0.1"
              min={50}
              max={500}
              value={widthMm}
              onChange={(e) => {
                setPreset('custom');
                setWidthMm(Number(e.target.value));
              }}
              className="w-full px-3 py-1.5 bg-[var(--color-surface-muted)] border border-[var(--color-border-muted)] rounded-[var(--radius-md)] text-[var(--text-xs)] text-[var(--color-text)] font-mono"
            />
          </div>
          <div className="space-y-1">
            <label
              htmlFor="page-setup-height"
              className="text-[var(--text-xs-tight)] font-medium text-[var(--color-text-muted)] block"
            >
              {i18n.inspector.pageSetupHeight}
            </label>
            <input
              id="page-setup-height"
              data-testid="input-page-setup-height"
              type="number"
              step="0.1"
              min={50}
              max={500}
              value={heightMm}
              onChange={(e) => {
                setPreset('custom');
                setHeightMm(Number(e.target.value));
              }}
              className="w-full px-3 py-1.5 bg-[var(--color-surface-muted)] border border-[var(--color-border-muted)] rounded-[var(--radius-md)] text-[var(--text-xs)] text-[var(--color-text)] font-mono"
            />
          </div>
        </div>

        {/* Bleed & Paper */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label
                htmlFor="page-setup-bleed"
                className="text-[var(--text-xs-tight)] font-medium text-[var(--color-text-muted)]"
              >
                {i18n.inspector.pageSetupBleed}
              </label>
              <button
                type="button"
                onClick={() => setBleedMm(kdpData.bleedMm)}
                className="text-[var(--text-2xs)] text-[var(--color-primary)] hover:underline font-medium"
              >
                KDP ({kdpData.bleedMm} mm)
              </button>
            </div>
            <input
              id="page-setup-bleed"
              data-testid="input-page-setup-bleed"
              type="number"
              step="0.005"
              min={0}
              max={20}
              value={bleedMm}
              onChange={(e) => setBleedMm(Number(e.target.value))}
              className="w-full px-3 py-1.5 bg-[var(--color-surface-muted)] border border-[var(--color-border-muted)] rounded-[var(--radius-md)] text-[var(--text-xs)] text-[var(--color-text)] font-mono"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[var(--text-xs-tight)] font-medium text-[var(--color-text-muted)] block">
              {i18n.inspector.pageSetupPaper}
            </label>
            <Select
              data-testid="select-page-setup-paper"
              value={paper}
              onChange={(v) => setPaper(v as 'white' | 'cream' | 'color')}
              options={[
                { value: 'white', label: i18n.inspector.pageSetupPaperWhite },
                { value: 'cream', label: i18n.inspector.pageSetupPaperCream },
                { value: 'color', label: i18n.inspector.pageSetupPaperColor },
              ]}
            />
          </div>
        </div>
        <p className="text-[var(--text-2xs)] text-[var(--color-text-muted)]">
          {i18n.inspector.pageSetupBleedKdpHint}
        </p>

        {/* Margins */}
        <div className="p-3 bg-[var(--color-surface-muted)] border border-[var(--color-border-muted)] rounded-[var(--radius-lg)] space-y-2">
          <span className="text-[var(--text-xs)] font-semibold text-[var(--color-text)] block">
            {i18n.inspector.pageSetupMargins}
          </span>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label
                htmlFor="page-setup-inside"
                className="text-[var(--text-xs-tight)] text-[var(--color-text-muted)] block"
              >
                {i18n.inspector.pageSetupMarginInside}
              </label>
              <input
                id="page-setup-inside"
                data-testid="input-page-setup-inside"
                type="number"
                step="0.1"
                min={0}
                max={60}
                value={insideMm}
                onChange={(e) => setInsideMm(Number(e.target.value))}
                className="w-full px-2 py-1 bg-[var(--color-surface)] border border-[var(--color-border-muted)] rounded-[var(--radius-md)] text-[var(--text-xs)] text-[var(--color-text)] font-mono"
              />
            </div>
            <div className="space-y-1">
              <label
                htmlFor="page-setup-outside"
                className="text-[var(--text-xs-tight)] text-[var(--color-text-muted)] block"
              >
                {i18n.inspector.pageSetupMarginOutside}
              </label>
              <input
                id="page-setup-outside"
                data-testid="input-page-setup-outside"
                type="number"
                step="0.1"
                min={0}
                max={60}
                value={outsideMm}
                onChange={(e) => setOutsideMm(Number(e.target.value))}
                className="w-full px-2 py-1 bg-[var(--color-surface)] border border-[var(--color-border-muted)] rounded-[var(--radius-md)] text-[var(--text-xs)] text-[var(--color-text)] font-mono"
              />
            </div>
            <div className="space-y-1">
              <label
                htmlFor="page-setup-top"
                className="text-[var(--text-xs-tight)] text-[var(--color-text-muted)] block"
              >
                {i18n.inspector.pageSetupMarginTop}
              </label>
              <input
                id="page-setup-top"
                data-testid="input-page-setup-top"
                type="number"
                step="0.1"
                min={0}
                max={60}
                value={topMm}
                onChange={(e) => setTopMm(Number(e.target.value))}
                className="w-full px-2 py-1 bg-[var(--color-surface)] border border-[var(--color-border-muted)] rounded-[var(--radius-md)] text-[var(--text-xs)] text-[var(--color-text)] font-mono"
              />
            </div>
            <div className="space-y-1">
              <label
                htmlFor="page-setup-bottom"
                className="text-[var(--text-xs-tight)] text-[var(--color-text-muted)] block"
              >
                {i18n.inspector.pageSetupMarginBottom}
              </label>
              <input
                id="page-setup-bottom"
                data-testid="input-page-setup-bottom"
                type="number"
                step="0.1"
                min={0}
                max={60}
                value={bottomMm}
                onChange={(e) => setBottomMm(Number(e.target.value))}
                className="w-full px-2 py-1 bg-[var(--color-surface)] border border-[var(--color-border-muted)] rounded-[var(--radius-md)] text-[var(--text-xs)] text-[var(--color-text)] font-mono"
              />
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-2 pt-2 border-t border-[var(--color-border-muted)]">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => onOpenChange(false)}
          >
            {i18n.inspector.pageSetupCancel}
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="sm"
            data-testid="btn-apply-page-setup"
          >
            {i18n.inspector.pageSetupApply}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
