import React, { useState, useEffect, useRef } from 'react';
import { useDocumentStore } from '../../store/documentStore';
import { Dialog } from '../../ui/Dialog';
import { Button } from '../../ui/Button';
import { Switch } from '../../ui/Switch';
import { Icon } from '../../ui/Icon';
import { Badge } from '../../ui/Badge';
import { t } from '../../i18n';
import { 
  AlertTriangle, 
  CheckCircle2, 
  FileText, 
  Archive, 
  Download, 
  XCircle,
  Loader2,
} from 'lucide-react';
import { runExportJob, ExportJobResult } from './exportJob';
import { getPreflightDisplayInfo } from '../preflight/preflightHelper';

export interface ExportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ExportDialog({ open, onOpenChange }: ExportDialogProps) {
  const doc = useDocumentStore((state) => state.document);
  const preflight = useDocumentStore((state) => state.ui.preflight);
  const [exportType, setExportType] = useState<'pdf' | 'zip'>('pdf');
  const [withBleed, setWithBleed] = useState(false);
  const [monochrome, setMonochrome] = useState(false);
  const [exportAnyway, setExportAnyway] = useState(false);
  
  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [step, setStep] = useState<'idle' | 'rendering' | 'verifying' | 'success' | 'error'>('idle');
  const [result, setResult] = useState<ExportJobResult | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  
  const abortControllerRef = useRef<AbortController | null>(null);

  const preflightInfo = getPreflightDisplayInfo(preflight, doc);
  const hasErrors = preflightInfo.errors > 0;
  const canExport = !hasErrors || exportAnyway;

  const handleExport = async () => {
    if (!canExport || isExporting) return;
    
    setIsExporting(true);
    setStep('rendering');
    setProgress(0);
    
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const exportResult = await runExportJob(doc, {
        type: exportType,
        withBleed,
        monochrome,
        onProgress: (p) => setProgress(p),
        signal: controller.signal,
        preflightSummary: {
          errors: preflightInfo.errors,
          warnings: preflightInfo.warnings,
        },
      });

      setStep('verifying');
      // Artificial delay for verification to show UI feedback as requested (F4-5 "menampilkan daftar periksa")
      await new Promise(r => setTimeout(r, 800));
      
      setResult(exportResult);
      setStep('success');

      // Trigger download
      const url = URL.createObjectURL(exportResult.blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = exportResult.filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

    } catch (err: unknown) {
      if (err instanceof Error && err.message === 'Export aborted') {
        setStep('idle');
      } else {
        console.error('Export failed:', err);
        setExportError(err instanceof Error ? err.message : 'Terjadi kesalahan yang tidak diketahui.');
        setStep('error');
      }
    } finally {
      setIsExporting(false);
      abortControllerRef.current = null;
    }
  };

  const handleAbort = () => {
    abortControllerRef.current?.abort();
  };

  // Reset state when dialog opens
  useEffect(() => {
    if (open) {
      setStep('idle');
      setProgress(0);
      setResult(null);
      setExportError(null);
      setExportAnyway(false);
    }
  }, [open]);

