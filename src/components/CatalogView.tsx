import { useState } from 'react';
import {
  Search,
  RotateCcw,
  Pencil,
  Trash2,
  Eye,
  X,
  ArrowUpDown,
  BookOpen,
} from 'lucide-react';
import { BOOK_GENRES, type Book, type BookGenre, type CatalogStats } from '../types/bookstore';

interface CatalogViewProps {
  books: Book[];
  total: number;
  stats: CatalogStats | null;
  loading: boolean;
  error: string | null;
  search: string;
  onSearchChange: (val: string) => void;
  genre: BookGenre | 'All';
  onGenreChange: (val: BookGenre | 'All') => void;
  stockFilter: 'all' | 'in_stock' | 'out_of_stock';
  onStockFilterChange: (val: 'all' | 'in_stock' | 'out_of_stock') => void;
  sortBy: 'id' | 'title' | 'price' | 'published_year' | 'stock';
  onSortByChange: (val: 'id' | 'title' | 'price' | 'published_year' | 'stock') => void;
  order: 'asc' | 'desc';
  onOrderToggle: () => void;
  onEdit: (book: Book) => void;
  onDelete: (id: number) => Promise<void>;
  onResetSeed: () => Promise<void>;
  onOpenCreate: () => void;
  onOpenDocs: () => void;
}

