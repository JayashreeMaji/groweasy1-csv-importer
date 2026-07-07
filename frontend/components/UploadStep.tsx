'use client';

import { useCallback, useRef, useState } from 'react';

interface UploadStepProps {
  onFileSelected: (file: File) => void;
  isLoading: boolean;
  error?: string | null;
}

export default function UploadStep({ onFileSelected, isLoading, error }: UploadStepProps) {
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const validateAndEmit = useCallback(
    (file: File | undefined) => {
      if (!file) return;
      if (!file.name.toLowerCase().endsWith('.csv')) return;
      onFileSelected(file);
    },
    [onFileSelected]
  );

  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          validateAndEmit(e.dataTransfer.files?.[0]);
        }}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click();
        }}
        className={[
          'flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-6 py-14 text-center transition-colors',
          isDragging ? 'border-accent bg-accent-soft/50' : 'border-border bg-canvas/40 hover:border-accent/50',
        ].join(' ')}
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-accent-soft text-accent">
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none">
            <path
              d="M12 16V4m0 0L7 9m5-5l5 5M5 20h14"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <div>
          <p className="font-display text-base font-medium text-ink">
            {isLoading ? 'Reading your file…' : 'Drop your CSV here'}
          </p>
          <p className="mt-1 text-sm text-muted">or click to browse — any column layout works</p>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={(e) => validateAndEmit(e.target.files?.[0])}
        />
      </div>

      {error && (
        <p className="mt-3 rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger" role="alert">
          {error}
        </p>
      )}

      <div className="mt-6 flex flex-wrap gap-2 text-xs text-muted">
        {['Facebook Lead Export', 'Google Ads Export', 'Real Estate CRM', 'Sales Report', 'Manual Sheet'].map(
          (tag) => (
            <span key={tag} className="rounded-full border border-border px-2.5 py-1">
              {tag}
            </span>
          )
        )}
      </div>
    </div>
  );
}
