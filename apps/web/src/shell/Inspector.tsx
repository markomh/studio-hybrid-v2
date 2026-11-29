import React, { useState, useEffect, useRef, useMemo } from 'react';
import { i18n, t } from '../i18n';
import {
  Document,
  calculateEffectiveDpi,
  getElementDefinition,
  getSelectionBounds,
  margins,
  PropertyField,
  Element,
  AlignDirection,
  AlignTarget,
  DistributeAxis,
  ElementContext,
} from '@studio-hybrid/core';
import { Icon } from '../ui/Icon';
import {
  SlidersHorizontal,
  X,
  Lightbulb,
  AlertTriangle,
  Image as ImageIcon,
  Box,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Layers,
} from 'lucide-react';
import { useDocumentStore } from '../store/documentStore';
import { getAsset } from '../persistence/assets';
import { AssetRecord } from '../persistence/db';
import { PreflightCard } from './inspector/PreflightCard';
import { DocumentIssuesSection } from './inspector/DocumentIssuesSection';
import { PageSetupDialog } from './inspector/PageSetupDialog';
import { PositionControls } from './PositionControls';

export interface InspectorProps {
  document: Document;
  activePageId: string;
  isOpen: boolean;
  onClose?: () => void;
  selection?: string[];
  activeTab?: 'properties' | 'preflight';
  onTabChange?: (tab: 'properties' | 'preflight') => void;
}

interface CommitNumberInputProps {
  value: number;
  testId: string;
  label: string;
  unit?: string;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  validate?: (num: number) => string | null | undefined;
  onCommit: (num: number) => void;
}

function CommitNumberInput({
  value,
  testId,
  label,
  unit,
  min,
  max,
  step = 1,
  disabled = false,
  validate,
  onCommit,
}: CommitNumberInputProps) {
  const [draft, setDraft] = useState<string>(String(value));
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setDraft(String(value));
    setErrorMsg(null);
  }, [value]);

  const commitDraft = () => {
    const trimmed = draft.trim();
    if (trimmed === '') {
      setErrorMsg(i18n.inspector.invalidNumber);
      return;
    }
    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed)) {
      setErrorMsg(i18n.inspector.invalidNumber);
      return;
    }
    if (min !== undefined && parsed < min) {
      setErrorMsg(`${label}: minimal ${min}${unit ? ` ${unit}` : ''}`);
      return;
    }
    if (max !== undefined && parsed > max) {
      setErrorMsg(`${label}: maksimal ${max}${unit ? ` ${unit}` : ''}`);
      return;
    }
    if (validate) {
      const customErr = validate(parsed);
      if (customErr) {
        setErrorMsg(customErr);
        return;
      }
    }
    setErrorMsg(null);
    if (parsed !== value) {
      onCommit(parsed);
    }
  };

  return (
    <div>
      <label className="text-[var(--text-xs-tight)] text-[var(--color-text-muted)] block mb-1">
        {label}{unit ? ` (${unit})` : ''}
      </label>
      <input
        type="number"
        data-testid={testId}
        aria-label={label}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        value={draft}
        onChange={(e) => {
          setDraft(e.target.value);
          if (errorMsg) setErrorMsg(null);
        }}
        onBlur={commitDraft}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            commitDraft();
          } else if (e.key === 'Escape') {
            setDraft(String(value));
            setErrorMsg(null);
          }
        }}
        className={`w-full px-3 py-1.5 bg-[var(--color-surface-muted)] border rounded-[var(--radius-md)] text-[var(--text-xs)] text-[var(--color-text)] font-mono focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)] disabled:opacity-40 ${
          errorMsg ? 'border-[var(--color-danger)]' : 'border-[var(--color-border-muted)]'
        }`}
      />
      {errorMsg && (
        <p role="alert" className="text-[var(--text-2xs)] text-[var(--color-danger)] mt-1 leading-tight">
          {errorMsg}
        </p>
      )}
    </div>
  );
}

interface ReleaseCommitSliderProps {
  value: number;
  testId: string;
  label: string;
  unit?: string;
  min: number;
  max: number;
  step: number;
  disabled?: boolean;
  formatDisplay?: (val: number) => string;
  onCommit: (val: number) => void;
}

