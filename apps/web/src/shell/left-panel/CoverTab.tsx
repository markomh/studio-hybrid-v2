import React from 'react';
import { useDocumentStore } from '../../store/documentStore';
import { spineWidthMm, coverGeometry, kdpData } from '@studio-hybrid/core';
import { Button } from '../../ui/Button';
import { AlertCircle, CheckCircle2, RefreshCw, BookOpen } from 'lucide-react';
import { Icon } from '../../ui/Icon';

import { Document } from '@studio-hybrid/core';

export interface CoverTabProps {
  document?: Document;
}

export function CoverTab({ document: docProp }: CoverTabProps = {}) {
  const storeDoc = useDocumentStore((state) => state.document);
  const doc = docProp ?? storeDoc;
  const createCover = useDocumentStore((state) => state.createCover);
  const adjustCover = useDocumentStore((state) => state.adjustCover);

  const pageCount = doc.pages.length;
  const paper = doc.meta.paper === 'cream' ? 'cream' : 'white';
  const currentSpineMm = spineWidthMm(pageCount, paper);
  const hasCover = Boolean(doc.cover);
  const storedSpineMm = doc.cover?.spineMm;
  const isStale = hasCover && storedSpineMm !== undefined && Math.abs(storedSpineMm - currentSpineMm) > 0.01;
  const isBelowMinSpineText = pageCount < kdpData.spineTextMinPages;
  const geom = coverGeometry(doc.meta, pageCount);

  return (
    <div className="space-y-6 text-[var(--color-text)] select-none">
      {!hasCover ? (
        <div className="space-y-4">
          <div className="p-4 rounded-[var(--radius-lg)] bg-[var(--color-surface-muted)] border border-[var(--color-border-muted)] space-y-2">
            <div className="flex items-center gap-2 font-semibold text-[var(--text-sm)]">
              <Icon icon={BookOpen} size={16} className="text-[var(--color-primary)]" />
              <span>Sampul Penuh (Wrap-around)</span>
            </div>
            <p className="text-[var(--text-xs)] text-[var(--color-text-muted)] leading-relaxed">
              Buat sampul utuh mencakup panel belakang, punggung, dan depan sesuai spesifikasi Amazon KDP.
            </p>
            <div className="text-[var(--text-xs)] pt-2 border-t border-[var(--color-border-muted)] text-[var(--color-text-muted)] space-y-1">
              <div>Jumlah Halaman: <span className="font-medium text-[var(--color-text)]">{pageCount}</span></div>
              <div>Estimasi Tebal Punggung: <span className="font-medium text-[var(--color-text)]">{currentSpineMm.toFixed(2)} mm</span></div>
              {isBelowMinSpineText && (
                <div className="flex items-start gap-1.5 text-[var(--color-warning)] mt-2">
                  <Icon icon={AlertCircle} size={14} className="shrink-0 mt-0.5" />
                  <span>Amazon KDP mewajibkan minimal {kdpData.spineTextMinPages} halaman untuk teks punggung.</span>
                </div>
              )}
            </div>
          </div>

          <Button
            data-testid="btn-create-cover"
            variant="primary"
            className="w-full justify-center"
            onClick={createCover}
          >
            Buat Sampul
          </Button>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Status Section */}
          <div className={`p-4 rounded-[var(--radius-lg)] border space-y-3 ${
            isStale 
              ? 'bg-[var(--color-warning-surface)] border-[var(--color-warning-border)]' 
              : 'bg-[var(--color-surface-muted)] border-[var(--color-border-muted)]'
          }`}>
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[var(--text-sm)]">Status Punggung</span>
              {isStale ? (
                <span className="inline-flex items-center gap-1 text-[var(--text-xs)] text-[var(--color-warning)] font-medium">
                  <Icon icon={AlertCircle} size={14} />
                  Perlu Penyesuaian
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[var(--text-xs)] text-[var(--color-success)] font-medium">
                  <Icon icon={CheckCircle2} size={14} />
                  Sesuai
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2 text-[var(--text-xs)] text-[var(--color-text-muted)]">
              <div>
                <span>Tersimpan:</span>
                <p className="font-semibold text-[var(--color-text)]">{storedSpineMm?.toFixed(2)} mm</p>
              </div>
              <div>
                <span>Aktual ({pageCount} hal):</span>
                <p className="font-semibold text-[var(--color-text)]">{currentSpineMm.toFixed(2)} mm</p>
              </div>
            </div>

            {isStale && (
              <div className="pt-2 border-t border-[var(--color-warning-border)]">
                <Button
                  data-testid="btn-adjust-cover"
                  variant="primary"
                  size="sm"
                  className="w-full justify-center gap-1.5"
                  onClick={adjustCover}
                >
                  <Icon icon={RefreshCw} size={14} />
                  Sesuaikan Sampul
                </Button>
              </div>
            )}
          </div>

          {/* Panel Geometries */}
          <div className="p-4 rounded-[var(--radius-lg)] bg-[var(--color-surface-muted)] border border-[var(--color-border-muted)] space-y-2">
            <h4 className="font-semibold text-[var(--text-xs)] uppercase tracking-wider text-[var(--color-text-muted)]">
              Dimensi Panel
            </h4>
            <div className="text-[var(--text-xs)] space-y-1.5">
              <div className="flex justify-between">
                <span className="text-[var(--color-text-muted)]">Panel Belakang:</span>
                <span className="font-mono">0 - {geom.trimWidthMm.toFixed(1)} mm</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--color-text-muted)]">Punggung (Spine):</span>
                <span className="font-mono">{geom.spineX.toFixed(1)} - {geom.frontX.toFixed(1)} mm</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--color-text-muted)]">Panel Depan:</span>
                <span className="font-mono">{geom.frontX.toFixed(1)} - {geom.wrapTrimWidthMm.toFixed(1)} mm</span>
              </div>
              <div className="flex justify-between pt-1 border-t border-[var(--color-border-muted)] font-medium">
                <span>Lebar Total Wrap:</span>
                <span className="font-mono">{geom.wrapTrimWidthMm.toFixed(1)} mm</span>
              </div>
            </div>
          </div>

          {/* Barcode Zone Guide */}
          <div className="p-3 rounded-[var(--radius-lg)] bg-[var(--color-surface-muted)] border border-[var(--color-border-muted)] space-y-1 text-[var(--text-xs)]">
            <span className="font-semibold text-[var(--color-text)]">Zona Barcode KDP</span>
            <p className="text-[var(--color-text-muted)] leading-relaxed">
              Area barcode terletak di kanan bawah panel belakang. Pastikan tidak menaruh teks atau elemen penting di zona ini.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default CoverTab;
