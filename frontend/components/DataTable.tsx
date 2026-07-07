'use client';

interface DataTableProps {
  columns: string[];
  rows: Record<string, string>[];
  maxHeight?: string;
  renderCell?: (column: string, value: string, rowIndex: number) => React.ReactNode;
  emptyLabel?: string;
}

export default function DataTable({
  columns,
  rows,
  maxHeight = '22rem',
  renderCell,
  emptyLabel = 'No rows to show.',
}: DataTableProps) {
  if (rows.length === 0) {
    return (
      <div className="flex items-center justify-center rounded-lg border border-dashed border-border py-10 text-sm text-muted">
        {emptyLabel}
      </div>
    );
  }

  return (
    <div
      className="scrollbar-thin overflow-auto rounded-lg border border-border"
      style={{ maxHeight }}
    >
      <table className="w-full min-w-max border-collapse text-left text-sm">
        <thead className="sticky top-0 z-10 bg-surface">
          <tr>
            {columns.map((col) => (
              <th
                key={col}
                scope="col"
                className="whitespace-nowrap border-b border-border bg-surface px-4 py-2.5 font-display text-xs font-medium uppercase tracking-wide text-muted"
              >
                {col.replace(/_/g, ' ')}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => (
            <tr
              key={rowIndex}
              className="border-b border-border last:border-0 odd:bg-surface even:bg-canvas/40 hover:bg-accent-soft/40"
            >
              {columns.map((col) => (
                <td key={col} className="whitespace-nowrap px-4 py-2 font-mono text-[13px] text-ink">
                    {renderCell?.(col, row[col] ?? '', rowIndex) ?? (row[col] || (
                      <span className="text-muted">—</span>
                    ))}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