  return (
    <Dialog 
      open={open} 
      onOpenChange={onOpenChange} 
      title={t('export.dialogTitle')}
    >
      <div className="space-y-6">
        {step === 'idle' || step === 'error' ? (
          <>
            {/* Type Selection */}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                data-testid="btn-select-pdf"
                onClick={() => setExportType('pdf')}
                className={`p-4 rounded-[var(--radius-lg)] border-2 transition-all flex flex-col items-center gap-2 ${
                  exportType === 'pdf' 
                    ? 'border-[var(--color-primary)] bg-[var(--color-primary-surface-subtle)]' 
                    : 'border-[var(--color-border-muted)] hover:border-[var(--color-border)] bg-[var(--color-surface-muted)]'
                }`}
              >
                <Icon icon={FileText} size={32} className={exportType === 'pdf' ? 'text-[var(--color-primary)]' : 'text-[var(--color-text-muted)]'} />
                <span className="text-[var(--text-sm)] font-bold">{t('export.pdfInterior')}</span>
              </button>
              <button
                type="button"
                data-testid="btn-select-zip"
                onClick={() => setExportType('zip')}
                className={`p-4 rounded-[var(--radius-lg)] border-2 transition-all flex flex-col items-center gap-2 ${
                  exportType === 'zip' 
                    ? 'border-[var(--color-primary)] bg-[var(--color-primary-surface-subtle)]' 
                    : 'border-[var(--color-border-muted)] hover:border-[var(--color-border)] bg-[var(--color-surface-muted)]'
                }`}
              >
                <Icon icon={Archive} size={32} className={exportType === 'zip' ? 'text-[var(--color-primary)]' : 'text-[var(--color-text-muted)]'} />
                <span className="text-[var(--text-sm)] font-bold">{t('export.zipBundle')}</span>
              </button>
            </div>

            {/* Options */}
            <div className="space-y-3 bg-[var(--color-surface-muted)] p-4 rounded-[var(--radius-lg)] border border-[var(--color-border-muted)]">
              <h4 className="text-[var(--text-xs)] font-bold uppercase tracking-wider text-[var(--color-text-muted)] mb-1">
                {t('export.options')}
              </h4>
              <div className="flex items-center justify-between">
                <label className="text-[var(--text-sm)]">{t('export.includeBleed')}</label>
                <Switch checked={withBleed} onChange={setWithBleed} label={t('export.includeBleed')} />
              </div>
              <div className="flex items-center justify-between">
                <label className="text-[var(--text-sm)]">{t('export.monochrome')}</label>
                <Switch checked={monochrome} onChange={setMonochrome} label={t('export.monochrome')} />
              </div>
            </div>

            {/* Preflight Gate */}
            <div className={`p-4 rounded-[var(--radius-lg)] border ${
              hasErrors ? 'bg-[var(--color-danger-surface-subtle)] border-[var(--color-danger-border)]' : 'bg-[var(--color-success-surface-subtle)] border-[var(--color-success-border)]'
            }`}>
              <div className="flex items-center gap-2 mb-2">
                <Icon 
                  icon={hasErrors ? AlertTriangle : CheckCircle2} 
                  className={hasErrors ? 'text-[var(--color-danger)]' : 'text-[var(--color-success)]'} 
                  size={18} 
                />
                <h4 className="text-[var(--text-sm)] font-bold">{t('export.preflightGateTitle')}</h4>
              </div>
              <p className="text-[var(--text-xs)] text-[var(--color-text-muted)] mb-3">
                {hasErrors ? t('export.preflightGateError') : t('export.preflightGateClean')}
              </p>
              
              {hasErrors && (
                <div className="flex items-center gap-2">
                  <input 
                    type="checkbox" 
                    id="export-anyway" 
                    data-testid="checkbox-export-anyway"
                    checked={exportAnyway} 
                    onChange={(e) => setExportAnyway(e.target.checked)}
                    className="w-4 h-4 rounded-[var(--radius-sm)] border-[var(--color-border)]"
                  />
                  <label htmlFor="export-anyway" className="text-[var(--text-xs)] font-medium text-[var(--color-danger)] cursor-pointer">
                    {t('export.exportAnyway')}
                  </label>
                </div>
              )}
            </div>

            {step === 'error' && exportError && (
              <div className="p-3 bg-[var(--color-danger-surface)] border border-[var(--color-danger-border)] text-[var(--color-danger)] text-[var(--text-xs)] rounded-[var(--radius-md)] flex items-start gap-2">
                <Icon icon={AlertTriangle} size={14} className="mt-0.5 shrink-0" />
                <span>{t('export.errorPrefix')} {exportError}</span>
              </div>
            )}

            <Button 
              data-testid="btn-start-export"
              variant="primary" 
              className="w-full py-6 text-[var(--text-md)] font-bold"
              disabled={!canExport}
              onClick={handleExport}
            >
              <Icon icon={Download} size={20} className="mr-2" />
              {t('export.startExport')}
            </Button>
          </>
        ) : (
          <div className="py-8 flex flex-col items-center text-center space-y-6">
            {step === 'success' ? (
              <>
                <div className="w-16 h-16 rounded-[var(--radius-full)] bg-[var(--color-success-surface)] text-[var(--color-success)] flex items-center justify-center">
                  <Icon icon={CheckCircle2} size={40} />
                </div>
                <div>
                  <h3 className="text-[var(--text-xl)] font-bold mb-1">{t('export.success')}</h3>
                  <p className="text-[var(--text-sm)] text-[var(--color-text-muted)] truncate max-w-xs">
                    {result?.filename}
                  </p>
                </div>
                
                {/* Verification results list */}
                <div className="w-full space-y-2 bg-[var(--color-surface-muted)] p-4 rounded-[var(--radius-lg)] text-left border border-[var(--color-border-muted)]">
                  <VerificationRow 
                    label={t('export.verifyingCount')} 
                    valid={!result?.verification.errors.includes('page_count_mismatch')} 
                    errorLabel={t('export.errorPageCount')}
                  />
                  <VerificationRow 
                    label={t('export.verifyingSize')} 
                    valid={!result?.verification.errors.includes('page_size_mismatch')} 
                    errorLabel={t('export.errorPageSize')}
                  />
                  <VerificationRow 
                    label={t('export.verifyingFonts')} 
                    valid={!result?.verification.errors.includes('font_not_embedded')} 
                    errorLabel={t('export.errorFontEmbedding')}
                  />
                </div>

                <Button variant="secondary" className="w-full" onClick={() => onOpenChange(false)}>
                  Selesai
                </Button>
              </>
            ) : (
              <>
                <div className="relative w-24 h-24">
                  <svg className="w-full h-full -rotate-90">
                    <circle
                      cx="48" cy="48" r="40"
                      fill="none" stroke="var(--color-border-muted)" strokeWidth="6"
                    />
                    <circle
                      cx="48" cy="48" r="40"
                      fill="none" stroke="var(--color-primary)" strokeWidth="6"
                      strokeDasharray={2 * Math.PI * 40}
                      strokeDashoffset={2 * Math.PI * 40 * (1 - (step === 'verifying' ? 1 : progress))}
                      strokeLinecap="round"
                      className="transition-all duration-300"
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center font-bold text-[var(--text-lg)]">
                    {step === 'verifying' ? <Icon icon={Loader2} className="animate-spin text-[var(--color-primary)]" /> : `${Math.round(progress * 100)}%`}
                  </div>
                </div>
                
                <div className="space-y-2">
                  <h3 className="text-[var(--text-lg)] font-bold">
                    {step === 'rendering' 
                      ? t('export.renderingPage')
                          .replace('{current}', String(Math.min(doc.pages.length, Math.ceil(progress * doc.pages.length) || 1)))
                          .replace('{total}', String(doc.pages.length)) 
                      : t('export.verifying')}
                  </h3>
                  <p className="text-[var(--text-sm)] text-[var(--color-text-muted)]">
                    Jangan tutup jendela browser ini.
                  </p>
                </div>

                <Button 
                  data-testid="btn-abort-export"
                  variant="secondary" 
                  className="text-[var(--color-danger)] border-[var(--color-danger-border)] hover:bg-[var(--color-danger-surface-subtle)]" 
                  onClick={handleAbort}
                >
                  <Icon icon={XCircle} size={16} className="mr-2" />
                  {t('export.abort')}
                </Button>
              </>
            )}
          </div>
        )}
      </div>
    </Dialog>
  );
}

function VerificationRow({ label, valid, errorLabel }: { label: string, valid: boolean, errorLabel: string }) {
  return (
    <div className="flex items-center justify-between text-[var(--text-xs)]">
      <span className="flex items-center gap-2">
        <Icon 
          icon={valid ? CheckCircle2 : AlertTriangle} 
          size={14} 
          className={valid ? 'text-[var(--color-success)]' : 'text-[var(--color-danger)]'} 
        />
        <span className={valid ? '' : 'text-[var(--color-danger)] font-medium'}>
          {valid ? label : errorLabel}
        </span>
      </span>
      <Badge variant={valid ? 'success' : 'danger'}>{valid ? 'OK' : 'FAIL'}</Badge>
    </div>
  );
}