export function CatalogView({
  books,
  total,
  stats,
  loading,
  error,
  search,
  onSearchChange,
  genre,
  onGenreChange,
  stockFilter,
  onStockFilterChange,
  sortBy,
  onSortByChange,
  order,
  onOrderToggle,
  onEdit,
  onDelete,
  onResetSeed,
  onOpenCreate,
  onOpenDocs,
}: CatalogViewProps) {
  const [inspectBook, setInspectBook] = useState<Book | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [resetting, setResetting] = useState(false);

  const handleConfirmDelete = async (id: number) => {
    setDeletingId(id);
    try {
      await onDelete(id);
      if (inspectBook?.id === id) {
        setInspectBook(null);
      }
    } finally {
      setDeletingId(null);
      setConfirmDeleteId(null);
    }
  };

  const handleReset = async () => {
    setResetting(true);
    try {
      await onResetSeed();
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Title & Quick Context */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Book Catalog &amp; Inventory API
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Live RESTful resource store backed by schema validation, query filtering, and OpenAPI 3.1.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenDocs}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <BookOpen className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
            <span>Open Swagger UI (/docs)</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            disabled={resetting}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{resetting ? 'Restoring...' : 'Reset Seed Data'}</span>
          </button>
        </div>
      </div>

      {/* 4-Column Summary Metrics Strip */}
      <div className="grid grid-cols-2 divide-y divide-slate-200 border border-slate-200 bg-white sm:grid-cols-4 sm:divide-x sm:divide-y-0 rounded-lg">
        <div className="p-4">
          <div className="text-xs font-medium text-slate-500">Total Titles</div>
          <div className="mt-1 font-display text-2xl font-semibold tabular-nums text-slate-900">
            {stats ? stats.total_titles : '—'}
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs font-medium text-slate-500">Inventory Units</div>
          <div className="mt-1 font-display text-2xl font-semibold tabular-nums text-slate-900">
            {stats ? stats.total_units.toLocaleString() : '—'}
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs font-medium text-slate-500">Catalog Valuation</div>
          <div className="mt-1 font-display text-2xl font-semibold tabular-nums text-slate-900">
            {stats ? `$${stats.catalog_value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '—'}
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs font-medium text-slate-500">Low / Out of Stock</div>
          <div className="mt-1 font-display text-2xl font-semibold tabular-nums text-slate-900">
            {stats ? `${stats.low_stock} low / ${stats.out_of_stock} out` : '—'}
          </div>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Filter by title, author, or ISBN..."
              className="w-full rounded-md border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 rounded-md bg-slate-100 p-1">
              {(
                [
                  { id: 'all', label: 'All Stock' },
                  { id: 'in_stock', label: 'In Stock' },
                  { id: 'out_of_stock', label: 'Out of Stock' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onStockFilterChange(opt.id)}
                  className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    stockFilter === opt.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <label htmlFor="sort-by-select" className="text-xs text-slate-500">
                Sort
              </label>
              <select
                id="sort-by-select"
                value={sortBy}
                onChange={(e) =>
                  onSortByChange(e.target.value as 'id' | 'title' | 'price' | 'published_year' | 'stock')
                }
                className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-teal-600 focus:outline-none"
              >
                <option value="id">ID</option>
                <option value="title">Title</option>
                <option value="price">Price</option>
                <option value="published_year">Year</option>
                <option value="stock">Stock</option>
              </select>
              <button
                type="button"
                onClick={onOrderToggle}
                title={`Order: ${order.toUpperCase()}`}
                className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{order.toUpperCase()}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Genre Filter Bar */}
        <div className="flex items-center gap-1.5 overflow-x-auto pt-1">
          {(['All', ...BOOK_GENRES] as const).map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => onGenreChange(g)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                genre === g
                  ? 'bg-teal-700 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
              }`}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      {/* Live API Error State */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {/* High-Density Data Table */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2.5 text-xs text-slate-500">
          <span className="font-mono">
            GET /api/books — Showing <span className="font-semibold tabular-nums text-slate-800">{books.length}</span> of{' '}
            <span className="font-semibold tabular-nums text-slate-800">{total}</span> matching records
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-2.5 pl-4 pr-3 font-mono">ID</th>
                <th className="px-3 py-2.5">Title &amp; Author</th>
                <th className="px-3 py-2.5">ISBN-13</th>
                <th className="px-3 py-2.5">Genre</th>
                <th className="px-3 py-2.5 text-right">Year</th>
                <th className="px-3 py-2.5 text-right">Price</th>
                <th className="px-3 py-2.5 text-right">Stock</th>
                <th className="py-2.5 pl-3 pr-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {loading && books.length === 0 ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="h-12">
                    <td colSpan={8} className="px-4 py-3">
                      <div className="h-4 w-full rounded bg-slate-100" />
                    </td>
                  </tr>
                ))
              ) : books.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center">
                    <p className="text-sm font-medium text-slate-800">No books match the current query parameters.</p>
                    <p className="mt-1 text-xs text-slate-500">
                      Clear active filters or add a new book via POST /api/books.
                    </p>
                    <button
                      type="button"
                      onClick={onOpenCreate}
                      className="mt-4 rounded-lg bg-teal-700 px-4 py-2 text-xs font-medium text-white hover:bg-teal-800 cursor-pointer"
                    >
                      Add First Matching Book
                    </button>
                  </td>
                </tr>
              ) : (
                books.map((book) => {
                  const isOut = book.stock === 0;
                  const isLow = book.stock > 0 && book.stock <= 5;
                  return (
                    <tr key={book.id} className="transition-colors hover:bg-slate-50/80">
                      <td className="py-2.5 pl-4 pr-3 font-mono text-xs tabular-nums text-slate-500">
                        #{book.id}
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="font-medium text-slate-900">{book.title}</div>
                        <div className="text-xs text-slate-500">
                          {book.author} · <span className="tabular-nums">{book.pages} pp</span> ·{' '}
                          <span className="tabular-nums">{book.rating.toFixed(1)}/5</span>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 font-mono text-xs tabular-nums text-slate-600">
                        {book.isbn}
                      </td>
                      <td className="px-3 py-2.5 text-xs text-slate-700">{book.genre}</td>
                      <td className="px-3 py-2.5 text-right font-mono text-xs tabular-nums text-slate-600">
                        {book.published_year}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-xs font-medium tabular-nums text-slate-900">
                        ${book.price.toFixed(2)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-xs tabular-nums">
                        {isOut ? (
                          <span className="font-medium text-red-700">0 · Out</span>
                        ) : isLow ? (
                          <span className="font-medium text-amber-700">{book.stock} · Low</span>
                        ) : (
                          <span className="text-emerald-700">{book.stock} · In</span>
                        )}
                      </td>
                      <td className="py-2.5 pl-3 pr-4 text-right">
                        {confirmDeleteId === book.id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={deletingId === book.id}
                              onClick={() => handleConfirmDelete(book.id)}
                              className="rounded bg-red-600 px-2 py-1 text-xs font-medium text-white hover:bg-red-700 cursor-pointer"
                            >
                              {deletingId === book.id ? '...' : 'Confirm'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded border border-slate-300 px-2 py-1 text-xs text-slate-600 hover:bg-slate-50 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setInspectBook(book)}
                              title={`Inspect GET /api/books/${book.id}`}
                              aria-label={`Inspect ${book.title}`}
                              className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onEdit(book)}
                              title={`Edit PUT /api/books/${book.id}`}
                              aria-label={`Edit ${book.title}`}
                              className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-teal-800 cursor-pointer"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(book.id)}
                              title={`Delete DELETE /api/books/${book.id}`}
                              aria-label={`Delete ${book.title}`}
                              className="rounded p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* JSON Record Inspector Drawer */}
      {inspectBook && (
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-3">
            <div>
              <div className="font-mono text-xs text-teal-800">
                GET /api/books/{inspectBook.id} · 200 OK
              </div>
              <h3 className="mt-0.5 font-display text-base font-semibold text-slate-900">
                {inspectBook.title}
              </h3>
              <p className="text-xs text-slate-500">
                {inspectBook.author} · {inspectBook.genre} · {inspectBook.published_year}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setInspectBook(null)}
              aria-label="Close inspector"
              className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          {inspectBook.description && (
            <p className="mt-3 text-sm text-slate-700">{inspectBook.description}</p>
          )}
          <pre className="mt-3 overflow-x-auto rounded-md border border-slate-200 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">
            {JSON.stringify(inspectBook, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}
