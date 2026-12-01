import { useEffect, useState } from 'react';
import { ChevronDown, ChevronRight, Copy, Check, Play, ExternalLink } from 'lucide-react';

interface SwaggerDocsViewProps {
  onCatalogMutated: () => void;
}

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

interface EndpointSpec {
  id: string;
  tag: 'Books' | 'Users' | 'Notes' | 'System';
  method: HttpMethod;
  path: string;
  summary: string;
  description: string;
  hasBookIdPath?: boolean;
  pathParamName?: string;
  queryFields?: {
    name: string;
    type: string;
    placeholder: string;
    description: string;
    options?: string[];
  }[];
  defaultBody?: string;
  invalidBody?: string;
}

const ENDPOINTS: EndpointSpec[] = [
  {
    id: 'list_books',
    tag: 'Books',
    method: 'GET',
    path: '/api/books',
    summary: 'List & Filter Books',
    description: 'Retrieve a paginated, filtered, and sorted collection of books.',
    queryFields: [
      { name: 'search', type: 'string', placeholder: 'Kleppmann', description: 'Search title, author, or ISBN' },
      { name: 'author', type: 'string', placeholder: 'Ursula', description: 'Filter by author substring' },
      {
        name: 'genre',
        type: 'BookGenre',
        placeholder: '',
        description: 'Filter by exact genre',
        options: ['', 'Fiction', 'Non-Fiction', 'Science', 'Engineering', 'History', 'Biography', 'Philosophy', 'Mystery'],
      },
      { name: 'min_price', type: 'number', placeholder: '10', description: 'Minimum unit price' },
      { name: 'max_price', type: 'number', placeholder: '50', description: 'Maximum unit price' },
      {
        name: 'in_stock',
        type: 'boolean',
        placeholder: '',
        description: 'Stock availability',
        options: ['', 'true', 'false'],
      },
      {
        name: 'sort_by',
        type: 'enum',
        placeholder: 'id',
        description: 'Sort field',
        options: ['id', 'title', 'price', 'published_year', 'stock', 'rating'],
      },
      { name: 'order', type: 'enum', placeholder: 'asc', description: 'Sort direction', options: ['asc', 'desc'] },
      { name: 'skip', type: 'integer', placeholder: '0', description: 'Pagination offset (>= 0)' },
      { name: 'limit', type: 'integer', placeholder: '20', description: 'Page size (1–100)' },
    ],
  },
  {
    id: 'create_book',
    tag: 'Books',
    method: 'POST',
    path: '/api/books',
    summary: 'Create a Book',
    description: 'Validate request payload against BookCreate schema and insert a new book (201 Created, 409 Conflict, or 422 Validation Error).',
    defaultBody: JSON.stringify(
      {
        title: 'Refactoring: Improving the Design of Existing Code',
        author: 'Martin Fowler',
        isbn: '9780134757599',
        genre: 'Engineering',
        published_year: 2018,
        price: 47.99,
        stock: 15,
        pages: 448,
        rating: 4.8,
        description: 'Practical catalog of code refactorings for maintainable object and module design.',
      },
      null,
      2
    ),
    invalidBody: JSON.stringify(
      {
        title: '',
        author: 'Unknown',
        isbn: 'not-an-isbn',
        genre: 'Engineering',
        published_year: 1200,
        price: -12.5,
        stock: -3,
        pages: 0,
      },
      null,
      2
    ),
  },
  {
    id: 'get_book',
    tag: 'Books',
    method: 'GET',
    path: '/api/books/{book_id}',
    summary: 'Get Book by ID',
    description: 'Fetch a single book record by its integer identifier (200 OK, 404 Not Found, or 422 Validation Error).',
    hasBookIdPath: true,
  },
  {
    id: 'update_book',
    tag: 'Books',
    method: 'PUT',
    path: '/api/books/{book_id}',
    summary: 'Update a Book',
    description: 'Update one or more fields on an existing book using BookUpdate schema validation.',
    hasBookIdPath: true,
    defaultBody: JSON.stringify(
      {
        price: 39.95,
        stock: 20,
      },
      null,
      2
    ),
    invalidBody: JSON.stringify(
      {
        price: -5,
        published_year: 3000,
      },
      null,
      2
    ),
  },
  {
    id: 'delete_book',
    tag: 'Books',
    method: 'DELETE',
    path: '/api/books/{book_id}',
    summary: 'Delete a Book',
    description: 'Delete a book from the catalog by ID (returns 204 No Content on success or 404 Not Found).',
    hasBookIdPath: true,
  },
  {
    id: 'list_users',
    tag: 'Users',
    method: 'GET',
    path: '/api/users',
    summary: 'List Users with Joined Notes',
    description: 'Return all persisted users along with their one-to-many relational notes.',
  },
  {
    id: 'create_user',
    tag: 'Users',
    method: 'POST',
    path: '/api/users',
    summary: 'Create User',
    description: 'Insert a new user record into SQLite (201 Created, 409 Duplicate Email, or 422 Validation Error).',
    defaultBody: JSON.stringify(
      {
        name: 'Priya Nair',
        email: 'priya.nair@example.edu',
        role: 'reader',
      },
      null,
      2
    ),
    invalidBody: JSON.stringify(
      {
        name: '',
        email: 'not-an-email',
        role: 'superhero',
      },
      null,
      2
    ),
  },
  {
    id: 'get_user',
    tag: 'Users',
    method: 'GET',
    path: '/api/users/{user_id}',
    summary: 'Get User with Relational Notes',
    description: 'Fetch a single user and their joined reading notes.',
    hasBookIdPath: true,
    pathParamName: 'user_id',
  },
  {
    id: 'list_notes',
    tag: 'Notes',
    method: 'GET',
    path: '/api/notes',
    summary: 'List Notes (INNER JOIN Users & Books)',
    description: 'Retrieve reading notes joined with user name/email and book title/ISBN.',
    queryFields: [
      { name: 'user_id', type: 'integer', placeholder: '1', description: 'Filter by user foreign key' },
      { name: 'book_id', type: 'integer', placeholder: '1', description: 'Filter by book foreign key' },
      { name: 'pinned', type: 'boolean', placeholder: '', description: 'Filter pinned notes', options: ['', 'true', 'false'] },
      { name: 'search', type: 'string', placeholder: 'Transactions', description: 'Search note title, content, user, or book' },
    ],
  },
  {
    id: 'create_note',
    tag: 'Notes',
    method: 'POST',
    path: '/api/notes',
    summary: 'Create Relational Reading Note',
    description: 'Create a note referencing valid user_id and book_id foreign keys in SQLite.',
    defaultBody: JSON.stringify(
      {
        user_id: 1,
        book_id: 1,
        title: 'Replication & Partitioning Notes',
        content: 'Review leader-follower replication lag guarantees in Chapter 5.',
        pinned: true,
      },
      null,
      2
    ),
    invalidBody: JSON.stringify(
      {
        user_id: 0,
        book_id: -1,
        title: '',
        content: '',
      },
      null,
      2
    ),
  },
  {
    id: 'update_note',
    tag: 'Notes',
    method: 'PUT',
    path: '/api/notes/{note_id}',
    summary: 'Update Note',
    description: 'Update note title, content, or pinned flag.',
    hasBookIdPath: true,
    pathParamName: 'note_id',
    defaultBody: JSON.stringify({ pinned: true }, null, 2),
  },
  {
    id: 'delete_note',
    tag: 'Notes',
    method: 'DELETE',
    path: '/api/notes/{note_id}',
    summary: 'Delete Note',
    description: 'Delete a note by ID (204 No Content or 404 Not Found).',
    hasBookIdPath: true,
    pathParamName: 'note_id',
  },
  {
    id: 'db_info',
    tag: 'System',
    method: 'GET',
    path: '/api/db-info',
    summary: 'SQLite Database Persistence Status',
    description: 'Inspect SQLite version, WAL mode, PRAGMA foreign_keys status, and persisted row counts.',
  },
  {
    id: 'health_check',
    tag: 'System',
    method: 'GET',
    path: '/api/health',
    summary: 'Health Check',
    description: 'Verify API readiness and active SQLite record counts.',
  },
  {
    id: 'get_stats',
    tag: 'System',
    method: 'GET',
    path: '/api/stats',
    summary: 'Catalog Inventory Statistics',
    description: 'Return aggregate stock units, catalog valuation, and genre counts.',
  },
];