function ReleaseCommitSlider({
  value,
  testId,
  label,
  unit,
  min,
  max,
  step,
  disabled = false,
  formatDisplay,
  onCommit,
}: ReleaseCommitSliderProps) {
  const [liveValue, setLiveValue] = useState<number>(value);
  const isPointerSlidingRef = useRef<boolean>(false);
  const latestSlideValRef = useRef<number>(value);

  useEffect(() => {
    setLiveValue(value);
    latestSlideValRef.current = value;
  }, [value]);

  useEffect(() => {
    const handleGlobalRelease = () => {
      if (isPointerSlidingRef.current) {
        isPointerSlidingRef.current = false;
        if (latestSlideValRef.current !== value) {
          onCommit(latestSlideValRef.current);
        }
      }
    };
    window.addEventListener('pointerup', handleGlobalRelease);
    window.addEventListener('mouseup', handleGlobalRelease);
    window.addEventListener('touchend', handleGlobalRelease);
    return () => {
      window.removeEventListener('pointerup', handleGlobalRelease);
      window.removeEventListener('mouseup', handleGlobalRelease);
      window.removeEventListener('touchend', handleGlobalRelease);
    };
  }, [value, onCommit]);

  const flushSlideCommit = () => {
    if (!isPointerSlidingRef.current) return;
    isPointerSlidingRef.current = false;
    if (latestSlideValRef.current !== value) {
      onCommit(latestSlideValRef.current);
    }
  };

  const displayText = formatDisplay
    ? formatDisplay(liveValue)
    : `${liveValue}${unit ? ` ${unit}` : ''}`;

  return (
    <div>
      <div className="flex justify-between items-center mb-1">
        <label className="text-[var(--text-xs-tight)] text-[var(--color-text-muted)]">
          {label}
        </label>
        <span className="text-[var(--text-xs-tight)] font-mono font-semibold text-[var(--color-text)]">
          {displayText}
        </span>
      </div>
      <input
        type="range"
        data-testid={testId}
        aria-label={label}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        value={liveValue}
        onPointerDown={() => {
          isPointerSlidingRef.current = true;
        }}
        onMouseDown={() => {
          isPointerSlidingRef.current = true;
        }}
        onTouchStart={() => {
          isPointerSlidingRef.current = true;
        }}
        onChange={(e) => {
          const next = Number(e.target.value);
          setLiveValue(next);
          latestSlideValRef.current = next;
          if (!isPointerSlidingRef.current) {
            onCommit(next);
          }
        }}
        onPointerUp={flushSlideCommit}
        onMouseUp={flushSlideCommit}
        onTouchEnd={flushSlideCommit}
        onBlur={flushSlideCommit}
        className="w-full h-1.5 bg-[var(--color-border)] rounded-[var(--radius-lg)] appearance-none cursor-pointer accent-[var(--color-primary)] disabled:opacity-40"
      />
    </div>
  );
}

