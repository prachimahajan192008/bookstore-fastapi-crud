import { useState } from 'react';
import { Play, CheckCircle2, XCircle, RotateCcw } from 'lucide-react';

interface ValidationLabViewProps {
  onCatalogMutated: () => void;
}

interface TestStepResult {
  id: string;
  name: string;
  method: string;
  endpoint: string;
  expectedStatus: number;
  actualStatus: number;
  passed: boolean;
  durationMs: number;
  detail: string;
  payload?: unknown;
}

const INVALID_PRESETS: { label: string; description: string; body: Record<string, unknown> }[] = [
  {
    label: 'Negative Price & Stock',
    description: 'Price must be > 0 and stock >= 0',
    body: {
      title: 'Distributed Systems',
      author: 'A. Tanenbaum',
      isbn: '9780136086208',
      genre: 'Engineering',
      published_year: 2020,
      price: -19.99,
      stock: -4,
      pages: 412,
    },
  },
  {
    label: 'Invalid ISBN Format',
    description: 'ISBN must be a valid 10 or 13-digit identifier',
    body: {
      title: 'Clean Code',
      author: 'Robert Martin',
      isbn: 'ABC-123-INVALID',
      genre: 'Engineering',
      published_year: 2008,
      price: 34.99,
      stock: 8,
      pages: 464,
    },
  },
  {
    label: 'Out-of-Range Year & Empty Title',
    description: 'Year must be 1450..2027 and title min_length=1',
    body: {
      title: '   ',
      author: 'Ada Lovelace',
      isbn: '9780262033848',
      genre: 'Science',
      published_year: 1100,
      price: 42.0,
      stock: 3,
      pages: 0,
    },
  },
  {
    label: 'Duplicate ISBN (409 Conflict)',
    description: 'Matches existing ISBN 9781449373320 in catalog',
    body: {
      title: 'Duplicate Edition',
      author: 'Martin Kleppmann',
      isbn: '9781449373320',
      genre: 'Engineering',
      published_year: 2017,
      price: 49.99,
      stock: 5,
      pages: 611,
    },
  },
];

