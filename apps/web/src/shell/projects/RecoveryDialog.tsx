import React from 'react';
import { Dialog, Button, Icon } from '../../ui';
import { i18n } from '../../i18n';
import { AlertTriangle, Download, RefreshCcw, ShieldAlert } from 'lucide-react';
import { db } from '../../persistence/db';

export interface RecoveryDialogProps {
  type: 'corrupt' | 'private';
  open: boolean;
  onOpenChange: (open: boolean) => void;
  error?: Error;
}

export function RecoveryDialog({ type, open, onOpenChange, error }: RecoveryDialogProps) {
  const handleDownloadRaw = async () => {
    try {
      const projects = await db.projects.toArray();
      const assets = await db.assets.toArray();
      const data = {
        exportedAt: new Date().toISOString(),
        projects,
        assets: assets.map(a => ({ ...a, blob: '[BLOB DATA]' })), // Simplified for raw JSON
      };
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `studio-hybrid-recovery-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Failed to download recovery data', err);
    }
  };

  const handleReset = async () => {
    if (confirm(i18n.recovery.resetConfirm)) {
      await db.delete();
      window.location.reload();
    }
  };

  if (type === 'private') {
    return (
      <Dialog open={open} onOpenChange={onOpenChange} title={i18n.recovery.privateModeTitle}>
        <div className="space-y-4">
          <div className="p-3 bg-[var(--color-warning-surface)] border border-[var(--color-warning-border)] rounded-[var(--radius-lg)] flex gap-3">
            <Icon icon={ShieldAlert} size={20} className="text-[var(--color-warning)] shrink-0" />
            <p className="text-[var(--text-xs)] text-[var(--color-text)] leading-relaxed">
              {i18n.recovery.privateModeMsg}
            </p>
          </div>
          <div className="flex justify-end">
            <Button variant="primary" onClick={() => onOpenChange(false)}>Mengerti</Button>
          </div>
        </div>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={i18n.recovery.corruptTitle}>
      <div className="space-y-4">
        <div className="p-3 bg-[var(--color-danger-surface)] border border-[var(--color-danger-border)] rounded-[var(--radius-lg)] flex gap-3">
          <Icon icon={AlertTriangle} size={20} className="text-[var(--color-danger)] shrink-0" />
          <div className="space-y-1">
            <p className="text-[var(--text-xs)] text-[var(--color-text)] font-semibold">
              {error?.message || 'Unknown database error'}
            </p>
            <p className="text-[var(--text-xs)] text-[var(--color-text-muted)] leading-relaxed">
              {i18n.recovery.corruptMsg}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <Button variant="secondary" onClick={handleDownloadRaw} className="justify-start gap-2">
            <Icon icon={Download} size={14} />
            {i18n.recovery.downloadRaw}
          </Button>
          <Button variant="danger" onClick={handleReset} className="justify-start gap-2">
            <Icon icon={RefreshCcw} size={14} />
            {i18n.recovery.resetDb}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