export function Inspector({
  document,
  activePageId,
  selection: propSelection,
  onClose,
  activeTab: propActiveTab,
  onTabChange,
}: InspectorProps) {
  const storeSelection = useDocumentStore((state) => state.selection);
  const selection = propSelection !== undefined ? propSelection : storeSelection;
  const updateElement = useDocumentStore((state) => state.updateElement);
  const setPageNumbering = useDocumentStore((state) => state.setPageNumbering);
  const alignSelection = useDocumentStore((state) => state.alignSelection);
  const distributeSelection = useDocumentStore((state) => state.distributeSelection);
  const storeActiveTab = useDocumentStore((state) => state.ui.activeInspectorTab);
  const setStoreActiveTab = useDocumentStore((state) => state.setActiveInspectorTab);
  const preflightState = useDocumentStore((state) => state.ui.preflight);

  const activeTab = propActiveTab || storeActiveTab || 'properties';
  const handleTabChange = (tab: 'properties' | 'preflight') => {
    if (onTabChange) onTabChange(tab);
    setStoreActiveTab(tab);
  };

  // Resolve all selected elements across pages & groups
  const selectedEntries = useMemo(() => {
    if (!selection || selection.length === 0) return [];
    const results: Array<{ element: Element; pageId: string }> = [];
    const pagesToSearch = document.cover ? [...document.pages, document.cover.page] : document.pages;

    for (const id of selection) {
      for (const page of pagesToSearch) {
        const direct = page.elements.find((el) => el.id === id);
        if (direct) {
          results.push({ element: direct, pageId: page.id });
          break;
        }
        let childFound = false;
        for (const candidate of page.elements) {
          if ('children' in candidate && Array.isArray(candidate.children)) {
            const child = candidate.children.find((c) => c.id === id);
            if (child) {
              results.push({ element: child, pageId: page.id });
              childFound = true;
              break;
            }
          }
        }
        if (childFound) break;
      }
    }
    return results;
  }, [document.pages, document.cover, selection]);

  const isMultiSelect = selectedEntries.length > 1;
  const singleEntry = selectedEntries.length === 1 ? selectedEntries[0] : null;
  const selectedId = singleEntry?.element.id || null;

  const [currentAsset, setCurrentAsset] = useState<AssetRecord | null>(null);
  const [isAdvancedOpen, setIsAdvancedOpen] = useState<boolean>(false);
  const [isPageSetupOpen, setIsPageSetupOpen] = useState<boolean>(false);
  const [multiAlignTarget, setMultiAlignTarget] = useState<AlignTarget>('selection');

  useEffect(() => {
    const el = singleEntry?.element;
    if (el) {
      const def = getElementDefinition(el);
      const assetIds = def?.getAssetIds?.(el) || [];
      if (assetIds.length > 0) {
        getAsset(assetIds[0]).then((a) => setCurrentAsset(a || null));
      } else {
        setCurrentAsset(null);
      }
    } else {
      setCurrentAsset(null);
    }
  }, [singleEntry]);

  const def = singleEntry ? getElementDefinition(singleEntry.element) : null;

  const dpi =
    def?.type === 'image' && currentAsset?.widthPx && singleEntry
      ? calculateEffectiveDpi(currentAsset.widthPx, singleEntry.element.w)
      : null;

  const pageIndex = document.pages.findIndex((p) => p.id === (singleEntry?.pageId || activePageId));
  const page = document.pages[pageIndex] || document.pages[0];
  const pageNumber = pageIndex >= 0 ? pageIndex + 1 : 1;
  const trim = document.meta.trim;

  const elementCtx: ElementContext = useMemo(() => {
    const idx = pageIndex >= 0 ? pageIndex : 0;
    const computed = margins(document, idx);
    return {
      pageWidthMm: trim.widthMm,
      pageHeightMm: trim.heightMm,
      margins: {
        topMm: computed.topMm,
        bottomMm: computed.bottomMm,
        leftMm: computed.leftMm,
        rightMm: computed.rightMm,
      },
    };
  }, [document, pageIndex, trim.widthMm, trim.heightMm]);

  const roleLabel = i18n.inspector.roles[page.role as keyof typeof i18n.inspector.roles] || page.role;
  const isLeft = pageIndex % 2 === 1;
  const spreadLabel = isLeft ? i18n.inspector.left : i18n.inspector.right;
  const gutterSideLabel = isLeft ? i18n.inspector.right : i18n.inspector.left;

  const getFieldValue = (el: Element, key: string): unknown => {
    const rec = el as unknown as Record<string, unknown>;
    if (rec[key] !== undefined) return rec[key];
    const params = rec.params as Record<string, unknown> | undefined;
    if (params && params[key] !== undefined) return params[key];
    return undefined;
  };

  const setFieldValue = (pageId: string, el: Element, key: string, val: unknown) => {
    const rec = el as unknown as Record<string, unknown>;
    if (rec.params && typeof rec.params === 'object') {
      const params = rec.params as Record<string, unknown>;
      updateElement(pageId, el.id, {
        params: { ...params, [key]: val },
      } as unknown as Partial<Element>);
    } else {
      updateElement(pageId, el.id, { [key]: val } as unknown as Partial<Element>);
    }
  };

  const handleResetGroup = (groupName: 'basic' | 'advanced') => {
    if (!singleEntry || !def || singleEntry.element.locked) return;
    const defaults = def.createDefault(elementCtx);
    const defaultRec = defaults as unknown as Record<string, unknown>;
    const currentEl = singleEntry.element;
    const currentRec = currentEl as unknown as Record<string, unknown>;
    const targetFields = def.propertySchema.filter((f) =>
      groupName === 'basic' ? f.group === 'basic' || !f.group : f.group === 'advanced'
    );

    const topUpdates: Record<string, unknown> = {};
    let paramsUpdates: Record<string, unknown> | null = null;

    for (const field of targetFields) {
      if (defaultRec[field.key] !== undefined) {
        topUpdates[field.key] = defaultRec[field.key];
      } else if (
        defaultRec.params &&
        typeof defaultRec.params === 'object' &&
        (defaultRec.params as Record<string, unknown>)[field.key] !== undefined
      ) {
        if (!paramsUpdates) {
          paramsUpdates = { ...((currentRec.params as Record<string, unknown>) || {}) };
        }
        paramsUpdates[field.key] = (defaultRec.params as Record<string, unknown>)[field.key];
      }
    }

    if (groupName === 'advanced') {
      topUpdates.x = defaults.x;
      topUpdates.y = defaults.y;
      topUpdates.w = defaults.w;
      topUpdates.h = defaults.h;
      if (def.capabilities.rotate) topUpdates.rotation = defaults.rotation;
      if (def.capabilities.opacity) topUpdates.opacity = defaults.opacity;
    }

    if (paramsUpdates) {
      topUpdates.params = paramsUpdates;
    }

    updateElement(singleEntry.pageId, currentEl.id, topUpdates as Partial<Element>);
  };

  const renderField = (field: PropertyField, el: Element, pageId: string) => {
    const value = getFieldValue(el, field.key);
    const fieldLabel = i18n.fields[field.key as keyof typeof i18n.fields] || t(field.labelKey);

    switch (field.kind) {
      case 'select':
        return (
          <div key={field.key} data-testid={`field-wrapper-${field.key}`}>
            <label className="text-[var(--text-xs-tight)] text-[var(--color-text-muted)] block mb-1">
              {fieldLabel}
            </label>
            <select
              data-testid={`inspector-field-${field.key}`}
              aria-label={fieldLabel}
              disabled={el.locked}
              value={String(value ?? '')}
              onChange={(e) => {
                const rawVal = e.target.value;
                const isNumeric = typeof value === 'number' || (field.min !== undefined && field.max !== undefined);
                const finalVal = isNumeric && !isNaN(Number(rawVal)) ? Number(rawVal) : rawVal;
                setFieldValue(pageId, el, field.key, finalVal);
              }}
              className="w-full px-3 py-1.5 bg-[var(--color-surface-muted)] border border-[var(--color-border-muted)] rounded-[var(--radius-md)] text-[var(--text-xs)] text-[var(--color-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)] disabled:opacity-40"
            >
              {field.options?.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {t(opt.labelKey)}
                </option>
              ))}
            </select>
          </div>
        );
      case 'slider':
        return (
          <div key={field.key} data-testid={`field-wrapper-${field.key}`}>
            <ReleaseCommitSlider
              value={Number(value) || 0}
              testId={`inspector-field-${field.key}`}
              label={fieldLabel}
              unit={field.unit}
              min={field.min ?? 0}
              max={field.max ?? 100}
              step={field.step ?? 1}
              disabled={el.locked}
              onCommit={(val) => setFieldValue(pageId, el, field.key, val)}
            />
          </div>
        );
      case 'number':
        return (
          <div key={field.key} data-testid={`field-wrapper-${field.key}`}>
            <CommitNumberInput
              value={Number(value) || 0}
              testId={`inspector-field-${field.key}`}
              label={fieldLabel}
              unit={field.unit}
              min={field.min}
              max={field.max}
              step={field.step ?? 1}
              disabled={el.locked}
              validate={field.validate ? (n) => field.validate!(n, el) : undefined}
              onCommit={(val) => setFieldValue(pageId, el, field.key, val)}
            />
          </div>
        );
      case 'color':
        return (
          <div key={field.key} data-testid={`field-wrapper-${field.key}`} className="flex items-center justify-between">
            <label className="text-[var(--text-xs-tight)] text-[var(--color-text-muted)]">
              {fieldLabel}
            </label>
            <input
              type="color"
              data-testid={`inspector-field-${field.key}`}
              aria-label={fieldLabel}
              disabled={el.locked}
              value={String(value || '#000000')}
              onChange={(e) => setFieldValue(pageId, el, field.key, e.target.value)}
              className="w-6 h-6 rounded-[var(--radius-sm)] cursor-pointer border border-[var(--color-border-muted)] bg-transparent disabled:opacity-40"
            />
          </div>
        );
      case 'switch':
        return (
          <div key={field.key} data-testid={`field-wrapper-${field.key}`} className="flex items-center justify-between">
            <label className="text-[var(--text-xs-tight)] text-[var(--color-text-muted)]">
              {fieldLabel}
            </label>
            <input
              type="checkbox"
              role="switch"
              data-testid={`inspector-field-${field.key}`}
              aria-label={fieldLabel}
              aria-checked={Boolean(value)}
              disabled={el.locked}
              checked={Boolean(value)}
              onChange={(e) => setFieldValue(pageId, el, field.key, e.target.checked)}
              className="w-4 h-4 rounded-[var(--radius-sm)] cursor-pointer accent-[var(--color-primary)] disabled:opacity-40"
            />
          </div>
        );
      case 'textarea':
        return (
          <div key={field.key} data-testid={`field-wrapper-${field.key}`}>
            <label className="text-[var(--text-xs-tight)] text-[var(--color-text-muted)] block mb-1">
              {fieldLabel}
            </label>
            <textarea
              data-testid={`inspector-field-${field.key}`}
              aria-label={fieldLabel}
              disabled={el.locked}
              rows={4}
              value={Array.isArray(value) ? value.join('\n') : String(value || '')}
              onChange={(e) => {
                const val = field.key === 'words' ? e.target.value.split('\n').filter(Boolean) : e.target.value;
                setFieldValue(pageId, el, field.key, val);
              }}
              className="w-full px-3 py-1.5 bg-[var(--color-surface-muted)] border border-[var(--color-border-muted)] rounded-[var(--radius-md)] text-[var(--text-xs)] text-[var(--color-text)] resize-y font-mono disabled:opacity-40"
            />
          </div>
        );
      case 'text':
        return (
          <div key={field.key} data-testid={`field-wrapper-${field.key}`}>
            <label className="text-[var(--text-xs-tight)] text-[var(--color-text-muted)] block mb-1">
              {fieldLabel}
            </label>
            <input
              type="text"
              data-testid={`inspector-field-${field.key}`}
              aria-label={fieldLabel}
              disabled={el.locked}
              value={String(value ?? '')}
              onChange={(e) => setFieldValue(pageId, el, field.key, e.target.value)}
              className="w-full px-3 py-1.5 bg-[var(--color-surface-muted)] border border-[var(--color-border-muted)] rounded-[var(--radius-md)] text-[var(--text-xs)] text-[var(--color-text)] disabled:opacity-40"
            />
          </div>
        );
      default:
        return null;
    }
  };

  const basicFields = def
    ? def.propertySchema.filter((f) => f.group === 'basic' || !f.group)
    : [];
  const advancedFields = def
    ? def.propertySchema.filter((f) => f.group === 'advanced')
    : [];

  const multiSelectionBounds = isMultiSelect
    ? getSelectionBounds(selectedEntries.map((entry) => entry.element))
    : null;
  const activeMultiPageId = selectedEntries[0]?.pageId || activePageId;

  const headerTitle = isMultiSelect
    ? i18n.inspector.multiSelected.replace('{count}', String(selectedEntries.length))
    : def
      ? t(def.labelKey)
      : i18n.inspector.pageProps;

  return (
    <aside
      data-testid="shell-inspector"
      role="region"
      aria-label="Inspector"
      tabIndex={0}
      className="w-[var(--inspector-width)] bg-[var(--color-surface)] border-l border-[var(--color-border-muted)] flex flex-col text-[var(--color-text)] select-none z-[var(--z-panel)] shadow-[var(--shadow-md)] shrink-0"
    >
      {/* Inspector Header */}
      <div className="h-[var(--header-height)] border-b border-[var(--color-border-muted)] px-5 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <div className="w-7 h-7 bg-[var(--color-primary)] text-[var(--color-primary-contrast)] rounded-[var(--radius-md)] flex items-center justify-center shadow-[var(--shadow-sm)]">
            <Icon icon={isMultiSelect ? Layers : singleEntry ? Box : SlidersHorizontal} size={15} />
          </div>
          <div>
            <h2
              data-testid="inspector-header-title"
              className="text-[var(--text-xs)] font-bold tracking-wider uppercase text-[var(--color-text-muted)]"
            >
              {headerTitle}
            </h2>
            <span className="text-[var(--text-xs-tight)] text-[var(--color-text-muted)]">Halaman {pageNumber}</span>
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            data-testid="btn-close-inspector"
            onClick={onClose}
            title={i18n.inspector.close}
            aria-label={i18n.inspector.close}
            className="text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-muted)] p-1 rounded-[var(--radius-sm)] transition duration-[var(--transition-fast)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)]"
          >
            <Icon icon={X} size={14} label={i18n.inspector.close} />
          </button>
        )}
      </div>

      {/* Tab Switcher: Properti vs Kesiapan Cetak */}
      <div className="flex items-center gap-1 p-1 bg-[var(--color-surface-muted)] border-b border-[var(--color-border-muted)]">
        <button
          type="button"
          data-testid="tab-inspector-properties"
          onClick={() => handleTabChange('properties')}
          className={`flex-1 py-1 px-3 rounded-[var(--radius-md)] text-[var(--text-xs)] font-medium transition duration-[var(--transition-fast)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)] ${
            activeTab === 'properties'
              ? 'bg-[var(--color-surface)] text-[var(--color-text)] shadow-[var(--shadow-sm)]'
              : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
          }`}
        >
          Properti
        </button>
        <button
          type="button"
          data-testid="tab-inspector-preflight"
          onClick={() => handleTabChange('preflight')}
          className={`flex-1 py-1 px-3 rounded-[var(--radius-md)] text-[var(--text-xs)] font-medium transition duration-[var(--transition-fast)] flex items-center justify-center gap-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)] ${
            activeTab === 'preflight'
              ? 'bg-[var(--color-surface)] text-[var(--color-text)] shadow-[var(--shadow-sm)]'
              : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
          }`}
        >
          <span>Kesiapan Cetak</span>
          {preflightState.result && preflightState.result.summary.errors > 0 && (
            <span className="px-1.5 py-0.5 bg-[var(--color-danger)] text-[var(--color-danger-contrast)] text-[var(--text-2xs)] font-bold rounded-[var(--radius-full)]">
              {preflightState.result.summary.errors}
            </span>
          )}
        </button>
      </div>

      {/* Inspector Scrollable Body */}
      <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4 space-y-4">
        {activeTab === 'preflight' ? (
          <PreflightCard document={document} />
        ) : isMultiSelect ? (
          <div className="space-y-4" data-testid="inspector-multi-selection">
            <DocumentIssuesSection
              document={document}
              onOpenPreflightTab={() => handleTabChange('preflight')}
            />

            <div className="bg-[var(--color-surface)] border border-[var(--color-border-muted)] rounded-[var(--radius-xl)] p-3 shadow-[var(--shadow-sm)] space-y-3">
              <div>
                <div className="text-[var(--text-xs)] font-bold tracking-wider uppercase text-[var(--color-text)]">
                  {i18n.inspector.multiSelected.replace('{count}', String(selectedEntries.length))}
                </div>
                <p className="text-[var(--text-xs-tight)] text-[var(--color-text-muted)] mt-1 leading-relaxed">
                  {i18n.inspector.multiSelectedDesc}
                </p>
              </div>

              {multiSelectionBounds && (
                <div className="grid grid-cols-2 gap-2 p-2 bg-[var(--color-surface-muted)] rounded-[var(--radius-md)] border border-[var(--color-border-muted)] text-[var(--text-xs-tight)] font-mono">
                  <div>X: {Number(multiSelectionBounds.x.toFixed(1))} mm</div>
                  <div>Y: {Number(multiSelectionBounds.y.toFixed(1))} mm</div>
                  <div>W: {Number(multiSelectionBounds.w.toFixed(1))} mm</div>
                  <div>H: {Number(multiSelectionBounds.h.toFixed(1))} mm</div>
                </div>
              )}

              <PositionControls
                selectedCount={selectedEntries.length}
                target={multiAlignTarget}
                onTargetChange={setMultiAlignTarget}
                onAlign={(dir: AlignDirection) => alignSelection(activeMultiPageId, dir, multiAlignTarget)}
                onDistribute={(axis: DistributeAxis) => distributeSelection(activeMultiPageId, axis)}
              />
            </div>
          </div>
        ) : singleEntry ? (
          <div className="space-y-4">
            {/* Low-DPI Warning first (Exception Before Summary) */}
            {dpi !== null && dpi < 300 && (
              <div className="p-3 rounded-[var(--radius-lg)] border bg-[var(--color-danger-surface)] border-[var(--color-danger-border)] flex items-start space-x-2">
                <Icon
                  icon={AlertTriangle}
                  size={14}
                  className="text-[var(--color-danger)] shrink-0 mt-0.5"
                />
                <div>
                  <div className="text-[var(--text-xs-tight)] font-bold text-[var(--color-danger)]">Resolusi Efektif</div>
                  <div className="text-[var(--text-xs)] font-semibold">{dpi} DPI</div>
                  <p className="text-[var(--text-2xs)] mt-1 text-[var(--color-danger)] leading-tight">
                    {i18n.image.dpiWarning}
                  </p>
                </div>
              </div>
            )}

            {/* Document Issues (Exception Before Summary) */}
            <DocumentIssuesSection
              document={document}
              onOpenPreflightTab={() => handleTabChange('preflight')}
            />

            {/* Informational DPI OK status shown after warnings/exceptions */}
            {dpi !== null && dpi >= 300 && (
              <div className="p-3 rounded-[var(--radius-lg)] border bg-[var(--color-success-surface)] border-[var(--color-success-border)] flex items-start space-x-2">
                <Icon
                  icon={ImageIcon}
                  size={14}
                  className="text-[var(--color-success)] shrink-0 mt-0.5"
                />
                <div>
                  <div className="text-[var(--text-xs-tight)] font-bold">Resolusi Efektif</div>
                  <div className="text-[var(--text-xs)]">{dpi} DPI</div>
                </div>
              </div>
            )}

            {/* Registry Property Schema: Dasar (terbuka) */}
            {basicFields.length > 0 && (
              <div
                data-testid="inspector-group-basic"
                className="bg-[var(--color-surface)] border border-[var(--color-border-muted)] rounded-[var(--radius-xl)] p-3 shadow-[var(--shadow-sm)] space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-xs)] font-bold tracking-wider uppercase text-[var(--color-text-muted)]">
                    {i18n.inspector.basicSection}
                  </span>
                  <div className="flex items-center gap-2">
                    {singleEntry.element.locked && (
                      <span className="bg-[var(--color-warning-surface)] border border-[var(--color-warning-border)] text-[var(--color-warning)] text-[var(--text-2xs)] font-bold px-1.5 py-0.5 rounded-[var(--radius-sm)] uppercase">
                        {i18n.inspector.lockedBadge}
                      </span>
                    )}
                    <button
                      type="button"
                      data-testid="inspector-reset-basic"
                      disabled={singleEntry.element.locked}
                      aria-label={`${i18n.inspector.resetSection} ${i18n.inspector.basicSection}`}
                      title={`${i18n.inspector.resetSection} ${i18n.inspector.basicSection}`}
                      onClick={() => handleResetGroup('basic')}
                      className="flex items-center gap-1 px-1.5 py-0.5 rounded-[var(--radius-sm)] text-[var(--text-2xs)] font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-muted)] cursor-pointer disabled:opacity-40 disabled:pointer-events-none transition duration-[var(--transition-fast)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)]"
                    >
                      <Icon icon={RotateCcw} size={11} label={i18n.inspector.resetSection} />
                      <span>{i18n.inspector.resetSection}</span>
                    </button>
                  </div>
                </div>
                {basicFields.map((field) => renderField(field, singleEntry.element, singleEntry.pageId))}
              </div>
            )}

            {/* Registry Property Schema + Universal Transformasi: Lanjutan (tertutup secara bawaan) */}
            <div
              data-testid="inspector-group-advanced"
              className="bg-[var(--color-surface)] border border-[var(--color-border-muted)] rounded-[var(--radius-xl)] p-3 shadow-[var(--shadow-sm)] space-y-3"
            >
              <button
                type="button"
                data-testid="inspector-toggle-advanced"
                aria-expanded={isAdvancedOpen}
                onClick={() => setIsAdvancedOpen((prev) => !prev)}
                className="w-full flex items-center justify-between text-[var(--text-xs)] font-bold text-[var(--color-text)] hover:text-[var(--color-primary)] transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)] rounded-[var(--radius-sm)]"
              >
                <div className="text-left">
                  <span className="text-[var(--text-xs)] font-bold tracking-wider uppercase text-[var(--color-text-muted)] block">
                    {i18n.inspector.advancedSection}
                  </span>
                  <span className="text-[var(--text-2xs)] font-normal text-[var(--color-text-muted)]">
                    {i18n.inspector.transformSection} ({Number(singleEntry.element.w.toFixed(1))} × {Number(singleEntry.element.h.toFixed(1))} {i18n.inspector.unitMm})
                  </span>
                </div>
                <Icon icon={isAdvancedOpen ? ChevronUp : ChevronDown} size={14} />
              </button>

              {isAdvancedOpen && (
                <div className="space-y-3 pt-2 border-t border-[var(--color-border-muted)]">
                  <div className="flex items-center justify-between">
                    <span className="text-[var(--text-2xs)] font-bold tracking-wider uppercase text-[var(--color-text-muted)]">
                      {i18n.inspector.transformSection}
                    </span>
                    <button
                      type="button"
                      data-testid="inspector-reset-advanced"
                      disabled={singleEntry.element.locked}
                      aria-label={`${i18n.inspector.resetSection} ${i18n.inspector.advancedSection}`}
                      title={`${i18n.inspector.resetSection} ${i18n.inspector.advancedSection}`}
                      onClick={() => handleResetGroup('advanced')}
                      className="flex items-center gap-1 px-1.5 py-0.5 rounded-[var(--radius-sm)] text-[var(--text-2xs)] font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-muted)] cursor-pointer disabled:opacity-40 disabled:pointer-events-none transition duration-[var(--transition-fast)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)]"
                    >
                      <Icon icon={RotateCcw} size={11} label={i18n.inspector.resetSection} />
                      <span>{i18n.inspector.resetSection}</span>
                    </button>
                  </div>

                  {/* X, Y, W, H in mm (Enter/blur commit) */}
                  <div className="grid grid-cols-2 gap-2">
                    <CommitNumberInput
                      value={Number(singleEntry.element.x.toFixed(2))}
                      testId="inspector-field-x"
                      label={i18n.inspector.posX}
                      unit={i18n.inspector.unitMm}
                      step={0.5}
                      disabled={singleEntry.element.locked}
                      onCommit={(val) => updateElement(singleEntry.pageId, selectedId!, { x: val })}
                    />
                    <CommitNumberInput
                      value={Number(singleEntry.element.y.toFixed(2))}
                      testId="inspector-field-y"
                      label={i18n.inspector.posY}
                      unit={i18n.inspector.unitMm}
                      step={0.5}
                      disabled={singleEntry.element.locked}
                      onCommit={(val) => updateElement(singleEntry.pageId, selectedId!, { y: val })}
                    />
                    <CommitNumberInput
                      value={Number(singleEntry.element.w.toFixed(2))}
                      testId="inspector-field-w"
                      label={i18n.inspector.widthW}
                      unit={i18n.inspector.unitMm}
                      min={1}
                      step={0.5}
                      disabled={singleEntry.element.locked}
                      validate={(n) => (n <= 0 ? i18n.inspector.invalidDimension : null)}
                      onCommit={(val) => updateElement(singleEntry.pageId, selectedId!, { w: val })}
                    />
                    <CommitNumberInput
                      value={Number(singleEntry.element.h.toFixed(2))}
                      testId="inspector-field-h"
                      label={i18n.inspector.heightH}
                      unit={i18n.inspector.unitMm}
                      min={1}
                      step={0.5}
                      disabled={singleEntry.element.locked}
                      validate={(n) => (n <= 0 ? i18n.inspector.invalidDimension : null)}
                      onCommit={(val) => updateElement(singleEntry.pageId, selectedId!, { h: val })}
                    />
                  </div>

                  {def?.capabilities.rotate && (
                    <ReleaseCommitSlider
                      value={singleEntry.element.rotation}
                      testId="inspector-field-rotation"
                      label={i18n.inspector.rotationLabel}
                      min={0}
                      max={360}
                      step={1}
                      disabled={singleEntry.element.locked}
                      formatDisplay={(v) => `${v}°`}
                      onCommit={(val) => updateElement(singleEntry.pageId, selectedId!, { rotation: val })}
                    />
                  )}

                  {def?.capabilities.opacity && (
                    <ReleaseCommitSlider
                      value={singleEntry.element.opacity}
                      testId="inspector-field-opacity"
                      label={i18n.inspector.opacityLabel}
                      min={0}
                      max={1}
                      step={0.01}
                      disabled={singleEntry.element.locked}
                      formatDisplay={(v) => `${Math.round(v * 100)}%`}
                      onCommit={(val) => updateElement(singleEntry.pageId, selectedId!, { opacity: val })}
                    />
                  )}

                  {advancedFields.map((field) => renderField(field, singleEntry.element, singleEntry.pageId))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <>
            {/* Exception Before Summary: Document Issues at top of Inspector */}
            <DocumentIssuesSection
              document={document}
              onOpenPreflightTab={() => handleTabChange('preflight')}
            />

            {/* Section 1: Primary Decision — Format & Page Setup Card */}
            <div
              data-testid="inspector-page-setup-card"
              className="bg-[var(--color-surface)] border border-[var(--color-primary-border)] rounded-[var(--radius-xl)] p-4 shadow-[var(--shadow-sm)] space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-[var(--text-xs)] font-bold tracking-wider uppercase text-[var(--color-text)]">
                  {i18n.inspector.formatSetup}
                </span>
                <span className="px-2 py-0.5 rounded-[var(--radius-sm)] bg-[var(--color-primary-surface)] text-[var(--color-primary)] text-[var(--text-2xs)] font-bold uppercase">
                  {trim.preset}
                </span>
              </div>

              <div className="space-y-2 text-[var(--text-xs)]">
                <div className="flex justify-between items-center text-[var(--color-text)]">
                  <span className="text-[var(--color-text-muted)]">{i18n.inspector.trimSize}</span>
                  <span className="font-semibold text-[var(--color-text)]">
                    {trim.widthMm} × {trim.heightMm} mm
                  </span>
                </div>
                <div className="flex justify-between items-center text-[var(--color-text)]">
                  <span className="text-[var(--color-text-muted)]">{i18n.inspector.bleed}</span>
                  <span className="text-[var(--color-success)] font-semibold">
                    {document.meta.bleedMm > 0 ? `Aktif (+${document.meta.bleedMm} mm)` : 'Tidak Aktif'}
                  </span>
                </div>
                <div className="flex justify-between items-center text-[var(--color-text)]">
                  <span className="text-[var(--color-text-muted)]">{i18n.inspector.gutter}</span>
                  <span className="font-semibold text-[var(--color-text)]">
                    {document.meta.margins.insideMm} mm
                  </span>
                </div>
                <div className="flex justify-between items-center text-[var(--color-text)]">
                  <span className="text-[var(--color-text-muted)]">{i18n.inspector.totalPages}</span>
                  <span className="font-semibold text-[var(--color-text)]">
                    {document.pages.length} Halaman
                  </span>
                </div>
              </div>

              <button
                type="button"
                data-testid="btn-open-page-setup"
                onClick={() => setIsPageSetupOpen(true)}
                className="w-full bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--color-primary-contrast)] rounded-[var(--radius-lg)] py-2 px-3 text-[var(--text-xs)] font-bold transition duration-[var(--transition-fast)] shadow-[var(--shadow-sm)] flex items-center justify-center gap-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)] active:scale-[0.98]"
              >
                <span>{i18n.inspector.changePageSetup}</span>
              </button>
            </div>

            {/* Section 2: Konteks Lembar Card */}
            <div
              data-testid="inspector-page-context-card"
              className="bg-[var(--color-surface)] border border-[var(--color-border-muted)] rounded-[var(--radius-xl)] p-3 shadow-[var(--shadow-sm)]"
            >
              <div className="flex justify-between items-center mb-3">
                <span className="text-[var(--text-xs)] font-bold tracking-wider uppercase text-[var(--color-text-muted)]">{i18n.inspector.pageContext}</span>
                <span className="bg-[var(--color-primary-surface)] text-[var(--color-primary)] border border-[var(--color-primary-border)] text-[var(--text-2xs)] font-bold px-2 py-0.5 rounded-[var(--radius-sm)]">
                  {roleLabel}
                </span>
              </div>

              <div className="space-y-2 text-[var(--text-xs)]">
                <div className="flex justify-between items-center text-[var(--color-text)]">
                  <span className="text-[var(--color-text-muted)]">{i18n.inspector.sheetNo}</span>
                  <span className="font-semibold text-[var(--color-text)]">Halaman {pageNumber}</span>
                </div>
                <div className="flex justify-between items-center text-[var(--color-text)]">
                  <span className="text-[var(--color-text-muted)]">{i18n.inspector.spreadPos}</span>
                  <span className="font-semibold text-[var(--color-text)] flex items-center space-x-1">
                    <span className="text-[var(--color-warning)] text-xs">●</span>
                    <span>{spreadLabel}</span>
                  </span>
                </div>
                <div className="flex justify-between items-center text-[var(--color-text)]">
                  <span className="text-[var(--color-text-muted)]">{i18n.inspector.gutterSide}</span>
                  <span className="font-semibold text-[var(--color-text)]">{gutterSideLabel}</span>
                </div>
              </div>

              <div className="mt-3 bg-[var(--color-surface-muted)] p-3 rounded-[var(--radius-lg)] border border-[var(--color-border-muted)] flex items-start space-x-2">
                <Icon icon={Lightbulb} size={14} className="text-[var(--color-warning)] shrink-0 mt-0.5" />
                <p className="text-[var(--text-xs-tight)] text-[var(--color-text-muted)] leading-relaxed italic">
                  {i18n.inspector.selectHint}
                </p>
              </div>
            </div>

            {/* Section 3: Penomoran Halaman Card (F4-2) */}
            <div data-testid="inspector-page-numbering-card" className="bg-[var(--color-surface)] border border-[var(--color-border-muted)] rounded-[var(--radius-xl)] p-3 shadow-[var(--shadow-sm)] space-y-3">
              <span className="text-[var(--text-xs)] font-bold tracking-wider uppercase text-[var(--color-text-muted)] block">
                {i18n.inspector.pageNumberingSection}
              </span>

              <div className="space-y-3 text-[var(--text-xs)]">
                <div>
                  <label className="text-[var(--text-xs-tight)] text-[var(--color-text-muted)] block mb-1">
                    {i18n.inspector.numberingStyle}
                  </label>
                  <select
                    data-testid="inspector-numbering-style"
                    value={page.numbering?.style || (page.role === 'front_matter' ? 'roman-lower' : page.role === 'cover' ? 'none' : 'arabic')}
                    onChange={(e) =>
                      setPageNumbering(page.id, {
                        style: e.target.value as 'arabic' | 'roman-lower' | 'roman-upper' | 'none',
                      })
                    }
                    className="w-full px-3 py-1.5 bg-[var(--color-surface-muted)] border border-[var(--color-border-muted)] rounded-[var(--radius-md)] text-[var(--text-xs)] text-[var(--color-text)]"
                  >
                    <option value="arabic">{i18n.inspector.numberingStyles.arabic}</option>
                    <option value="roman-lower">{i18n.inspector.numberingStyles['roman-lower']}</option>
                    <option value="roman-upper">{i18n.inspector.numberingStyles['roman-upper']}</option>
                    <option value="none">{i18n.inspector.numberingStyles.none}</option>
                  </select>
                </div>

                <div>
                  <label className="text-[var(--text-xs-tight)] text-[var(--color-text-muted)] block mb-1">
                    {i18n.inspector.startPageNumber}
                  </label>
                  <input
                    type="number"
                    min={1}
                    data-testid="inspector-numbering-start"
                    value={page.numbering?.start ?? 1}
                    onChange={(e) =>
                      setPageNumbering(page.id, {
                        start: Math.max(1, parseInt(e.target.value, 10) || 1),
                      })
                    }
                    className="w-full px-3 py-1.5 bg-[var(--color-surface-muted)] border border-[var(--color-border-muted)] rounded-[var(--radius-md)] text-[var(--text-xs)] text-[var(--color-text)] font-mono"
                  />
                </div>

                <div className="flex items-center space-x-2 pt-1">
                  <input
                    type="checkbox"
                    id="inspector-suppress-first"
                    data-testid="inspector-suppress-first"
                    checked={Boolean(page.numbering?.suppressFirst)}
                    onChange={(e) =>
                      setPageNumbering(page.id, {
                        suppressFirst: e.target.checked,
                      })
                    }
                    className="w-4 h-4 rounded-[var(--radius-sm)] text-[var(--color-primary)] border-[var(--color-border-muted)] focus:ring-[var(--color-primary)]"
                  />
                  <label htmlFor="inspector-suppress-first" className="text-[var(--text-xs)] text-[var(--color-text)] select-none">
                    {i18n.inspector.suppressFirstPage}
                  </label>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      <PageSetupDialog
        open={isPageSetupOpen}
        onOpenChange={setIsPageSetupOpen}
        document={document}
      />
    </aside>
  );
}

export default Inspector;
