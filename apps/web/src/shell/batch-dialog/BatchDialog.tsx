import React, { useState } from 'react';
import { useDocumentStore } from '../../store/documentStore';
import { Dialog, Button, Slider, Select, Icon } from '../../ui';
import { t } from '../../i18n';
import { BatchKind, BatchCurve, DEFAULT_WORDSEARCH_THEMES } from '@studio-hybrid/core';
import { Layers, Zap, Info } from 'lucide-react';

export interface BatchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function BatchDialog({ open, onOpenChange }: BatchDialogProps) {
  const applyBatch = useDocumentStore((state) => state.applyBatch);
  
  const [kind, setKind] = useState<BatchKind>('mixed');
  const [count, setCount] = useState(20);
  const [curve, setCurve] = useState<BatchCurve>('progressive');
  const [baseSeed, setBaseSeed] = useState(0);
  const [wordTheme, setWordTheme] = useState(DEFAULT_WORDSEARCH_THEMES[0].name);
  const [titles, setTitles] = useState('');
  const [insertAt, setInsertAt] = useState<'after' | 'end'>('end');

  const handleGenerate = () => {
    applyBatch({
      kind,
      count,
      curve,
      baseSeed,
      wordTheme,
      titles,
      insertAt,
    });
    onOpenChange(false);
  };

  const handleRandomizeSeed = () => {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    setBaseSeed(arr[0] % 1000000);
  };

  const easyCount = Math.floor(count * 0.35);
  const mediumCount = Math.floor(count * 0.40);
  const hardCount = count - easyCount - mediumCount;

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={t('batch.dialogTitle')}>
      <div className="space-y-6">
        {/* Basic Config */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-[var(--text-xs)] font-bold text-[var(--color-text-muted)] uppercase tracking-wider">
              {t('batch.kind')}
            </label>
            <Select
              data-testid="select-batch-kind"
              value={kind}
              onChange={(v) => setKind(v as BatchKind)}
              options={[
                { value: 'mixed', label: t('batch.mixed') },
                { value: 'maze', label: t('elements.maze') },
                { value: 'wordsearch', label: t('elements.wordsearch') },
                { value: 'sudoku', label: t('elements.sudoku') },
              ]}
            />
          </div>
          <div className="space-y-2">
            <label className="text-[var(--text-xs)] font-bold text-[var(--color-text-muted)] uppercase tracking-wider">
              {t('batch.curve')}
            </label>
            <Select
              data-testid="select-batch-curve"
              value={curve}
              onChange={(v) => setCurve(v as BatchCurve)}
              options={[
                { value: 'progressive', label: t('batch.progressive') },
                { value: 'easy', label: t('batch.easy') },
                { value: 'medium', label: t('batch.medium') },
                { value: 'hard', label: t('batch.hard') },
              ]}
            />
          </div>
        </div>

        {/* Count Slider */}
        <div className="space-y-3 bg-[var(--color-surface-muted)] p-4 rounded-[var(--radius-lg)] border border-[var(--color-border-muted)]">
          <div className="flex items-center justify-between">
            <label className="text-[var(--text-sm)] font-bold">{t('batch.count')}</label>
            <span className="text-[var(--text-sm)] font-mono font-bold text-[var(--color-primary)] bg-[var(--color-primary-surface)] px-2 py-0.5 rounded-[var(--radius-sm)]">
              {count}
            </span>
          </div>
          <Slider 
            data-testid="slider-batch-count"
            value={[count]} 
            min={1} 
            max={200} 
            onChange={(v) => setCount(v[0])} 
          />
          
          {/* Difficulty Preview */}
          {curve === 'progressive' && (
            <div className="flex items-center gap-1.5 pt-1">
              <Icon icon={Info} size={12} className="text-[var(--color-text-muted)]" />
              <p className="text-[var(--text-xs-tight)] text-[var(--color-text-muted)]">
                {t('batch.difficultyBreakdown')
                  .replace('{easy}', String(easyCount))
                  .replace('{medium}', String(mediumCount))
                  .replace('{hard}', String(hardCount))}
              </p>
            </div>
          )}
        </div>

        {/* Advanced Options */}
        <div className="space-y-4">
          <div className="space-y-2">
            <label className="text-[var(--text-xs)] font-bold text-[var(--color-text-muted)] uppercase tracking-wider">
              {t('batch.titles')}
            </label>
            <input
              type="text"
              value={titles}
              onChange={(e) => setTitles(e.target.value)}
              placeholder="Contoh: Labirin"
              className="w-full px-3 py-2 bg-[var(--color-surface)] border border-[var(--color-border-muted)] rounded-[var(--radius-md)] text-[var(--text-sm)] focus:outline-none focus:ring-1 focus:ring-[var(--color-primary)]"
            />
          </div>

          {kind === 'wordsearch' && (
            <div className="space-y-2">
              <label className="text-[var(--text-xs)] font-bold text-[var(--color-text-muted)] uppercase tracking-wider">
                {t('batch.wordTheme')}
              </label>
              <Select
                value={wordTheme}
                onChange={(v) => setWordTheme(v)}
                options={DEFAULT_WORDSEARCH_THEMES.map(t => ({ value: t.name, label: t.name }))}
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-[var(--text-xs)] font-bold text-[var(--color-text-muted)] uppercase tracking-wider">
                {t('batch.insertAt')}
              </label>
              <Select
                value={insertAt}
                onChange={(v) => setInsertAt(v as 'after' | 'end')}
                options={[
                  { value: 'after', label: t('batch.insertAfter') },
                  { value: 'end', label: t('batch.insertEnd') },
                ]}
              />
            </div>
            <div className="space-y-2">
              <label className="text-[var(--text-xs)] font-bold text-[var(--color-text-muted)] uppercase tracking-wider">
                {t('batch.baseSeed')}
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  value={baseSeed}
                  onChange={(e) => setBaseSeed(parseInt(e.target.value) || 0)}
                  className="w-full px-3 py-2 bg-[var(--color-surface)] border border-[var(--color-border-muted)] rounded-[var(--radius-md)] text-[var(--text-sm)] font-mono"
                />
                <Button 
                   variant="secondary" 
                   size="sm" 
                   onClick={handleRandomizeSeed}
                   title="Acak Seed"
                >
                  <Icon icon={Zap} size={14} />
                </Button>
              </div>
            </div>
          </div>
        </div>

        <Button
          variant="primary"
          className="w-full py-6 text-[var(--text-md)] font-bold"
          onClick={handleGenerate}
        >
          <Icon icon={Layers} size={20} className="mr-2" />
          {t('batch.generate')}
        </Button>
      </div>
    </Dialog>
  );
}