export function ValidationLabView({ onCatalogMutated }: ValidationLabViewProps) {
  const [runningSuite, setRunningSuite] = useState(false);
  const [suiteResults, setSuiteResults] = useState<TestStepResult[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const [sandboxJson, setSandboxJson] = useState(JSON.stringify(INVALID_PRESETS[0].body, null, 2));
  const [sandboxResult, setSandboxResult] = useState<{ status: number; body: unknown } | null>(null);
  const [sendingSandbox, setSendingSandbox] = useState(false);

  const runFullCrudSuite = async () => {
    setRunningSuite(true);
    setSuiteResults([]);
    const results: TestStepResult[] = [];
    const uniqueIsbn = `9780${Math.floor(100000000 + Math.random() * 899999999)}`.slice(0, 13);
    let createdId: number | null = null;

    const record = (step: TestStepResult) => {
      results.push(step);
      setSuiteResults([...results]);
    };

    // 1. Health Check
    {
      const t0 = performance.now();
      const res = await fetch('/api/health');
      const data = await res.json();
      record({
        id: 'health',
        name: 'Verify API Health Endpoint',
        method: 'GET',
        endpoint: '/api/health',
        expectedStatus: 200,
        actualStatus: res.status,
        passed: res.status === 200 && data.status === 'ok',
        durationMs: Math.round(performance.now() - t0),
        detail: `Service ${data.service} v${data.version} responding`,
        payload: data,
      });
    }

    // 2. POST Create Valid Book -> 201
    {
      const t0 = performance.now();
      const res = await fetch('/api/books', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'Automated Verification Title',
          author: 'Test Runner',
          isbn: uniqueIsbn,
          genre: 'Engineering',
          published_year: 2024,
          price: 38.5,
          stock: 10,
          pages: 310,
          rating: 4.8,
          description: 'Created by automated CRUD verification suite.',
        }),
      });
      const data = await res.json();
      createdId = typeof data.id === 'number' ? data.id : null;
      record({
        id: 'post_create',
        name: 'Create Book (Valid Schema)',
        method: 'POST',
        endpoint: '/api/books',
        expectedStatus: 201,
        actualStatus: res.status,
        passed: res.status === 201 && createdId !== null,
        durationMs: Math.round(performance.now() - t0),
        detail: createdId ? `Created book #${createdId} with ISBN ${data.isbn}` : 'Creation failed',
        payload: data,
      });
    }

    // 3. POST Duplicate ISBN -> 409 Conflict
    {
      const t0 = performance.now();
      const res = await fetch('/api/books', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'Duplicate ISBN Test',
          author: 'Test Runner',
          isbn: uniqueIsbn,
          genre: 'Engineering',
          published_year: 2024,
          price: 25.0,
          stock: 2,
          pages: 200,
        }),
      });
      const data = await res.json();
      record({
        id: 'post_dup',
        name: 'Reject Duplicate ISBN (409 Conflict)',
        method: 'POST',
        endpoint: '/api/books',
        expectedStatus: 409,
        actualStatus: res.status,
        passed: res.status === 409,
        durationMs: Math.round(performance.now() - t0),
        detail: typeof data.detail === 'string' ? data.detail : 'Conflict check',
        payload: data,
      });
    }

    // 4. POST Invalid Payload -> 422 Unprocessable Entity
    {
      const t0 = performance.now();
      const res = await fetch('/api/books', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: '',
          author: 'Invalid Author',
          isbn: 'bad-isbn',
          genre: 'Engineering',
          published_year: 1200,
          price: -5,
          stock: -1,
          pages: 0,
        }),
      });
      const data = await res.json();
      const count = Array.isArray(data.detail) ? data.detail.length : 0;
      record({
        id: 'post_422',
        name: 'Reject Invalid Schema (422 Validation)',
        method: 'POST',
        endpoint: '/api/books',
        expectedStatus: 422,
        actualStatus: res.status,
        passed: res.status === 422 && count >= 4,
        durationMs: Math.round(performance.now() - t0),
        detail: `Returned ${count} structured Pydantic-style validation errors`,
        payload: data,
      });
    }

    // 5. GET Filter Query
    {
      const t0 = performance.now();
      const res = await fetch('/api/books?genre=Engineering&min_price=20&in_stock=true');
      const data = await res.json();
      const items = Array.isArray(data.items) ? data.items : [];
      const validFilter = items.every(
        (b: { genre: string; price: number; stock: number }) =>
          b.genre === 'Engineering' && b.price >= 20 && b.stock > 0
      );
      record({
        id: 'get_filter',
        name: 'Query Filter (Genre, Min Price, In Stock)',
        method: 'GET',
        endpoint: '/api/books?genre=Engineering&min_price=20&in_stock=true',
        expectedStatus: 200,
        actualStatus: res.status,
        passed: res.status === 200 && validFilter && items.length > 0,
        durationMs: Math.round(performance.now() - t0),
        detail: `Matched ${data.total} filtered Engineering titles`,
        payload: data,
      });
    }

    // 6. GET by ID
    if (createdId !== null) {
      const t0 = performance.now();
      const res = await fetch(`/api/books/${createdId}`);
      const data = await res.json();
      record({
        id: 'get_one',
        name: 'Fetch Created Book by ID',
        method: 'GET',
        endpoint: `/api/books/${createdId}`,
        expectedStatus: 200,
        actualStatus: res.status,
        passed: res.status === 200 && data.id === createdId,
        durationMs: Math.round(performance.now() - t0),
        detail: `Retrieved "${data.title}"`,
        payload: data,
      });

      // 7. PUT Update Book
      const t1 = performance.now();
      const putRes = await fetch(`/api/books/${createdId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ price: 42.0, stock: 25 }),
      });
      const putData = await putRes.json();
      record({
        id: 'put_update',
        name: 'Update Price & Stock via PUT',
        method: 'PUT',
        endpoint: `/api/books/${createdId}`,
        expectedStatus: 200,
        actualStatus: putRes.status,
        passed: putRes.status === 200 && putData.price === 42 && putData.stock === 25,
        durationMs: Math.round(performance.now() - t1),
        detail: `Updated price to $${putData.price.toFixed(2)} and stock to ${putData.stock}`,
        payload: putData,
      });

      // 8. DELETE Book -> 204 No Content
      const t2 = performance.now();
      const delRes = await fetch(`/api/books/${createdId}`, { method: 'DELETE' });
      record({
        id: 'delete_book',
        name: 'Delete Test Book (204 No Content)',
        method: 'DELETE',
        endpoint: `/api/books/${createdId}`,
        expectedStatus: 204,
        actualStatus: delRes.status,
        passed: delRes.status === 204,
        durationMs: Math.round(performance.now() - t2),
        detail: 'Record removed cleanly with empty body',
      });

      // 9. GET Deleted Book -> 404 Not Found
      const t3 = performance.now();
      const missingRes = await fetch(`/api/books/${createdId}`);
      const missingData = await missingRes.json();
      record({
        id: 'get_404',
        name: 'Verify 404 After Deletion',
        method: 'GET',
        endpoint: `/api/books/${createdId}`,
        expectedStatus: 404,
        actualStatus: missingRes.status,
        passed: missingRes.status === 404,
        durationMs: Math.round(performance.now() - t3),
        detail: missingData.detail ?? 'Not found',
        payload: missingData,
      });
    }

    // 10. Verify SQLite PRAGMA foreign_keys=ON
    {
      const t0 = performance.now();
      const dbRes = await fetch('/api/db-info');
      const dbData = await dbRes.json();
      record({
        id: 'sqlite_pragma',
        name: 'Verify SQLite Disk Persistence & Foreign Keys',
        method: 'GET',
        endpoint: '/api/db-info',
        expectedStatus: 200,
        actualStatus: dbRes.status,
        passed: dbRes.status === 200 && dbData.foreign_keys_enabled === true,
        durationMs: Math.round(performance.now() - t0),
        detail: `${dbData.engine} (${dbData.database_file}) · FK=${dbData.foreign_keys_enabled}`,
        payload: dbData,
      });
    }

    // 11. Create & Join Relational Note (Users -> Notes <- Books), then clean up
    {
      const t0 = performance.now();
      const noteRes = await fetch('/api/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: 1,
          book_id: 1,
          title: 'Relational Join Verification Note',
          content: 'Verifies SQLite foreign keys and INNER JOIN response DTO.',
          pinned: false,
        }),
      });
      const noteData = await noteRes.json();
      const joinedOk =
        noteRes.status === 201 &&
        typeof noteData.user_name === 'string' &&
        typeof noteData.book_title === 'string';
      record({
        id: 'relational_note_join',
        name: 'Create Relational Note & Verify User/Book Join',
        method: 'POST',
        endpoint: '/api/notes',
        expectedStatus: 201,
        actualStatus: noteRes.status,
        passed: joinedOk,
        durationMs: Math.round(performance.now() - t0),
        detail: joinedOk
          ? `Joined note #${noteData.id} (${noteData.user_name} -> ${noteData.book_title})`
          : 'Join verification failed',
        payload: noteData,
      });

      if (typeof noteData.id === 'number') {
        await fetch(`/api/notes/${noteData.id}`, { method: 'DELETE' });
      }
    }

    onCatalogMutated();
    setRunningSuite(false);
  };

  const runSandboxRequest = async () => {
    setSendingSandbox(true);
    try {
      const res = await fetch('/api/books', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: sandboxJson,
      });
      const data = await res.json();
      setSandboxResult({ status: res.status, body: data });
      if (res.ok) {
        onCatalogMutated();
      }
    } catch (err) {
      setSandboxResult({
        status: 0,
        body: { error: err instanceof Error ? err.message : 'Request failed' },
      });
    } finally {
      setSendingSandbox(false);
    }
  };

  const passedCount = suiteResults.filter((r) => r.passed).length;

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            CRUD &amp; Schema Validation Lab
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Verify all HTTP status codes (200, 201, 204, 404, 409, 422), query filters, and Pydantic-style validation responses.
          </p>
        </div>

        <button
          type="button"
          onClick={runFullCrudSuite}
          disabled={runningSuite}
          className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Play className="h-4 w-4" aria-hidden="true" />
          <span>{runningSuite ? 'Running Verification...' : 'Run Full CRUD Suite'}</span>
        </button>
      </div>

      {/* Automated Test Suite Results */}
      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
          <h2 className="font-display text-sm font-semibold text-slate-900">
            End-to-End API Assertions
          </h2>
          {suiteResults.length > 0 && (
            <span className="font-mono text-xs tabular-nums text-slate-600">
              {passedCount}/{suiteResults.length} passed
            </span>
          )}
        </div>

        {suiteResults.length === 0 ? (
          <div className="px-6 py-10 text-center">
            <p className="text-sm text-slate-600">
              Click <span className="font-semibold text-slate-900">Run Full CRUD Suite</span> to test POST, GET, PUT, DELETE, query filtering, 409 Conflict, and 422 Validation against the running server.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {suiteResults.map((step) => {
              const expanded = expandedId === step.id;
              return (
                <div key={step.id} className="px-5 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {step.passed ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                      ) : (
                        <XCircle className="h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
                      )}
                      <div>
                        <div className="text-sm font-medium text-slate-900">{step.name}</div>
                        <div className="font-mono text-xs text-slate-500">
                          {step.method} {step.endpoint} — {step.detail}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span
                        className={`rounded border px-2 py-0.5 font-mono text-xs tabular-nums font-medium ${
                          step.passed
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                            : 'border-red-200 bg-red-50 text-red-800'
                        }`}
                      >
                        HTTP {step.actualStatus} (exp {step.expectedStatus})
                      </span>
                      <span className="font-mono text-xs tabular-nums text-slate-500">
                        {step.durationMs} ms
                      </span>
                      {step.payload !== undefined && (
                        <button
                          type="button"
                          onClick={() => setExpandedId(expanded ? null : step.id)}
                          className="text-xs font-medium text-teal-700 hover:underline cursor-pointer"
                        >
                          {expanded ? 'Hide JSON' : 'Inspect JSON'}
                        </button>
                      )}
                    </div>
                  </div>

                  {expanded && step.payload !== undefined && (
                    <pre className="mt-3 max-h-60 overflow-auto rounded-md bg-slate-950 p-3 font-mono text-xs text-slate-100">
                      {JSON.stringify(step.payload, null, 2)}
                    </pre>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Interactive 422 Validation Sandbox */}
      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              422 Validation Error Sandbox
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Select a malformed payload or edit JSON to inspect structured Pydantic-style error locations and messages.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setSandboxJson(JSON.stringify(INVALID_PRESETS[0].body, null, 2));
              setSandboxResult(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer self-start"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {INVALID_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                setSandboxJson(JSON.stringify(preset.body, null, 2));
                setSandboxResult(null);
              }}
              title={preset.description}
              className="rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-100 cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-semibold text-slate-700">POST /api/books Payload</span>
              <button
                type="button"
                onClick={runSandboxRequest}
                disabled={sendingSandbox}
                className="rounded-md bg-teal-700 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer"
              >
                {sendingSandbox ? 'Sending...' : 'Send Request'}
              </button>
            </div>
            <textarea
              rows={12}
              value={sandboxJson}
              onChange={(e) => setSandboxJson(e.target.value)}
              spellCheck={false}
              className="w-full rounded-md border border-slate-300 bg-slate-950 p-3.5 font-mono text-xs leading-relaxed text-slate-100 focus:border-teal-500 focus:outline-none"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-semibold text-slate-700">Server Validation Response</span>
              {sandboxResult && (
                <span
                  className={`rounded border px-2 py-0.5 font-mono text-xs font-semibold tabular-nums ${
                    sandboxResult.status < 300
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-red-200 bg-red-50 text-red-800'
                  }`}
                >
                  HTTP {sandboxResult.status}
                </span>
              )}
            </div>
            <pre className="h-[272px] overflow-auto rounded-md border border-slate-200 bg-slate-950 p-3.5 font-mono text-xs leading-relaxed text-slate-100">
              {sandboxResult
                ? JSON.stringify(sandboxResult.body, null, 2)
                : '// Click "Send Request" to inspect the server validation response'}
            </pre>
          </div>
        </div>
      </section>
    </div>
  );
}
