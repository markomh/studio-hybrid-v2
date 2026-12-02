import React from 'react';
import { i18n } from '../i18n';
import { Icon } from '../ui/Icon';
import { Puzzle, Frame, FileText, Plus, BookOpen, ListTree, LucideIcon } from 'lucide-react';

export type RailTab = 'elements' | 'frame' | 'pages' | 'cover' | 'structure';

export interface LeftRailProps {
  activeTab: RailTab;
  onSelectTab: (tab: RailTab) => void;
  isOpen: boolean;
  onAddPage?: () => void;
}

const railTabs: Array<{ id: RailTab; label: string; icon: LucideIcon; testId?: string }> = [
  { id: 'elements', label: i18n.rail.elements, icon: Puzzle },
  { id: 'frame', label: i18n.rail.frame, icon: Frame },
  { id: 'pages', label: i18n.rail.pages, icon: FileText },
  { id: 'cover', label: i18n.rail.cover, icon: BookOpen, testId: 'rail-tab-cover' },
  { id: 'structure', label: i18n.rail.structure, icon: ListTree, testId: 'rail-tab-structure' },
];

export function LeftRail({ activeTab, onSelectTab, isOpen, onAddPage }: LeftRailProps) {
  return (
    <aside
      data-testid="shell-left-rail"
      role="region"
      aria-label="Left Rail"
      tabIndex={0}
      className="w-[var(--rail-width)] bg-[var(--color-surface)] border-r border-[var(--color-border-muted)] flex flex-col items-center py-4 text-[var(--color-text-muted)] select-none z-[var(--z-rail)] shrink-0 shadow-[var(--shadow-sm)]"
    >
      {/* Top tabs */}
      <div className="flex flex-col items-center space-y-5 w-full px-1.5">
        {railTabs.map((tab) => {
          const isActive = isOpen && activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              {...(tab.testId ? { 'data-testid': tab.testId } : {})}
              onClick={() => onSelectTab(tab.id)}
              className={`w-full flex flex-col items-center py-2 px-1 rounded-[var(--radius-lg)] transition duration-[var(--transition-fast)] relative cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)] ${
                isActive
                  ? 'bg-[var(--color-primary-surface)] text-[var(--color-primary)] border border-[var(--color-primary-border)] font-semibold shadow-[var(--shadow-sm)]'
                  : 'hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-text)] text-[var(--color-text-muted)]'
              }`}
              title={tab.label}
            >
              <Icon icon={tab.icon} size={18} className="mb-1.5" />
              <span className="text-[var(--text-xs-tight)] tracking-tight">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Spacer to push '+' button to bottom */}
      <div className="flex-1" />

      {/* Bottom '+' Button to Add Page */}
      <div className="pb-2">
        <button
          type="button"
          onClick={onAddPage}
          title={i18n.rail.add}
          className="w-9 h-9 rounded-[var(--radius-lg)] bg-[var(--color-surface-muted)] hover:bg-[var(--color-border-muted)] border border-[var(--color-border-muted)] text-[var(--color-text)] flex items-center justify-center transition duration-[var(--transition-fast)] shadow-[var(--shadow-sm)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)] active:scale-[0.98]"
        >
          <Icon icon={Plus} size={16} label={i18n.rail.add} />
        </button>
      </div>
    </aside>
  );
}

export default LeftRail;
