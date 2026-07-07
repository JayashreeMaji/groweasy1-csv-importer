import type { ImportStreamEvent, PreviewResponse, RawRow } from './types';

export const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8080';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function readErrorMessage(res: Response): Promise<string> {
  try {
    const data = await res.json();
    return data.error || `Request failed with status ${res.status}`;
  } catch {
    return `Request failed with status ${res.status}`;
  }
}

/** Step 1/2: upload the raw CSV and get it parsed (no AI yet). */
export async function previewCsv(file: File): Promise<PreviewResponse> {
  const form = new FormData();
  form.append('file', file);

  const res = await fetch(`${API_BASE}/api/csv/preview`, {
    method: 'POST',
    body: form,
  });

  if (!res.ok) throw new ApiError(await readErrorMessage(res), res.status);
  return res.json();
}

/**
 * Step 3/4: confirm import. Streams newline-delimited JSON progress events
 * as the backend works through AI batches, then resolves with the final
 * result once a "done" event arrives.
 */
export async function importCsvStream(
  rows: RawRow[],
  onProgress?: (event: Extract<ImportStreamEvent, { type: 'progress' }>) => void
) {
  const res = await fetch(`${API_BASE}/api/csv/import/stream`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ rows }),
  });

  if (!res.ok || !res.body) throw new ApiError(await readErrorMessage(res), res.status);

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  // eslint-disable-next-line no-constant-condition
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let newlineIndex = buffer.indexOf('\n');
    while (newlineIndex !== -1) {
      const line = buffer.slice(0, newlineIndex).trim();
      buffer = buffer.slice(newlineIndex + 1);
      if (line) {
        const event: ImportStreamEvent = JSON.parse(line);
        if (event.type === 'progress') {
          onProgress?.(event);
        } else if (event.type === 'done') {
          return event.result;
        } else if (event.type === 'error') {
          throw new ApiError(event.error, 500);
        }
      }
      newlineIndex = buffer.indexOf('\n');
    }
  }

  throw new ApiError('Import stream ended without a result.', 500);
}
