'use client';

import { useCallback, useState } from 'react';
import StepRail, { StepKey } from '@/components/StepRail';
import UploadStep from '@/components/UploadStep';
import PreviewStep from '@/components/PreviewStep';
import ImportProgress from '@/components/ImportProgress';
import ResultsStep from '@/components/ResultsStep';
import { previewCsv, importCsvStream, ApiError } from '@/lib/api';
import type { ImportProgress as ImportProgressEvent, ImportResult, PreviewResponse } from '@/lib/types';

export default function HomePage() {
  const [step, setStep] = useState<StepKey>('upload');
  const [isDark, setIsDark] = useState(false);

  const [preview, setPreview] = useState<PreviewResponse | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [isConfirming, setIsConfirming] = useState(false);
  const [progress, setProgress] = useState<ImportProgressEvent | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  const [result, setResult] = useState<ImportResult | null>(null);

  const handleFileSelected = useCallback(async (file: File) => {
    setIsUploading(true);
    setUploadError(null);
    try {
      const data = await previewCsv(file);
      setPreview(data);
      setStep('preview');
    } catch (err) {
      setUploadError(err instanceof ApiError ? err.message : 'Could not read that file. Please try again.');
    } finally {
      setIsUploading(false);
    }
  }, []);

  const handleConfirm = useCallback(async () => {
    if (!preview) return;
    setIsConfirming(true);
    setImportError(null);
    setStep('import');
    setProgress({ type: 'progress', batchIndex: 0, totalBatches: 1, processedRows: 0, totalRows: preview.rowCount });
    try {
      const finalResult = await importCsvStream(preview.rows, (event) => setProgress(event));
      setResult(finalResult);
      setStep('results');
    } catch (err) {
      setImportError(
        err instanceof ApiError ? err.message : 'The import failed unexpectedly. Please try again.'
      );
      setStep('preview');
    } finally {
      setIsConfirming(false);
    }
  }, [preview]);

  const handleStartOver = useCallback(() => {
    setStep('upload');
    setPreview(null);
    setResult(null);
    setProgress(null);
    setUploadError(null);
    setImportError(null);
  }, []);

  const subtext =
    step === 'import' && progress?.type === 'progress'
      ? `${progress.processedRows}/${progress.totalRows} rows`
      : undefined;

  return (
    <div className={isDark ? 'dark' : ''}>
      <main className="min-h-screen bg-canvas font-body text-ink">
        <div className="mx-auto max-w-4xl px-4 py-10 sm:py-14">
          <header className="mb-8 flex items-center justify-between">
            <div>
              <p className="font-display text-lg font-medium text-ink">GrowEasy · CSV Importer</p>
              <p className="text-sm text-muted">Any lead export, mapped into CRM format by AI.</p>
            </div>
            <button
              aria-label="Toggle dark mode"
              onClick={() => setIsDark((d) => !d)}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-border text-muted hover:text-ink"
            >
              {isDark ? (
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
                  <circle cx="12" cy="12" r="4.5" stroke="currentColor" strokeWidth="1.6" />
                  <path
                    d="M12 2.5v2M12 19.5v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M2.5 12h2M19.5 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
                  <path
                    d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
            </button>
          </header>

          <div className="mb-8 rounded-xl border border-border bg-surface px-5 py-4 shadow-card">
            <StepRail current={step} subtext={subtext} />
          </div>

          <section className="rounded-xl border border-border bg-surface p-5 shadow-card sm:p-6">
            {step === 'upload' && (
              <UploadStep onFileSelected={handleFileSelected} isLoading={isUploading} error={uploadError} />
            )}

            {step === 'preview' && preview && (
              <>
                {importError && (
                  <p className="mb-4 rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger" role="alert">
                    {importError}
                  </p>
                )}
                <PreviewStep
                  preview={preview}
                  onConfirm={handleConfirm}
                  onCancel={handleStartOver}
                  isSubmitting={isConfirming}
                />
              </>
            )}

            {step === 'import' && progress?.type === 'progress' && (
              <ImportProgress
                processedRows={progress.processedRows}
                totalRows={progress.totalRows}
                batchIndex={progress.batchIndex}
                totalBatches={progress.totalBatches}
              />
            )}

            {step === 'results' && result && <ResultsStep result={result} onStartOver={handleStartOver} />}
          </section>
        </div>
      </main>
    </div>
  );
}
