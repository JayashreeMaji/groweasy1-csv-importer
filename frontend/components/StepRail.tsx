'use client';

export type StepKey = 'upload' | 'preview' | 'import' | 'results';

const STEPS: { key: StepKey; label: string; hint: string }[] = [
  { key: 'upload', label: 'Upload', hint: 'Drop a CSV' },
  { key: 'preview', label: 'Preview', hint: 'Check the rows' },
  { key: 'import', label: 'Confirm', hint: 'Run AI mapping' },
  { key: 'results', label: 'Imported', hint: 'Review the leads' },
];

export default function StepRail({
  current,
  subtext,
}: {
  current: StepKey;
  subtext?: string;
}) {
  const currentIndex = STEPS.findIndex((s) => s.key === current);

  return (
    <ol className="grid grid-cols-4 gap-2">
      {STEPS.map((step, index) => {
        const state = index < currentIndex ? 'done' : index === currentIndex ? 'active' : 'pending';
        return (
          <li key={step.key} className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <div
                className={[
                  'flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-display text-[13px] font-medium transition-colors',
                  state === 'done' && 'bg-accent text-white',
                  state === 'active' && 'bg-accent text-white ring-4 ring-accent-soft',
                  state === 'pending' && 'bg-border text-muted',
                ].join(' ')}
              >
                {state === 'done' ? (
                  <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
                    <path
                      d="M3 8.5L6.2 11.5L13 4.5"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                ) : (
                  index + 1
                )}
              </div>
              {index < STEPS.length - 1 && (
                <div
                  className={[
                    'hidden h-px flex-1 sm:block',
                    index < currentIndex ? 'bg-accent' : 'bg-border',
                  ].join(' ')}
                />
              )}
            </div>
            <div>
              <p
                className={[
                  'font-display text-[13px] font-medium leading-tight',
                  state === 'pending' ? 'text-muted' : 'text-ink',
                ].join(' ')}
              >
                {step.label}
              </p>
              <p className="text-xs leading-tight text-muted">
                {state === 'active' && subtext ? subtext : step.hint}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
