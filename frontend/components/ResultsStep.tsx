'use client';

import { useState } from 'react';
import DataTable from './DataTable';
import { CrmStatusBadge } from './StatusBadge';
import type { ImportResult } from '@/lib/types';

export default function ResultsStep({
  result,
  onStartOver,
}: {
  result: ImportResult;
  onStartOver: () => void;
}) {
  const [tab, setTab] = useState<'imported' | 'skipped'>('imported');
  const failedBatches = result.batches.filter((b) => b.status === 'failed').length;

  const skippedRows = result.skipped.map((s) => ({ ...s.row, reason: s.reason }));

  return (
    <div>
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Total rows" value={result.totalRows} />
        <Stat label="Imported" value={result.totalImported} tone="success" />
        <Stat label="Skipped" value={result.totalSkipped} tone={result.totalSkipped > 0 ? 'danger' : undefined} />
        <Stat
          label="Batches"
          value={result.batches.length}
          note={failedBatches > 0 ? `${failedBatches} needed a fallback` : 'all succeeded'}
        />
      </div>

      <div className="mb-4 flex items-center justify-between">
        <div className="inline-flex rounded-lg border border-border p-1">
          <button
            onClick={() => setTab('imported')}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
              tab === 'imported' ? 'bg-accent text-white' : 'text-muted hover:text-ink'
            }`}
          >
            Imported ({result.totalImported})
          </button>
          <button
            onClick={() => setTab('skipped')}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
              tab === 'skipped' ? 'bg-accent text-white' : 'text-muted hover:text-ink'
            }`}
          >
            Skipped ({result.totalSkipped})
          </button>
        </div>
        <button
          onClick={onStartOver}
          className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-ink hover:bg-canvas"
        >
          Import another file
        </button>
      </div>

      {tab === 'imported' ? (
        <DataTable
          columns={result.fields}
          rows={result.imported}
          maxHeight="28rem"
          emptyLabel="No records were imported."
          renderCell={(col, value) => (col === 'crm_status' ? <CrmStatusBadge status={value} /> : undefined)}
        />
      ) : (
        <DataTable
          columns={[...(skippedRows[0] ? Object.keys(skippedRows[0]) : ['reason'])]}
          rows={skippedRows}
          maxHeight="28rem"
          emptyLabel="Nothing was skipped — every row had an email or mobile number."
        />
      )}
    </div>
  );
}

function Stat({
  label,
  value,
  tone,
  note,
}: {
  label: string;
  value: number;
  tone?: 'success' | 'danger';
  note?: string;
}) {
  const toneClass = tone === 'success' ? 'text-success' : tone === 'danger' ? 'text-danger' : 'text-ink';
  return (
    <div className="rounded-xl border border-border bg-surface px-4 py-3">
      <p className="text-xs font-medium uppercase tracking-wide text-muted">{label}</p>
      <p className={`font-display text-2xl font-medium ${toneClass}`}>{value}</p>
      {note && <p className="text-[11px] text-muted">{note}</p>}
    </div>
  );
}
