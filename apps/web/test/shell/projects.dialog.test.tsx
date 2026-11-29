import React from 'react';
import { describe, it, expect } from 'vitest';
import { renderToString } from 'react-dom/server';
import { ProjectsDialogContent } from '../../src/shell/projects/ProjectsDialog';
import { i18n } from '../../src/i18n';

describe('F4-10 Projects Component Honest UI (No Hardcoded Data)', () => {
  it('renders honest empty state when there are no projects, without hardcoded fake names or numbers', () => {
    const html = renderToString(
      <ProjectsDialogContent
        initialProjects={[]}
        initialTrash={[]}
        initialQuota={{
          usedBytes: 10 * 1024 * 1024,
          quotaBytes: 100 * 1024 * 1024,
          percent: 10,
          isWarning: false,
        }}
        initialPersisted={false}
      />
    );

    // Verify honest empty state is rendered
    expect(html).toContain('data-testid="projects-empty-state"');
    expect(html).toContain(i18n.projects.emptyList);

    // Verify no hardcoded placeholder projects or numbers exist in the UI
    expect(html).not.toContain('Buku_Aktivitas_01');
    expect(html).not.toContain('50 Halaman');
    expect(html).not.toContain('Proyek Contoh');
  });

  it('renders storage quota warning when storage is at 85%', () => {
    const html = renderToString(
      <ProjectsDialogContent
        initialProjects={[]}
        initialTrash={[]}
        initialQuota={{
          usedBytes: 85 * 1024 * 1024,
          quotaBytes: 100 * 1024 * 1024,
          percent: 85,
          isWarning: true,
        }}
        initialPersisted={false}
      />
    );

    // Verify warning banner is displayed prominently
    expect(html).toContain('data-testid="storage-quota-warning"');
    expect(html).toContain('Peringatan Penyimpanan');
    expect(html).toContain('&gt;80%');
    expect(html).toContain('data-testid="storage-info-bar"');
  });
});
