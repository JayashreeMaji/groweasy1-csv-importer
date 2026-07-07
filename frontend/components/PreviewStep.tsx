'use client';

import DataTable from './DataTable';
import type { PreviewResponse } from '@/lib/types';

interface PreviewStepProps {
  preview: PreviewResponse;
  onConfirm: () => void;
  onCancel: () => void;
  isSubmitting: boolean;
}

export default function PreviewStep({ preview, onConfirm, onCancel, isSubmitting }: PreviewStepProps) {
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-display text-sm font-medium text-ink">{preview.fileName}</p>
          <p className="text-xs text-muted">
            {preview.rowCount} row{preview.rowCount === 1 ? '' : 's'} detected · {preview.headers.length} column
            {preview.headers.length === 1 ? '' : 's'} · no AI has run yet
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={onCancel}
            disabled={isSubmitting}
            className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-canvas disabled:opacity-50"
          >
            Choose a different file
          </button>
          <button
            onClick={onConfirm}
            disabled={isSubmitting}
            className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accent/90 disabled:opacity-50"
          >
            {isSubmitting ? 'Starting…' : `Confirm import of ${preview.rowCount} rows`}
          </button>
        </div>
      </div>

      <DataTable columns={preview.headers} rows={preview.rows} maxHeight="26rem" />
    </div>
  );
}
