import { useEffect, useState } from 'react';
import { Copy, Check, FileCode2, Terminal } from 'lucide-react';
import type { FastApiFile } from '../types/bookstore';

export function FastApiSourceView() {
  const [files, setFiles] = useState<FastApiFile[]>([]);
  const [selectedName, setSelectedName] = useState<string>('main.py');
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch('/api/fastapi-files')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data.files)) {
          setFiles(data.files);
          if (data.files.length > 0) {
            setSelectedName(data.files[0].name);
          }
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const activeFile = files.find((f) => f.name === selectedName) ?? files[0];

  const handleCopy = async () => {
    if (!activeFile) return;
    await navigator.clipboard.writeText(activeFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Python FastAPI + SQLAlchemy &amp; SQLite Deliverable
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Asynchronous SQLAlchemy 2.0 ORM, SQLite (<span className="font-mono text-slate-800">aiosqlite</span>), declarative models, and Pydantic v2 DTOs in{' '}
            <span className="font-mono text-slate-800">/bookstore_fastapi</span>.
          </p>
        </div>
      </div>

      {/* Local Uvicorn Run Guide */}
      <div className="rounded-lg border border-slate-200 bg-white p-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
          <Terminal className="h-4 w-4 text-teal-700" aria-hidden="true" />
          <span>Run Locally with Uvicorn &amp; SQLite Persistence</span>
        </div>
        <pre className="mt-2.5 overflow-x-auto rounded-md bg-slate-950 px-4 py-3 font-mono text-xs leading-relaxed text-slate-100">
{`cd bookstore_fastapi
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
# Persists to ./bookstore.db | Swagger UI: http://127.0.0.1:8000/docs | Tests: pytest -v`}
        </pre>
      </div>

      {/* File Explorer + Code Viewer */}
      <div className="grid grid-cols-1 overflow-hidden rounded-lg border border-slate-200 bg-white lg:grid-cols-[240px_1fr]">
        <aside className="border-b border-slate-200 bg-slate-50/70 p-2 lg:border-b-0 lg:border-r">
          <div className="px-2.5 py-1.5 text-xs font-semibold text-slate-500">bookstore_fastapi/</div>
          <div className="mt-1 space-y-0.5">
            {loading ? (
              <div className="px-2.5 py-2 text-xs text-slate-500">Loading files...</div>
            ) : (
              files.map((file) => {
                const active = file.name === activeFile?.name;
                return (
                  <button
                    key={file.name}
                    type="button"
                    onClick={() => setSelectedName(file.name)}
                    className={`flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left font-mono text-xs transition-colors cursor-pointer ${
                      active
                        ? 'bg-teal-700 font-medium text-white'
                        : 'text-slate-700 hover:bg-slate-200/70'
                    }`}
                  >
                    <FileCode2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{file.name}</span>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        <div className="min-w-0">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2.5">
            <span className="font-mono text-xs font-semibold text-slate-800">
              bookstore_fastapi/{activeFile?.name ?? ''}
            </span>
            <button
              type="button"
              onClick={handleCopy}
              disabled={!activeFile}
              className="inline-flex items-center gap-1.5 rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? 'Copied' : 'Copy File'}</span>
            </button>
          </div>
          <pre className="max-h-[580px] overflow-auto bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">
            {activeFile?.content ?? ''}
          </pre>
        </div>
      </div>
    </div>
  );
}
