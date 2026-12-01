import { useCallback, useEffect, useState } from 'react';
import { BookFormModal } from './components/BookFormModal';
import { CatalogView } from './components/CatalogView';
import { FastApiSourceView } from './components/FastApiSourceView';
import { RelationalNotesView } from './components/RelationalNotesView';
import { SwaggerDocsView } from './components/SwaggerDocsView';
import { TopNav } from './components/TopNav';
import { ValidationLabView } from './components/ValidationLabView';
import type { ActiveTab, Book, BookGenre, BookListResponse, CatalogStats } from './types/bookstore';

function getInitialTab(): ActiveTab {
  const path = window.location.pathname.toLowerCase();
  if (path === '/notes') return 'notes';
  if (path === '/docs') return 'docs';
  if (path === '/validation') return 'validation';
  if (path === '/source') return 'source';
  return 'catalog';
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>(getInitialTab);

  // Catalog filter & sort state
  const [search, setSearch] = useState('');
  const [genre, setGenre] = useState<BookGenre | 'All'>('All');
  const [stockFilter, setStockFilter] = useState<'all' | 'in_stock' | 'out_of_stock'>('all');
  const [sortBy, setSortBy] = useState<'id' | 'title' | 'price' | 'published_year' | 'stock'>('id');
  const [order, setOrder] = useState<'asc' | 'desc'>('asc');

  // Data state
  const [books, setBooks] = useState<Book[]>([]);
  const [total, setTotal] = useState(0);
  const [stats, setStats] = useState<CatalogStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);

  const selectTab = useCallback((tab: ActiveTab) => {
    setActiveTab(tab);
    const targetPath =
      tab === 'notes'
        ? '/notes'
        : tab === 'docs'
          ? '/docs'
          : tab === 'validation'
            ? '/validation'
            : tab === 'source'
              ? '/source'
              : '/';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
  }, []);

  useEffect(() => {
    const onPopState = () => setActiveTab(getInitialTab());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch('/api/stats');
      if (res.ok) {
        setStats(await res.json());
      }
    } catch {
      // Handled gracefully by primary catalog request
    }
  }, []);

  const fetchBooks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (genre !== 'All') params.set('genre', genre);
      if (stockFilter === 'in_stock') params.set('in_stock', 'true');
      if (stockFilter === 'out_of_stock') params.set('in_stock', 'false');
      params.set('sort_by', sortBy);
      params.set('order', order);
      params.set('limit', '100');

      const res = await fetch(`/api/books?${params.toString()}`);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} while loading books`);
      }
      const data: BookListResponse = await res.json();
      setBooks(data.items);
      setTotal(data.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch book catalog');
    } finally {
      setLoading(false);
    }
  }, [search, genre, stockFilter, sortBy, order]);

  const refreshAll = useCallback(() => {
    void fetchBooks();
    void fetchStats();
  }, [fetchBooks, fetchStats]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  const handleDelete = async (id: number) => {
    const res = await fetch(`/api/books/${id}`, { method: 'DELETE' });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      setError(typeof errData.detail === 'string' ? errData.detail : `Delete failed (HTTP ${res.status})`);
      return;
    }
    refreshAll();
  };

  const handleResetSeed = async () => {
    const res = await fetch('/api/reset', { method: 'POST' });
    if (res.ok) {
      setSearch('');
      setGenre('All');
      setStockFilter('all');
      setSortBy('id');
      setOrder('asc');
      refreshAll();
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-slate-900">
      <TopNav
        activeTab={activeTab}
        onSelectTab={selectTab}
        onOpenCreate={() => {
          setEditingBook(null);
          setModalOpen(true);
        }}
      />

      <main className="mx-auto max-w-[1320px] px-6 py-8">
        {activeTab === 'catalog' && (
          <CatalogView
            books={books}
            total={total}
            stats={stats}
            loading={loading}
            error={error}
            search={search}
            onSearchChange={setSearch}
            genre={genre}
            onGenreChange={setGenre}
            stockFilter={stockFilter}
            onStockFilterChange={setStockFilter}
            sortBy={sortBy}
            onSortByChange={setSortBy}
            order={order}
            onOrderToggle={() => setOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))}
            onEdit={(book) => {
              setEditingBook(book);
              setModalOpen(true);
            }}
            onDelete={handleDelete}
            onResetSeed={handleResetSeed}
            onOpenCreate={() => {
              setEditingBook(null);
              setModalOpen(true);
            }}
            onOpenDocs={() => selectTab('docs')}
          />
        )}

        {activeTab === 'notes' && <RelationalNotesView books={books} />}

        {activeTab === 'docs' && <SwaggerDocsView onCatalogMutated={refreshAll} />}

        {activeTab === 'validation' && <ValidationLabView onCatalogMutated={refreshAll} />}

        {activeTab === 'source' && <FastApiSourceView />}
      </main>

      <BookFormModal
        isOpen={modalOpen}
        editingBook={editingBook}
        onClose={() => setModalOpen(false)}
        onSaved={refreshAll}
      />
    </div>
  );
}
