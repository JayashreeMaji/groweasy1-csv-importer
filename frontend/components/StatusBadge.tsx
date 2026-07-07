const STATUS_STYLES: Record<string, string> = {
  GOOD_LEAD_FOLLOW_UP: 'bg-accent-soft text-accent',
  SALE_DONE: 'bg-success/10 text-success',
  DID_NOT_CONNECT: 'bg-amber/10 text-amber',
  BAD_LEAD: 'bg-danger/10 text-danger',
};

export function CrmStatusBadge({ status }: { status: string }) {
  if (!status) return <span className="text-muted">—</span>;
  const style = STATUS_STYLES[status] || 'bg-border/60 text-muted';
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium ${style}`}>
      {status.replace(/_/g, ' ')}
    </span>
  );
}

export function SkipBadge() {
  return (
    <span className="inline-flex items-center rounded-full bg-danger/10 px-2.5 py-0.5 text-[11px] font-medium text-danger">
      Skipped
    </span>
  );
}