const METHOD_STYLES: Record<HttpMethod, string> = {
  GET: 'bg-sky-100 text-sky-900 border-sky-200',
  POST: 'bg-emerald-100 text-emerald-900 border-emerald-200',
  PUT: 'bg-amber-100 text-amber-900 border-amber-200',
  DELETE: 'bg-red-100 text-red-900 border-red-200',
};

const ROW_TINT: Record<HttpMethod, string> = {
  GET: 'border-sky-200/80 bg-sky-50/30',
  POST: 'border-emerald-200/80 bg-emerald-50/30',
  PUT: 'border-amber-200/80 bg-amber-50/30',
  DELETE: 'border-red-200/80 bg-red-50/30',
};

interface ExecutionResult {
  status: number;
  statusText: string;
  durationMs: number;
  url: string;
  curl: string;
  headers: Record<string, string>;
  bodyText: string;
}

function EndpointAccordion({
  endpoint,
  defaultOpen,
  onCatalogMutated,
}: {
  endpoint: EndpointSpec;
  defaultOpen: boolean;
  onCatalogMutated: () => void;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const [bookId, setBookId] = useState('1');
  const [queryValues, setQueryValues] = useState<Record<string, string>>({});
  const [bodyText, setBodyText] = useState(endpoint.defaultBody ?? '');
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<ExecutionResult | null>(null);
  const [copiedCurl, setCopiedCurl] = useState(false);

  const buildRequestUrl = () => {
    let urlPath = endpoint.path;
    if (endpoint.hasBookIdPath) {
      const paramName = endpoint.pathParamName ?? 'book_id';
      urlPath = urlPath.replace(`{${paramName}}`, encodeURIComponent(bookId.trim() || '1'));
    }
    if (endpoint.queryFields) {
      const params = new URLSearchParams();
      for (const field of endpoint.queryFields) {
        const val = queryValues[field.name];
        if (val !== undefined && val !== '') {
          params.set(field.name, val);
        }
      }
      const qs = params.toString();
      if (qs) urlPath += `?${qs}`;
    }
    return urlPath;
  };

  const execute = async () => {
    setRunning(true);
    const url = buildRequestUrl();
    const fullUrl = `${window.location.origin}${url}`;
    const hasBody = endpoint.method === 'POST' || endpoint.method === 'PUT';

    const curlParts = [`curl -X ${endpoint.method} "${fullUrl}"`];
    if (hasBody) {
      curlParts.push(`-H "Content-Type: application/json"`);
      curlParts.push(`-d '${bodyText.replace(/\s+/g, ' ').trim()}'`);
    }
    const curl = curlParts.join(' \\\n  ');

    const start = performance.now();
    try {
      const res = await fetch(url, {
        method: endpoint.method,
        headers: hasBody ? { 'Content-Type': 'application/json' } : undefined,
        body: hasBody ? bodyText : undefined,
      });
      const durationMs = Math.round(performance.now() - start);
      const rawText = await res.text();
      let formattedBody = rawText;
      if (rawText) {
        try {
          formattedBody = JSON.stringify(JSON.parse(rawText), null, 2);
        } catch {
          formattedBody = rawText;
        }
      }

      const headers: Record<string, string> = {};
      res.headers.forEach((value, key) => {
        if (['content-type', 'location', 'content-length'].includes(key.toLowerCase())) {
          headers[key] = value;
        }
      });

      setResult({
        status: res.status,
        statusText: res.statusText || (res.status === 204 ? 'No Content' : ''),
        durationMs,
        url,
        curl,
        headers,
        bodyText: formattedBody || '(empty response body — 204 No Content)',
      });

      if (res.ok && endpoint.method !== 'GET') {
        onCatalogMutated();
      }
    } catch (err) {
      setResult({
        status: 0,
        statusText: 'Network Error',
        durationMs: Math.round(performance.now() - start),
        url,
        curl,
        headers: {},
        bodyText: err instanceof Error ? err.message : 'Request failed',
      });
    } finally {
      setRunning(false);
    }
  };

  const handleCopyCurl = async () => {
    if (!result) return;
    await navigator.clipboard.writeText(result.curl);
    setCopiedCurl(true);
    setTimeout(() => setCopiedCurl(false), 1800);
  };

  const statusTone =
    result && result.status >= 200 && result.status < 300
      ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
      : 'text-red-700 bg-red-50 border-red-200';

  return (
    <div className={`overflow-hidden rounded-lg border ${ROW_TINT[endpoint.method]}`}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left transition-colors hover:bg-white/60 cursor-pointer"
      >
        <div className="flex min-w-0 items-center gap-3">
          <span
            className={`w-16 shrink-0 rounded border py-1 text-center font-mono text-xs font-semibold ${METHOD_STYLES[endpoint.method]}`}
          >
            {endpoint.method}
          </span>
          <span className="truncate font-mono text-sm font-medium text-slate-900">{endpoint.path}</span>
          <span className="hidden truncate text-xs text-slate-600 sm:inline">{endpoint.summary}</span>
        </div>
        {open ? (
          <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" />
        ) : (
          <ChevronRight className="h-4 w-4 shrink-0 text-slate-500" />
        )}
      </button>

      {open && (
        <div className="space-y-4 border-t border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-600">{endpoint.description}</p>

          {/* Path Parameter */}
          {endpoint.hasBookIdPath && (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-800">Path Parameters</div>
              <div className="flex flex-wrap items-center gap-3 rounded-md border border-slate-200 bg-slate-50/60 p-3">
                <div className="min-w-[140px]">
                  <span className="font-mono text-xs font-semibold text-slate-900">
                    {endpoint.pathParamName ?? 'book_id'}
                  </span>
                  <span className="ml-1.5 text-xs text-red-600">*required</span>
                  <div className="font-mono text-[11px] text-slate-500">integer &ge; 1</div>
                </div>
                <input
                  type="text"
                  value={bookId}
                  onChange={(e) => setBookId(e.target.value)}
                  className="w-36 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                  placeholder="1"
                />
              </div>
            </div>
          )}

          {/* Query Parameters */}
          {endpoint.queryFields && (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-800">Query Parameters</div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {endpoint.queryFields.map((field) => (
                  <div key={field.name} className="rounded-md border border-slate-200 bg-slate-50/50 p-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor={`${endpoint.id}-${field.name}`} className="font-mono text-xs font-semibold text-slate-800">
                        {field.name}
                      </label>
                      <span className="font-mono text-[11px] text-slate-500">{field.type}</span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-500">{field.description}</p>
                    {field.options ? (
                      <select
                        id={`${endpoint.id}-${field.name}`}
                        value={queryValues[field.name] ?? ''}
                        onChange={(e) =>
                          setQueryValues((prev) => ({ ...prev, [field.name]: e.target.value }))
                        }
                        className="mt-1.5 w-full rounded border border-slate-300 bg-white px-2 py-1 font-mono text-xs text-slate-800 focus:border-teal-600 focus:outline-none"
                      >
                        {field.options.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt === '' ? '(any)' : opt}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        id={`${endpoint.id}-${field.name}`}
                        type="text"
                        value={queryValues[field.name] ?? ''}
                        placeholder={field.placeholder}
                        onChange={(e) =>
                          setQueryValues((prev) => ({ ...prev, [field.name]: e.target.value }))
                        }
                        className="mt-1.5 w-full rounded border border-slate-300 bg-white px-2 py-1 font-mono text-xs text-slate-800 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Request Body */}
          {(endpoint.method === 'POST' || endpoint.method === 'PUT') && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-800">
                  Request Body <span className="font-mono font-normal text-slate-500">application/json</span>
                </span>
                <div className="flex items-center gap-2">
                  {endpoint.defaultBody && (
                    <button
                      type="button"
                      onClick={() => setBodyText(endpoint.defaultBody!)}
                      className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      Load Valid Example
                    </button>
                  )}
                  {endpoint.invalidBody && (
                    <button
                      type="button"
                      onClick={() => setBodyText(endpoint.invalidBody!)}
                      className="rounded border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-900 hover:bg-amber-100 cursor-pointer"
                    >
                      Load Invalid (422 Test)
                    </button>
                  )}
                </div>
              </div>
              <textarea
                rows={8}
                value={bodyText}
                onChange={(e) => setBodyText(e.target.value)}
                spellCheck={false}
                className="w-full rounded-md border border-slate-300 bg-slate-950 p-3 font-mono text-xs leading-relaxed text-slate-100 focus:border-teal-500 focus:outline-none"
              />
            </div>
          )}

          {/* Execute Button */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={execute}
              disabled={running}
              className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-5 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{running ? 'Executing...' : 'Execute'}</span>
            </button>
            <span className="font-mono text-xs text-slate-500 truncate">{buildRequestUrl()}</span>
          </div>

          {/* Live Server Response */}
          {result && (
            <div className="space-y-3 border-t border-slate-200 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className={`rounded border px-2.5 py-1 font-mono text-xs font-semibold tabular-nums ${statusTone}`}>
                    {result.status} {result.statusText}
                  </span>
                  <span className="font-mono text-xs tabular-nums text-slate-500">
                    {result.durationMs} ms
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleCopyCurl}
                  className="inline-flex items-center gap-1.5 rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  {copiedCurl ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copiedCurl ? 'Copied curl' : 'Copy curl'}</span>
                </button>
              </div>

              <div>
                <div className="mb-1 text-[11px] font-medium text-slate-500">cURL</div>
                <pre className="overflow-x-auto rounded-md bg-slate-100 p-2.5 font-mono text-[11px] text-slate-800">
                  {result.curl}
                </pre>
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between text-[11px] font-medium text-slate-500">
                  <span>Server Response Body</span>
                  {Object.keys(result.headers).length > 0 && (
                    <span className="font-mono">
                      {Object.entries(result.headers)
                        .map(([k, v]) => `${k}: ${v}`)
                        .join(' · ')}
                    </span>
                  )}
                </div>
                <pre className="max-h-80 overflow-auto rounded-md bg-slate-950 p-3.5 font-mono text-xs leading-relaxed text-slate-100">
                  {result.bodyText}
                </pre>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function SwaggerDocsView({ onCatalogMutated }: SwaggerDocsViewProps) {
  const [openApiJson, setOpenApiJson] = useState<Record<string, unknown> | null>(null);
  const [showSchemas, setShowSchemas] = useState(false);

  useEffect(() => {
    fetch('/openapi.json')
      .then((res) => res.json())
      .then((data) => setOpenApiJson(data))
      .catch(() => {});
  }, []);

  const schemas = (openApiJson?.components as { schemas?: Record<string, unknown> } | undefined)?.schemas;

  return (
    <div className="space-y-6">
      {/* Swagger Header */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
              BookStore REST API — Swagger UI
            </h1>
            <span className="rounded border border-slate-300 bg-white px-2 py-0.5 font-mono text-xs font-medium text-slate-700">
              OAS 3.1.0
            </span>
          </div>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-600">
            Interactive OpenAPI documentation at <span className="font-mono text-slate-800">/docs</span>.
            Execute live CRUD requests directly against the Express REST server with schema validation.
          </p>
        </div>

        <a
          href="/openapi.json"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 font-mono text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
        >
          <span>/openapi.json</span>
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>

      {/* Books Tag Group */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-base font-semibold text-slate-900">Books</h2>
          <span className="text-xs text-slate-500">Book catalog CRUD operations and query filtering</span>
        </div>
        <div className="space-y-2.5">
          {ENDPOINTS.filter((e) => e.tag === 'Books').map((ep, idx) => (
            <EndpointAccordion
              key={ep.id}
              endpoint={ep}
              defaultOpen={idx === 0}
              onCatalogMutated={onCatalogMutated}
            />
          ))}
        </div>
      </section>

      {/* Users Tag Group */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-base font-semibold text-slate-900">Users</h2>
          <span className="text-xs text-slate-500">User accounts with one-to-many joined Notes</span>
        </div>
        <div className="space-y-2.5">
          {ENDPOINTS.filter((e) => e.tag === 'Users').map((ep) => (
            <EndpointAccordion
              key={ep.id}
              endpoint={ep}
              defaultOpen={false}
              onCatalogMutated={onCatalogMutated}
            />
          ))}
        </div>
      </section>

      {/* Notes Tag Group */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-base font-semibold text-slate-900">Notes</h2>
          <span className="text-xs text-slate-500">Relational notes joining Users and Books via foreign keys</span>
        </div>
        <div className="space-y-2.5">
          {ENDPOINTS.filter((e) => e.tag === 'Notes').map((ep) => (
            <EndpointAccordion
              key={ep.id}
              endpoint={ep}
              defaultOpen={false}
              onCatalogMutated={onCatalogMutated}
            />
          ))}
        </div>
      </section>

      {/* System Tag Group */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-base font-semibold text-slate-900">System</h2>
          <span className="text-xs text-slate-500">SQLite persistence status, health, and catalog statistics</span>
        </div>
        <div className="space-y-2.5">
          {ENDPOINTS.filter((e) => e.tag === 'System').map((ep) => (
            <EndpointAccordion
              key={ep.id}
              endpoint={ep}
              defaultOpen={false}
              onCatalogMutated={onCatalogMutated}
            />
          ))}
        </div>
      </section>

      {/* OpenAPI Component Schemas */}
      <section className="rounded-lg border border-slate-200 bg-white">
        <button
          type="button"
          onClick={() => setShowSchemas((prev) => !prev)}
          className="flex w-full items-center justify-between px-4 py-3 text-left hover:bg-slate-50 cursor-pointer"
        >
          <div>
            <span className="font-display text-sm font-semibold text-slate-900">Schemas</span>
            <span className="ml-2 text-xs text-slate-500">
              Pydantic-equivalent OpenAPI component models (BookCreate, BookUpdate, BookResponse, HTTPValidationError)
            </span>
          </div>
          {showSchemas ? (
            <ChevronDown className="h-4 w-4 text-slate-500" />
          ) : (
            <ChevronRight className="h-4 w-4 text-slate-500" />
          )}
        </button>

        {showSchemas && schemas && (
          <div className="grid grid-cols-1 gap-4 border-t border-slate-200 p-4 lg:grid-cols-2">
            {Object.entries(schemas).map(([name, schemaObj]) => (
              <div key={name} className="overflow-hidden rounded-md border border-slate-200">
                <div className="border-b border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs font-semibold text-slate-800">
                  {name}
                </div>
                <pre className="max-h-64 overflow-auto bg-slate-950 p-3 font-mono text-[11px] leading-relaxed text-slate-100">
                  {JSON.stringify(schemaObj, null, 2)}
                </pre>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
