import React, { useEffect, useState, useRef } from 'react';
import { Dialog, Button, Icon } from '../../ui';
import {
  ProjectRecord,
  listProjects,
  listTrash,
  trashProject,
  restoreProject,
  deleteProjectPermanently,
  duplicateProject,
  renameProject,
  createProject,
  importProjectBackup,
  getStorageQuota,
  requestPersistentStorage,
  checkIsPersistentStorage,
  StorageQuotaInfo,
} from '../../persistence/projects';
import { exportBook } from '../../persistence/backup';
import { createDocument, layout, Document } from '@studio-hybrid/core';
import { i18n } from '../../i18n';
import {
  Trash2,
  FilePlus,
  FolderOpen,
  Copy,
  Edit2,
  Download,
  Upload,
  RotateCcw,
  AlertTriangle,
  HardDrive,
  CheckCircle,
  X,
  FileText,
} from 'lucide-react';

export type TrimPresetOption = 'letter' | 'a4' | '6x9' | '8.5x8.5' | 'custom';

export interface ProjectsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOpenProject: (id: string) => void;
}

const PRESET_OPTIONS: { id: 'letter' | 'a4' | '6x9' | '8.5x8.5'; label: string; desc: string }[] = [
  { id: 'letter', label: 'US Letter (8.5 × 11 in)', desc: '215.9 × 279.4 mm · Standar buku aktivitas' },
  { id: '6x9', label: 'Trade (6 × 9 in)', desc: '152.4 × 228.6 mm · Novel & buku teka-teki saku' },
  { id: '8.5x8.5', label: 'Square (8.5 × 8.5 in)', desc: '215.9 × 215.9 mm · Buku anak & ilustrasi' },
  { id: 'a4', label: 'A4 International', desc: '210.0 × 297.0 mm · Standar dokumen Eropa/Asia' },
];

function ProjectThumbnail({ doc }: { doc: Document }) {
  const firstPage = doc?.pages?.[0];
  if (!firstPage) {
    return (
      <div className="w-14 h-18 bg-[var(--color-surface-muted)] rounded-[var(--radius-sm)] border border-[var(--color-border-muted)] flex items-center justify-center text-[var(--text-xs-tight)] text-[var(--color-text-muted)] shrink-0">
        <Icon icon={FileText} size={18} />
      </div>
    );
  }

  try {
    const layoutRes = layout(doc, firstPage.id);
    const { widthMm, heightMm, primitives } = layoutRes;
    const viewBox = `0 0 ${widthMm} ${heightMm}`;

    return (
      <div className="w-14 h-18 bg-[var(--color-surface)] rounded-[var(--radius-sm)] shadow-[var(--shadow-sm)] border border-[var(--color-border-muted)] overflow-hidden shrink-0 flex items-center justify-center p-1">
        <svg viewBox={viewBox} className="w-full h-full pointer-events-none select-none">
          {primitives.slice(0, 30).map((prim, idx) => {
            if (prim.kind === 'rect') {
              return (
                <rect
                  key={idx}
                  x={prim.x}
                  y={prim.y}
                  width={prim.width}
                  height={prim.height}
                  fill={prim.fill || 'none'}
                  stroke={prim.stroke || 'none'}
                  strokeWidth={prim.strokeWidth || 0.5}
                />
              );
            }
            if (prim.kind === 'text') {
              return (
                <text
                  key={idx}
                  x={prim.x}
                  y={prim.y}
                  fontSize={prim.fontSizePt * (25.4 / 72)}
                  fill={prim.color || '#333'}
                >
                  {prim.text}
                </text>
              );
            }
            if (prim.kind === 'line') {
              return (
                <line
                  key={idx}
                  x1={prim.x1}
                  y1={prim.y1}
                  x2={prim.x2}
                  y2={prim.y2}
                  stroke={prim.stroke || '#000'}
                  strokeWidth={prim.strokeWidth || 0.5}
                />
              );
            }
            return null;
          })}
        </svg>
      </div>
    );
  } catch {
    return (
      <div className="w-14 h-18 bg-[var(--color-surface-muted)] rounded-[var(--radius-sm)] border border-[var(--color-border-muted)] flex items-center justify-center text-[var(--text-xs-tight)] text-[var(--color-text-muted)] shrink-0">
        <Icon icon={FileText} size={18} />
      </div>
    );
  }
}

