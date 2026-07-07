# GrowEasy CSV Importer

An AI-powered CSV importer that takes a lead export in **any column layout** (Facebook Lead
Export, Google Ads Export, real-estate CRM export, sales report, manually typed spreadsheet —
anything) and maps it into GrowEasy's CRM lead schema.

Built for the GrowEasy Software Developer assignment.

- **Frontend:** Next.js 14 (App Router, TypeScript, Tailwind)
- **Backend:** Node.js + Express
- **AI:** Groq (OpenAI-compatible chat completions, `llama-3.3-70b-versatile` by default)

## How the 4-step flow works

1. **Upload** — user drops or picks a `.csv` file.
2. **Preview** — the file is sent to the backend, which parses it (original headers, no
   assumptions about column names) and returns the rows. **No AI runs at this step.** The
   frontend renders it in a sticky-header, scrollable table.
3. **Confirm** — user clicks "Confirm import." Only now does the frontend call the AI endpoint.
4. **Imported** — the backend batches the rows, sends each batch to the LLM with the CRM
   mapping rules, validates/normalizes what comes back, and the frontend shows a live progress
   bar (streamed batch-by-batch) followed by an **Imported** / **Skipped** results table with
   totals.

```
frontend (Next.js)                    backend (Express)                  Groq LLM
  |  POST /api/csv/preview  (file)  ->  parse CSV, keep raw headers
  |  <---------------------------------  { headers, rows }
  |  [renders preview table, no AI]
  |
  |  POST /api/csv/import/stream  ->    batch rows (default 20/batch)
  |       (rows JSON)                   for each batch:
  |                                       -> call Groq with mapping prompt --------->
  |                                       <- JSON { results: [...] } per row  <-------
  |                                     normalize + validate against schema
  |  <--- NDJSON: {type:"progress"}...  (one event per finished batch)
  |  <--- NDJSON: {type:"done", result}
  |  [renders imported/skipped tables]
```

## Project layout

```
groweasy-csv-importer/
├── backend/            Express API (CSV parsing + AI extraction)
│   ├── src/
│   │   ├── config/      env loading
│   │   ├── controllers/ request handlers
│   │   ├── middleware/  multer upload, central error handler
│   │   ├── routes/      /api/csv/* routes
│   │   ├── services/    csv parsing, Groq client, AI extraction + batching/retries
│   │   ├── utils/       constants, validators/normalizer, logger, chunk helper
│   │   └── __tests__/   node:test unit tests for parsing + validation
│   ├── Dockerfile
│   └── .env.example
├── frontend/           Next.js app
│   ├── app/             page.tsx (step orchestration), layout.tsx, globals.css
│   ├── components/      UploadStep, PreviewStep, ImportProgress, ResultsStep, DataTable, StepRail
│   ├── lib/              api.ts (fetch + NDJSON stream reader), types.ts
│   ├── Dockerfile
│   └── .env.local.example
├── samples/             3 differently-shaped sample CSVs for demoing the AI mapping
└── docker-compose.yml
```

## Running locally

### 1. Backend

```bash
cd backend
cp .env.example .env
# edit .env and set GROQ_API_KEY (get one free at https://console.groq.com/keys)
npm install
npm run dev        # http://localhost:8080
```

Run the unit tests:

```bash
npm test
```

### 2. Frontend

```bash
cd frontend
cp .env.local.example .env.local
# defaults to http://localhost:8080, change if your backend runs elsewhere
npm install
npm run dev         # http://localhost:3000
```

Open `http://localhost:3000`, upload one of the CSVs in `/samples`, preview it, confirm the
import, and watch the AI mapping run.

### 3. Docker (both services)

```bash
GROQ_API_KEY=your_key_here docker compose up --build
```

## AI prompt engineering — the core of the assignment

The hard part isn't parsing CSV, it's reliably mapping *arbitrary* headers into the fixed CRM
schema. The approach, in `backend/src/services/aiExtraction.service.js`:

- **Batching, not one-call-per-row.** Rows are grouped (`AI_BATCH_SIZE`, default 20) and sent
  as a single JSON payload per call, keeping cost/latency reasonable while still giving the
  model enough context per row to disambiguate columns.
- **One strict system prompt** spells out: the exact target schema and field meanings, the
  allowed enum values for `crm_status` and `data_source` (with an explicit "leave blank if
  unsure" instruction so the model never invents a status), the multi-email/multi-phone rule
  (first value wins, rest goes to `crm_note`), the newline-escaping rule, and the skip rule
  (no email **and** no mobile → skip).
- **Structured, position-addressed output.** The model must return
  `{"results": [{"index": n, "fields": {...}} | {"index": n, "skip": true, "reason": "..."}]}`
  with one entry per input row, referencing the original row index — so results can never
  silently drift out of order relative to the input, even across retries.
- **Two layers of safety net beyond the model:**
  1. `response_format: { type: "json_object" }` plus a fenced-JSON-salvage parser
     (`extractJsonObject`) in case the model still wraps the reply in prose or code fences.
  2. `normalizeRecord()` in `utils/validators.js` re-validates every field the model returns:
     invalid enum values are blanked (not rejected), a `created_at` that
     `new Date(created_at)` can't parse is cleared, multiline text is escaped, and the
     email-or-mobile rule is re-checked in code — so a model mistake degrades gracefully
     instead of corrupting the import.
- **Retries with backoff, both for transport and format failures.** Each batch gets up to
  `AI_MAX_RETRIES` attempts (exponential backoff) for network/rate-limit errors, and a
  corrective follow-up message ("your last reply wasn't valid JSON / didn't match the row
  count") is appended on retry. If a batch still fails after all retries, its rows are marked
  skipped with a clear reason rather than crashing the whole import — one bad batch never
  loses the rest of the file.
- **Streaming progress**, not a single long spinner: the import endpoint
  (`/api/csv/import/stream`) emits one NDJSON progress event per finished batch, which the
  frontend turns into a live "batch 3/8 · 60/150 rows" progress bar.

## API reference

| Method | Path                     | Body                          | Notes |
|--------|--------------------------|--------------------------------|-------|
| GET    | `/health`                | —                              | Liveness check |
| POST   | `/api/csv/preview`       | `multipart/form-data`, field `file` | Parses CSV only, no AI. Returns `{ fileName, headers, rows, rowCount }` |
| POST   | `/api/csv/import`        | `{ "rows": [...] }`            | Runs AI extraction, returns the full result in one response |
| POST   | `/api/csv/import/stream` | `{ "rows": [...] }`            | Same as above, but streams NDJSON progress events, ending with `{"type":"done","result":...}` |

## What's covered from the bonus list

- Drag & drop upload + file picker
- Progress indicator during AI processing (streamed batch-by-batch)
- Retry mechanism for failed AI batches (exponential backoff + corrective re-prompt)
- Dark mode toggle
- Unit tests (`backend/src/__tests__`, run with `npm test`)
- Docker setup for both services + `docker-compose.yml`
- This README

## Notes / things worth knowing before reviewing

- The AI provider is **Groq** (`groq-sdk`, OpenAI-compatible chat completions). Swapping to
  OpenAI or Gemini only touches `backend/src/services/groqClient.js` and the `model`/
  `response_format` lines in `aiExtraction.service.js` — the prompt and validation layer are
  provider-agnostic.
- The importer is stateless by design (no database): each import is a single request/response
  cycle. Nothing is persisted server-side.
- Row cap: a single import is capped at 5,000 rows (`MAX_ROWS_PER_REQUEST` in
  `csv.controller.js`) to keep batch processing predictable; raise it if needed.
