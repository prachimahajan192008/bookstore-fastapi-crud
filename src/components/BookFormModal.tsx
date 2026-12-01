import { useEffect, useState, type FormEvent } from 'react';
import { X, AlertCircle } from 'lucide-react';
import {
  BOOK_GENRES,
  type Book,
  type BookGenre,
  type BookPayload,
  type ValidationErrorItem,
} from '../types/bookstore';

interface BookFormModalProps {
  isOpen: boolean;
  editingBook: Book | null;
  onClose: () => void;
  onSaved: () => void;
}

const DEFAULT_FORM: BookPayload = {
  title: '',
  author: '',
  isbn: '',
  genre: 'Engineering',
  published_year: 2024,
  price: 29.99,
  stock: 10,
  pages: 320,
  rating: 4.5,
  description: '',
};

const SAMPLE_PRESETS: BookPayload[] = [
  {
    title: 'Clean Architecture',
    author: 'Robert C. Martin',
    isbn: '9780134494166',
    genre: 'Engineering',
    published_year: 2017,
    price: 36.5,
    stock: 12,
    pages: 432,
    rating: 4.7,
    description: "A craftsman's guide to software structure and design.",
  },
  {
    title: 'Project Hail Mary',
    author: 'Andy Weir',
    isbn: '9780593135204',
    genre: 'Fiction',
    published_year: 2021,
    price: 18.99,
    stock: 25,
    pages: 496,
    rating: 4.9,
    description: 'An astronaut wakes up alone on a spacecraft with humanity on the line.',
  },
];

export function BookFormModal({ isOpen, editingBook, onClose, onSaved }: BookFormModalProps) {
  const [form, setForm] = useState<BookPayload>(DEFAULT_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [presetIdx, setPresetIdx] = useState(0);

  useEffect(() => {
    if (!isOpen) return;
    setFieldErrors({});
    setBannerError(null);
    if (editingBook) {
      setForm({
        title: editingBook.title,
        author: editingBook.author,
        isbn: editingBook.isbn,
        genre: editingBook.genre,
        published_year: editingBook.published_year,
        price: editingBook.price,
        stock: editingBook.stock,
        pages: editingBook.pages,
        rating: editingBook.rating,
        description: editingBook.description,
      });
    } else {
      setForm(DEFAULT_FORM);
    }
  }, [isOpen, editingBook]);

  if (!isOpen) return null;

  const handleFillSample = () => {
    const sample = SAMPLE_PRESETS[presetIdx % SAMPLE_PRESETS.length];
    setPresetIdx((prev) => prev + 1);
    setForm(sample);
    setFieldErrors({});
    setBannerError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFieldErrors({});
    setBannerError(null);

    try {
      const url = editingBook ? `/api/books/${editingBook.id}` : '/api/books';
      const method = editingBook ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });

      if (res.ok) {
        onSaved();
        onClose();
        return;
      }

      const data = await res.json();
      if (res.status === 422 && Array.isArray(data.detail)) {
        const nextErrors: Record<string, string> = {};
        for (const item of data.detail as ValidationErrorItem[]) {
          const key = String(item.loc[item.loc.length - 1] ?? 'form');
          nextErrors[key] = item.msg;
        }
        setFieldErrors(nextErrors);
        setBannerError('422 Unprocessable Entity — Request failed schema validation.');
      } else {
        setBannerError(typeof data.detail === 'string' ? data.detail : `HTTP ${res.status} error`);
      }
    } catch {
      setBannerError('Network error communicating with BookStore API.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-modal-title"
    >
      <div className="w-full max-w-2xl rounded-lg border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 id="book-modal-title" className="font-display text-lg font-semibold text-slate-900">
              {editingBook ? `Edit Book #${editingBook.id}` : 'Create New Book'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {editingBook
                ? `PUT /api/books/${editingBook.id} — Validated against BookUpdate schema`
                : 'POST /api/books — Validated against BookCreate schema'}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {!editingBook && (
              <button
                type="button"
                onClick={handleFillSample}
                className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Fill Sample
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="max-h-[80vh] overflow-y-auto px-6 py-5">
          {bannerError && (
            <div className="mb-4 flex items-start gap-2.5 rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <span>{bannerError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">Title *</label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Designing Data-Intensive Applications"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
              />
              {fieldErrors.title && <p className="mt-1 text-xs text-red-600">{fieldErrors.title}</p>}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">Author *</label>
              <input
                type="text"
                value={form.author}
                onChange={(e) => setForm({ ...form, author: e.target.value })}
                placeholder="Martin Kleppmann"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
              />
              {fieldErrors.author && <p className="mt-1 text-xs text-red-600">{fieldErrors.author}</p>}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">ISBN-10 / ISBN-13 *</label>
              <input
                type="text"
                value={form.isbn}
                onChange={(e) => setForm({ ...form, isbn: e.target.value })}
                placeholder="9781449373320"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
              />
              {fieldErrors.isbn && <p className="mt-1 text-xs text-red-600">{fieldErrors.isbn}</p>}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">Genre *</label>
              <select
                value={form.genre}
                onChange={(e) => setForm({ ...form, genre: e.target.value as BookGenre })}
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
              >
                {BOOK_GENRES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
              {fieldErrors.genre && <p className="mt-1 text-xs text-red-600">{fieldErrors.genre}</p>}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">Published Year (1450–2027) *</label>
              <input
                type="number"
                value={form.published_year}
                onChange={(e) => setForm({ ...form, published_year: Number(e.target.value) })}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
              />
              {fieldErrors.published_year && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.published_year}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">Price (USD &gt; 0) *</label>
              <input
                type="number"
                step="0.01"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
              />
              {fieldErrors.price && <p className="mt-1 text-xs text-red-600">{fieldErrors.price}</p>}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">Stock (&ge; 0) *</label>
              <input
                type="number"
                value={form.stock}
                onChange={(e) => setForm({ ...form, stock: Number(e.target.value) })}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
              />
              {fieldErrors.stock && <p className="mt-1 text-xs text-red-600">{fieldErrors.stock}</p>}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">Pages (&ge; 1) *</label>
              <input
                type="number"
                value={form.pages}
                onChange={(e) => setForm({ ...form, pages: Number(e.target.value) })}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
              />
              {fieldErrors.pages && <p className="mt-1 text-xs text-red-600">{fieldErrors.pages}</p>}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">Rating (0.0–5.0)</label>
              <input
                type="number"
                step="0.1"
                value={form.rating}
                onChange={(e) => setForm({ ...form, rating: Number(e.target.value) })}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
              />
              {fieldErrors.rating && <p className="mt-1 text-xs text-red-600">{fieldErrors.rating}</p>}
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">Description</label>
              <textarea
                rows={2}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Brief catalog synopsis..."
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
              />
              {fieldErrors.description && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.description}</p>
              )}
            </div>
          </div>

          <div className="mt-6 flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-teal-700 px-5 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Saving...' : editingBook ? 'Save Changes' : 'Create Book'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
