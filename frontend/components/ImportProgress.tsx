'use client';

export default function ImportProgress({
  processedRows,
  totalRows,
  batchIndex,
  totalBatches,
}: {
  processedRows: number;
  totalRows: number;
  batchIndex: number;
  totalBatches: number;
}) {
  const pct = totalRows > 0 ? Math.min(100, Math.round((processedRows / totalRows) * 100)) : 0;

  return (
    <div className="flex flex-col items-center gap-4 rounded-xl border border-border bg-canvas/40 px-6 py-14 text-center">
      <div className="h-10 w-10 animate-spin rounded-full border-2 border-accent-soft border-t-accent" />
      <div>
        <p className="font-display text-base font-medium text-ink">Mapping your leads with AI</p>
        <p className="mt-1 text-sm text-muted">
          Batch {Math.min(batchIndex + 1, totalBatches)} of {totalBatches} · {processedRows}/{totalRows} rows
        </p>
      </div>
      <div className="h-2 w-full max-w-xs overflow-hidden rounded-full bg-border">
        <div
          className="h-full rounded-full bg-accent transition-all duration-500 ease-out"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