export interface ProjectsContentProps {
  open?: boolean;
  initialProjects?: ProjectRecord[];
  initialTrash?: ProjectRecord[];
  initialQuota?: StorageQuotaInfo | null;
  initialPersisted?: boolean;
  onOpenProject?: (id: string) => void;
  onClose?: () => void;
}

export function ProjectsDialogContent({
  open = true,
  initialProjects,
  initialTrash,
  initialQuota,
  initialPersisted,
  onOpenProject,
  onClose,
}: ProjectsContentProps) {
  const [activeTab, setActiveTab] = useState<'projects' | 'trash'>('projects');
  const [projects, setProjects] = useState<ProjectRecord[]>(initialProjects || []);
  const [trash, setTrash] = useState<ProjectRecord[]>(initialTrash || []);
  const [quota, setQuota] = useState<StorageQuotaInfo | null>(initialQuota || null);
  const [isPersisted, setIsPersisted] = useState<boolean>(initialPersisted || false);
  const [isNewProjectOpen, setIsNewProjectOpen] = useState<boolean>(false);
  const [selectedPreset, setSelectedPreset] = useState<TrimPresetOption>('letter');

  // Rename state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState<string>('');

  // Permanent Delete Confirm state
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Import error / message
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const refreshData = async () => {
    try {
      const [projs, trsh, quotaInfo, persisted] = await Promise.all([
        listProjects(),
        listTrash(),
        getStorageQuota(),
        checkIsPersistentStorage(),
      ]);
      setProjects(projs);
      setTrash(trsh);
      setQuota(quotaInfo);
      setIsPersisted(persisted);
    } catch {
      // Ignore
    }
  };

  useEffect(() => {
    if (open) {
      refreshData();
      setErrorMessage(null);
      setEditingId(null);
      setConfirmDeleteId(null);
    }
  }, [open]);

  const handleCreateNewProject = async () => {
    try {
      const doc = createDocument(selectedPreset);
      const newId = await createProject(doc.meta.name, doc);
      await refreshData();
      setIsNewProjectOpen(false);
      onOpenProject?.(newId);
      onClose?.();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Gagal membuat proyek baru.');
    }
  };

  const handleDuplicate = async (id: string) => {
    try {
      await duplicateProject(id);
      await refreshData();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Gagal menduplikasi proyek.');
    }
  };

  const handleStartRename = (project: ProjectRecord) => {
    setEditingId(project.id);
    setEditingName(project.name);
  };

  const handleSaveRename = async (id: string) => {
    if (!editingName.trim()) return;
    try {
      await renameProject(id, editingName.trim());
      setEditingId(null);
      await refreshData();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Gagal mengganti nama.');
    }
  };

  const handleTrash = async (id: string) => {
    try {
      await trashProject(id);
      await refreshData();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Gagal memindahkan ke sampah.');
    }
  };

  const handleRestore = async (id: string) => {
    try {
      await restoreProject(id);
      await refreshData();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Gagal memulihkan proyek.');
    }
  };

  const handlePermanentDelete = async (id: string) => {
    try {
      await deleteProjectPermanently(id);
      setConfirmDeleteId(null);
      await refreshData();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Gagal menghapus permanen.');
    }
  };

  const handleExportBackup = async (project: ProjectRecord) => {
    try {
      const blob = await exportBook(project.document);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${project.name.replace(/[^a-zA-Z0-9_-]/g, '_')}.shbook`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Gagal mengekspor cadangan.');
    }
  };

  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setErrorMessage(null);
      await importProjectBackup(file);
      await refreshData();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Gagal mengimpor cadangan .shbook.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRequestPersist = async () => {
    const granted = await requestPersistentStorage();
    setIsPersisted(granted);
    await refreshData();
  };

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 MB';
    const mb = bytes / (1024 * 1024);
    if (mb < 1024) return `${mb.toFixed(1)} MB`;
    const gb = mb / 1024;
    return `${gb.toFixed(2)} GB`;
  };

  return (
    <div className="space-y-4 max-w-2xl w-full" data-testid="projects-dialog-content">
        {/* Error message banner */}
        {errorMessage && (
          <div
            data-testid="projects-error-banner"
            className="p-3 bg-[var(--color-danger-surface)] border border-[var(--color-danger-border)] text-[var(--color-danger)] rounded-[var(--radius-lg)] text-[var(--text-xs)] flex items-center justify-between"
          >
            <span>{errorMessage}</span>
            <button
              type="button"
              onClick={() => setErrorMessage(null)}
              className="text-[var(--color-danger)] hover:opacity-75"
            >
              <Icon icon={X} size={14} />
            </button>
          </div>
        )}

        {/* Quota Warning (Cognitive Priority for Threats) */}
        {quota && quota.isWarning && (
          <div
            data-testid="storage-quota-warning"
            className="p-3 bg-[var(--color-warning-surface)] border border-[var(--color-warning-border)] rounded-[var(--radius-lg)] text-[var(--text-xs)] text-[var(--color-text)] flex items-start gap-2 shadow-[var(--shadow-sm)]"
          >
            <Icon icon={AlertTriangle} size={16} className="text-[var(--color-warning)] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <span className="font-bold text-[var(--color-warning)]">Peringatan Penyimpanan</span>
              <p className="text-[var(--text-xs)] leading-relaxed">{i18n.projects.storageWarning}</p>
            </div>
          </div>
        )}

        {/* Action Header: Tabs & Main Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-border-muted)] pb-3">
          {/* Navigation Tabs */}
          <div className="flex items-center gap-1 bg-[var(--color-surface-muted)] p-1 rounded-[var(--radius-lg)] border border-[var(--color-border-muted)]">
            <button
              type="button"
              data-testid="tab-projects"
              onClick={() => setActiveTab('projects')}
              className={`px-3 py-1.5 rounded-[var(--radius-md)] text-[var(--text-xs)] font-semibold transition duration-[var(--transition-fast)] ${
                activeTab === 'projects'
                  ? 'bg-[var(--color-surface)] text-[var(--color-text)] shadow-[var(--shadow-sm)]'
                  : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
              }`}
            >
              {i18n.projects.projectsTab} ({projects.length})
            </button>
            <button
              type="button"
              data-testid="tab-trash"
              onClick={() => setActiveTab('trash')}
              className={`px-3 py-1.5 rounded-[var(--radius-md)] text-[var(--text-xs)] font-semibold transition duration-[var(--transition-fast)] ${
                activeTab === 'trash'
                  ? 'bg-[var(--color-surface)] text-[var(--color-text)] shadow-[var(--shadow-sm)]'
                  : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
              }`}
            >
              {i18n.projects.trashTab} ({trash.length})
            </button>
          </div>

          {/* Action Buttons: New Project & Import Backup */}
          <div className="flex items-center gap-2">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileInputChange}
              accept=".shbook,application/zip"
              className="hidden"
              data-testid="input-import-backup"
            />
            <Button
              variant="secondary"
              size="sm"
              data-testid="btn-import-backup"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1.5 text-[var(--text-xs)]"
            >
              <Icon icon={Upload} size={14} />
              <span>{i18n.projects.importBackup}</span>
            </Button>
            <Button
              variant="primary"
              size="sm"
              data-testid="btn-new-project"
              onClick={() => setIsNewProjectOpen(true)}
              className="flex items-center gap-1.5 text-[var(--text-xs)]"
            >
              <Icon icon={FilePlus} size={14} />
              <span>{i18n.projects.newProject}</span>
            </Button>
          </div>
        </div>

        {/* Modal / Selector for New Project Trim Size */}
        {isNewProjectOpen && (
          <div
            data-testid="new-project-panel"
            className="p-4 bg-[var(--color-surface-muted)] border border-[var(--color-border-muted)] rounded-[var(--radius-xl)] space-y-3 shadow-[var(--shadow-sm)] animate-in fade-in"
          >
            <div className="flex items-center justify-between">
              <span className="text-[var(--text-xs)] font-bold text-[var(--color-text)]">
                {i18n.projects.selectPreset}
              </span>
              <button
                type="button"
                onClick={() => setIsNewProjectOpen(false)}
                className="text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
              >
                <Icon icon={X} size={14} />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {PRESET_OPTIONS.map((opt) => (
                <div
                  key={opt.id}
                  data-testid={`preset-opt-${opt.id}`}
                  onClick={() => setSelectedPreset(opt.id)}
                  className={`p-3 rounded-[var(--radius-lg)] border cursor-pointer transition duration-[var(--transition-fast)] ${
                    selectedPreset === opt.id
                      ? 'bg-[var(--color-primary-surface)] border-[var(--color-primary)] text-[var(--color-text)]'
                      : 'bg-[var(--color-surface)] border-[var(--color-border-muted)] hover:bg-[var(--color-surface-muted)]'
                  }`}
                >
                  <div className="font-semibold text-[var(--text-xs)]">{opt.label}</div>
                  <div className="text-[var(--text-xs-tight)] text-[var(--color-text-muted)] mt-0.5">{opt.desc}</div>
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setIsNewProjectOpen(false)}
                className="text-[var(--text-xs)]"
              >
                {i18n.projects.cancel}
              </Button>
              <Button
                variant="primary"
                size="sm"
                data-testid="btn-confirm-create-project"
                onClick={handleCreateNewProject}
                className="text-[var(--text-xs)]"
              >
                {i18n.projects.create}
              </Button>
            </div>
          </div>
        )}

        {/* Tab 1: All Projects */}
        {activeTab === 'projects' && (
          <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
            {projects.length === 0 ? (
              <div
                data-testid="projects-empty-state"
                className="py-12 text-center text-[var(--color-text-muted)] space-y-2 bg-[var(--color-surface-muted)] rounded-[var(--radius-xl)] border border-[var(--color-border-muted)]"
              >
                <Icon icon={FolderOpen} size={28} className="mx-auto text-[var(--color-text-muted)]" />
                <p className="text-[var(--text-xs)] font-medium">{i18n.projects.emptyList}</p>
              </div>
            ) : (
              projects.map((p) => {
                const isEditing = editingId === p.id;
                return (
                  <div
                    key={p.id}
                    data-testid={`project-card-${p.id}`}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 bg-[var(--color-surface)] border border-[var(--color-border-muted)] rounded-[var(--radius-xl)] shadow-[var(--shadow-sm)] hover:border-[var(--color-primary-border)] transition duration-[var(--transition-fast)]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {/* Real layout thumbnail */}
                      <ProjectThumbnail doc={p.document} />
                      <div className="min-w-0 space-y-1">
                        {isEditing ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={editingName}
                              onChange={(e) => setEditingName(e.target.value)}
                              data-testid="input-rename-project"
                              className="px-2 py-0.5 text-[var(--text-xs)] border rounded-[var(--radius-sm)] bg-[var(--color-surface)]"
                              autoFocus
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleSaveRename(p.id);
                                if (e.key === 'Escape') setEditingId(null);
                              }}
                            />
                            <Button
                              size="sm"
                              variant="primary"
                              onClick={() => handleSaveRename(p.id)}
                              className="text-[var(--text-xs-tight)] py-0.5 px-2"
                            >
                              {i18n.projects.saveName}
                            </Button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <span
                              data-testid="project-title"
                              className="font-bold text-[var(--text-xs)] text-[var(--color-text)] truncate"
                            >
                              {p.name}
                            </span>
                            <button
                              type="button"
                              data-testid="btn-edit-name"
                              onClick={() => handleStartRename(p)}
                              title={i18n.projects.rename}
                              className="text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition duration-[var(--transition-fast)]"
                            >
                              <Icon icon={Edit2} size={11} />
                            </button>
                          </div>
                        )}
                        <div className="flex flex-wrap items-center gap-2 text-[var(--text-xs-tight)] text-[var(--color-text-muted)] font-mono">
                          <span>{p.document?.pages?.length || 0} Halaman</span>
                          <span>·</span>
                          <span>{new Date(p.updatedAt).toLocaleDateString()}</span>
                          <span>·</span>
                          <span>{p.document?.meta?.trim?.preset || 'letter'}</span>
                        </div>
                      </div>
                    </div>

                    {/* Actions Row */}
                    <div className="flex items-center gap-1 self-end sm:self-center shrink-0">
                      <Button
                        variant="ghost"
                        size="sm"
                        data-testid={`btn-open-${p.id}`}
                        onClick={() => {
                          onOpenProject?.(p.id);
                          onClose?.();
                        }}
                        className="text-[var(--text-xs)] font-semibold text-[var(--color-primary)]"
                      >
                        <Icon icon={FolderOpen} size={13} className="mr-1" />
                        <span>{i18n.projects.open}</span>
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        data-testid={`btn-duplicate-${p.id}`}
                        onClick={() => handleDuplicate(p.id)}
                        title={i18n.projects.duplicate}
                        className="text-[var(--color-text-muted)] hover:text-[var(--color-text)] px-2"
                      >
                        <Icon icon={Copy} size={13} />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        data-testid={`btn-export-${p.id}`}
                        onClick={() => handleExportBackup(p)}
                        title={i18n.projects.exportBackup}
                        className="text-[var(--color-text-muted)] hover:text-[var(--color-text)] px-2"
                      >
                        <Icon icon={Download} size={13} />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        data-testid={`btn-trash-${p.id}`}
                        onClick={() => handleTrash(p.id)}
                        title={i18n.projects.delete}
                        className="text-[var(--color-danger)] hover:bg-[var(--color-danger-surface)] px-2"
                      >
                        <Icon icon={Trash2} size={13} />
                      </Button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* Tab 2: Trash */}
        {activeTab === 'trash' && (
          <div className="space-y-3">
            <div className="text-[var(--text-xs)] text-[var(--color-text-muted)] bg-[var(--color-surface-muted)] p-3 rounded-[var(--radius-lg)] border border-[var(--color-border-muted)]">
              {i18n.projects.trashAutoDeleteNotice}
            </div>

            <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1">
              {trash.length === 0 ? (
                <div
                  data-testid="trash-empty-state"
                  className="py-12 text-center text-[var(--color-text-muted)] space-y-2 bg-[var(--color-surface-muted)] rounded-[var(--radius-xl)] border border-[var(--color-border-muted)]"
                >
                  <Icon icon={Trash2} size={28} className="mx-auto text-[var(--color-text-muted)]" />
                  <p className="text-[var(--text-xs)] font-medium">{i18n.projects.trashEmpty}</p>
                </div>
              ) : (
                trash.map((p) => (
                  <div
                    key={p.id}
                    data-testid={`trash-card-${p.id}`}
                    className="flex items-center justify-between p-3 bg-[var(--color-surface)] border border-[var(--color-border-muted)] rounded-[var(--radius-xl)] shadow-[var(--shadow-sm)]"
                  >
                    <div>
                      <span className="font-semibold text-[var(--text-xs)] text-[var(--color-text)]">
                        {p.name}
                      </span>
                      <div className="text-[var(--text-xs-tight)] text-[var(--color-text-muted)] mt-0.5">
                        Dihapus: {p.deletedAt ? new Date(p.deletedAt).toLocaleDateString() : '-'}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Button
                        variant="secondary"
                        size="sm"
                        data-testid={`btn-restore-${p.id}`}
                        onClick={() => handleRestore(p.id)}
                        className="flex items-center gap-1 text-[var(--text-xs)]"
                      >
                        <Icon icon={RotateCcw} size={12} />
                        <span>{i18n.projects.restore}</span>
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        data-testid={`btn-delete-perm-${p.id}`}
                        onClick={() => setConfirmDeleteId(p.id)}
                        className="flex items-center gap-1 text-[var(--text-xs)]"
                      >
                        <Icon icon={Trash2} size={12} />
                        <span>{i18n.projects.permanentDelete}</span>
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Confirmation Modal for Permanent Delete (Never delete permanently without confirmation!) */}
        {confirmDeleteId && (
          <div
            data-testid="confirm-permanent-delete-dialog"
            className="p-4 bg-[var(--color-danger-surface)] border border-[var(--color-danger-border)] rounded-[var(--radius-xl)] space-y-3 shadow-[var(--shadow-sm)] animate-in fade-in"
          >
            <div className="font-bold text-[var(--text-xs)] text-[var(--color-danger)] flex items-center gap-1.5">
              <Icon icon={AlertTriangle} size={15} />
              <span>{i18n.projects.confirmPermanentDelete}</span>
            </div>
            <p className="text-[var(--text-xs)] text-[var(--color-text)] leading-relaxed">
              {i18n.projects.confirmPermanentDeleteMsg}
            </p>
            <div className="flex justify-end gap-2 pt-1">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setConfirmDeleteId(null)}
                className="text-[var(--text-xs)]"
              >
                {i18n.projects.cancel}
              </Button>
              <Button
                variant="danger"
                size="sm"
                data-testid="btn-confirm-delete-permanent"
                onClick={() => handlePermanentDelete(confirmDeleteId)}
                className="text-[var(--text-xs)] font-bold"
              >
                {i18n.projects.confirmYes}
              </Button>
            </div>
          </div>
        )}

        {/* Storage Info Footer */}
        <div
          data-testid="storage-info-bar"
          className="pt-3 border-t border-[var(--color-border-muted)] flex flex-wrap items-center justify-between gap-2 text-[var(--text-xs-tight)] text-[var(--color-text-muted)]"
        >
          <div className="flex items-center gap-2">
            <Icon icon={HardDrive} size={14} className="text-[var(--color-primary)]" />
            <span>
              {i18n.projects.storageUsage}:{' '}
              <strong className="font-mono text-[var(--color-text)]">
                {quota ? formatBytes(quota.usedBytes) : '0 MB'}
              </strong>{' '}
              / {quota && quota.quotaBytes > 0 ? formatBytes(quota.quotaBytes) : '1 GB'} (
              {quota ? quota.percent.toFixed(1) : 0}%)
            </span>
          </div>

          <div>
            {isPersisted ? (
              <span className="flex items-center gap-1 text-[var(--color-success)] font-medium">
                <Icon icon={CheckCircle} size={12} />
                <span>{i18n.projects.storagePersistActive}</span>
              </span>
            ) : (
              <button
                type="button"
                data-testid="btn-request-persist"
                onClick={handleRequestPersist}
                className="text-[var(--color-primary)] hover:underline font-semibold"
              >
                {i18n.projects.storagePersistRequest}
              </button>
            )}
          </div>
        </div>
      </div>
  );
}

export function ProjectsDialog({ open, onOpenChange, onOpenProject }: ProjectsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={i18n.projects.dialogTitle} size="xl">
      <ProjectsDialogContent
        open={open}
        onOpenProject={onOpenProject}
        onClose={() => onOpenChange(false)}
      />
    </Dialog>
  );
}
