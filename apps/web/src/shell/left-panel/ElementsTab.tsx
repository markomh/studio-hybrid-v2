import React, { useState, useEffect, useMemo } from 'react';
import { listDefinitions, PaletteEntry } from '@studio-hybrid/core';
import { i18n, t } from '../../i18n';
import { searchPalette } from './search';
import { getMostFrequentPaletteItems } from '../../persistence';
import { Icon } from '../../ui/Icon';
import {
  Search,
  Grid,
  Hash,
  FileText,
  Heading,
  AlignLeft,
  GripVertical,
  Layers,
  Sparkles,
  LucideIcon,
  Image as ImageIcon,
  Square,
  Circle,
  Minus,
} from 'lucide-react';

export interface ElementsTabProps {
  onAddItem: (entry: PaletteEntry) => void;
}

// Map string icon names from registry to Lucide icons
const ICON_MAP: Record<string, LucideIcon> = {
  Heading,
  AlignLeft,
  Grid,
  Search,
  Hash,
  FileText,
  Layers,
  Sparkles,
  Image: ImageIcon,
  Square,
  Circle,
  Minus,
};

function renderPaletteIcon(iconName: string) {
  const IconComponent = ICON_MAP[iconName] || Layers;
  return <IconComponent size={16} className="text-[var(--color-primary)]" />;
}

