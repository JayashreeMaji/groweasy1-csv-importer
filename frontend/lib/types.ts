export type RawRow = Record<string, string>;

export interface PreviewResponse {
  fileName: string;
  headers: string[];
  rows: RawRow[];
  rowCount: number;
}

export const CRM_FIELDS = [
  'created_at',
  'name',
  'email',
  'country_code',
  'mobile_without_country_code',
  'company',
  'city',
  'state',
  'country',
  'lead_owner',
  'crm_status',
  'crm_note',
  'data_source',
  'possession_time',
  'description',
] as const;

export type CrmField = (typeof CRM_FIELDS)[number];
export type CrmRecord = Record<CrmField, string>;

export interface SkippedRecord {
  row: RawRow;
  reason: string;
}

export interface BatchReport {
  batchIndex: number;
  status: 'success' | 'failed';
  retries: number;
  rows: number;
}

export interface ImportResult {
  imported: CrmRecord[];
  skipped: SkippedRecord[];
  totalImported: number;
  totalSkipped: number;
  totalRows: number;
  batches: BatchReport[];
  fields: string[];
}

export interface ImportProgress {
  type: 'progress';
  batchIndex: number;
  totalBatches: number;
  processedRows: number;
  totalRows: number;
}

export interface ImportDone {
  type: 'done';
  result: ImportResult;
}

export interface ImportStreamError {
  type: 'error';
  error: string;
}

export type ImportStreamEvent = ImportProgress | ImportDone | ImportStreamError;