export function ElementsTab({ onAddItem }: ElementsTabProps) {
  const [query, setQuery] = useState('');
  const [frequentIds, setFrequentIds] = useState<string[]>([]);

  // Collect all palette entries strictly from registry (F3-B6 Invariant I-3)
  const allEntries: PaletteEntry[] = listDefinitions().flatMap((d) => d.palette);

  // Fetch most frequent items on mount
  useEffect(() => {
    let isMounted = true;
    getMostFrequentPaletteItems(4).then((ids) => {
      if (isMounted) {
        setFrequentIds(ids);
      }
    });
    return () => {
      isMounted = false;
    };
  }, []);

  // Filter entries based on search query
  const filteredEntries = useMemo(() => {
    return searchPalette(query, allEntries);
  }, [query, allEntries]);

  // Frequent items objects (only shown when not searching)
  const frequentEntries = useMemo(() => {
    if (query.trim().length > 0) return [];
    return frequentIds
      .map((id) => allEntries.find((e) => e.id === id))
      .filter((e): e is PaletteEntry => Boolean(e));
  }, [frequentIds, allEntries, query]);

  // Group filtered entries by category
  const categories = useMemo(() => {
    const map = new Map<string, PaletteEntry[]>();
    for (const entry of filteredEntries) {
      const cat = entry.category || 'other';
      if (!map.has(cat)) {
        map.set(cat, []);
      }
      map.get(cat)!.push(entry);
    }
    return Array.from(map.entries());
  }, [filteredEntries]);

  const handleDragStart = (e: React.DragEvent, entry: PaletteEntry) => {
    e.dataTransfer.setData('text/plain', entry.id);
    e.dataTransfer.setData('application/json', JSON.stringify({ paletteId: entry.id }));
    e.dataTransfer.effectAllowed = 'copy';
  };

  const handleKeyDown = (e: React.KeyboardEvent, entry: PaletteEntry) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onAddItem(entry);
    }
  };

  return (
    <div className="space-y-6" data-testid="elements-tab-content">
      {/* Search Input */}
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[var(--color-text-muted)]">
          <Icon icon={Search} size={14} />
        </div>
        <input
          type="search"
          data-testid="palette-search-input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={i18n.panel.searchPlaceholder}
          aria-label={i18n.panel.searchPlaceholder}
          className="w-full pl-8 pr-3 py-1.5 bg-[var(--color-surface)] border border-[var(--color-border-muted)] rounded-[var(--radius-md)] text-[var(--text-xs)] text-[var(--color-text)] placeholder-[var(--color-text-muted)] focus:outline-none focus:ring-1 focus:ring-[var(--color-primary)] focus:border-[var(--color-primary)] transition"
        />
      </div>

      {/* Empty State when no results */}
      {filteredEntries.length === 0 && (
        <div
          data-testid="palette-no-results"
          className="py-8 text-center text-[var(--text-xs)] text-[var(--color-text-muted)]"
        >
          {i18n.panel.noResults}
        </div>
      )}

      {/* "Paling sering" Section (max 4, when not searching and records exist) */}
      {frequentEntries.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[var(--text-xs)] font-bold tracking-wider uppercase text-[var(--color-text-muted)]">
              {i18n.panel.mostFrequent}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {frequentEntries.map((entry) => (
              <div
                key={`freq-${entry.id}`}
                role="button"
                tabIndex={0}
                data-testid={`palette-item-${entry.id}`}
                onClick={() => onAddItem(entry)}
                onKeyDown={(e) => handleKeyDown(e, entry)}
                draggable
                onDragStart={(e) => handleDragStart(e, entry)}
                title={`${t(entry.labelKey)}: ${t(entry.descriptionKey)}`}
                className="group relative bg-[var(--color-surface-muted)] border border-[var(--color-border-muted)] hover:bg-[var(--color-surface)] hover:border-[var(--color-primary)] hover:shadow-[var(--shadow-sm)] rounded-[var(--radius-md)] p-3 cursor-pointer transition duration-[var(--transition-fast)] flex flex-col justify-between select-none"
              >
                <div className="flex justify-between items-start mb-2">
                  <div className="w-7 h-7 bg-[var(--color-surface)] border border-[var(--color-border-muted)] rounded-[var(--radius-sm)] flex items-center justify-center group-hover:border-[var(--color-primary-border)] transition">
                    {renderPaletteIcon(entry.icon)}
                  </div>
                  <Icon icon={GripVertical} size={12} className="text-[var(--color-text-muted)] opacity-60 group-hover:opacity-100 transition" />
                </div>
                <div>
                  <div className="text-[var(--text-sm)] font-medium text-[var(--color-text)] truncate leading-tight">
                    {t(entry.labelKey)}
                  </div>
                </div>

                {/* Hover Tooltip */}
                <div className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 z-[var(--z-tooltip)] opacity-0 group-hover:opacity-100 transition-opacity duration-[var(--transition-fast)] bg-[var(--color-text)] text-[var(--color-text-inverse)] text-[var(--text-xs-tight)] py-1 px-2 rounded-[var(--radius-md)] shadow-[var(--shadow-md)] whitespace-nowrap hidden group-hover:block max-w-[200px] truncate">
                  {t(entry.descriptionKey)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Categorized Sections */}
      {categories.map(([category, entries]) => {
        const catKey = category as keyof typeof i18n.categories;
        const categoryLabel = i18n.categories[catKey] || category;

        return (
          <div key={category} className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[var(--text-xs)] font-bold tracking-wider uppercase text-[var(--color-text-muted)]">
                {categoryLabel}
              </span>
              <span className="text-[var(--text-xs-tight)] text-[var(--color-primary)] font-medium">
                {i18n.panel.clickOrDragCanvas}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {entries.map((entry) => (
                <div
                  key={entry.id}
                  role="button"
                  tabIndex={0}
                  data-testid={`palette-item-${entry.id}`}
                  onClick={() => onAddItem(entry)}
                  onKeyDown={(e) => handleKeyDown(e, entry)}
                  draggable
                  onDragStart={(e) => handleDragStart(e, entry)}
                  title={`${t(entry.labelKey)}: ${t(entry.descriptionKey)}`}
                  className="group relative bg-[var(--color-surface-muted)] border border-[var(--color-border-muted)] hover:bg-[var(--color-surface)] hover:border-[var(--color-primary)] hover:shadow-[var(--shadow-sm)] rounded-[var(--radius-md)] p-3 cursor-pointer transition duration-[var(--transition-fast)] flex flex-col justify-between select-none"
                >
                  <div className="flex justify-between items-start mb-2">
                    <div className="w-7 h-7 bg-[var(--color-surface)] border border-[var(--color-border-muted)] rounded-[var(--radius-sm)] flex items-center justify-center group-hover:border-[var(--color-primary-border)] transition">
                      {renderPaletteIcon(entry.icon)}
                    </div>
                    <Icon icon={GripVertical} size={12} className="text-[var(--color-text-muted)] opacity-60 group-hover:opacity-100 transition" />
                  </div>
                  <div>
                    <div className="text-[var(--text-sm)] font-medium text-[var(--color-text)] truncate leading-tight">
                      {t(entry.labelKey)}
                    </div>
                  </div>

                  {/* Hover Tooltip */}
                  <div className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 z-[var(--z-tooltip)] opacity-0 group-hover:opacity-100 transition-opacity duration-[var(--transition-fast)] bg-[var(--color-text)] text-[var(--color-text-inverse)] text-[var(--text-xs-tight)] py-1 px-2 rounded-[var(--radius-md)] shadow-[var(--shadow-md)] whitespace-nowrap hidden group-hover:block max-w-[200px] truncate">
                    {t(entry.descriptionKey)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
