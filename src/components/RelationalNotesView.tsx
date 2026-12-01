import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Database, Pin, Plus, Search, Trash2, UserPlus, AlertCircle } from 'lucide-react';
import {
  USER_ROLES,
  type Book,
  type DatabaseStatus,
  type NoteWithRelations,
  type UserRole,
  type UserWithNotes,
} from '../types/bookstore';

interface RelationalNotesViewProps {
  books: Book[];
}

export function RelationalNotesView({ books }: RelationalNotesViewProps) {
  const [dbInfo, setDbInfo] = useState<DatabaseStatus | null>(null);
  const [users, setUsers] = useState<UserWithNotes[]>([]);
  const [notes, setNotes] = useState<NoteWithRelations[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [selectedUserId, setSelectedUserId] = useState<number | 'all'>('all');
  const [selectedBookId, setSelectedBookId] = useState<number | 'all'>('all');
  const [pinnedOnly, setPinnedOnly] = useState(false);
  const [search, setSearch] = useState('');

  // Create User inline form
  const [showUserForm, setShowUserForm] = useState(false);
  const [userName, setUserName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [userRole, setUserRole] = useState<UserRole>('reader');
  const [userError, setUserError] = useState<string | null>(null);
  const [savingUser, setSavingUser] = useState(false);

  // Create Note form
  const [noteUserId, setNoteUserId] = useState<number>(1);
  const [noteBookId, setNoteBookId] = useState<number>(1);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [notePinned, setNotePinned] = useState(false);
  const [noteError, setNoteError] = useState<string | null>(null);
  const [savingNote, setSavingNote] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const noteParams = new URLSearchParams();
      if (selectedUserId !== 'all') noteParams.set('user_id', String(selectedUserId));
      if (selectedBookId !== 'all') noteParams.set('book_id', String(selectedBookId));
      if (pinnedOnly) noteParams.set('pinned', 'true');
      if (search.trim()) noteParams.set('search', search.trim());

      const [dbRes, usersRes, notesRes] = await Promise.all([
        fetch('/api/db-info'),
        fetch('/api/users'),
        fetch(`/api/notes?${noteParams.toString()}`),
      ]);

      if (dbRes.ok) setDbInfo(await dbRes.json());
      if (usersRes.ok) {
        const uData: UserWithNotes[] = await usersRes.json();
        setUsers(uData);
        if (uData.length > 0 && !uData.some((u) => u.id === noteUserId)) {
          setNoteUserId(uData[0].id);
        }
      }
      if (notesRes.ok) {
        const nData = await notesRes.json();
        setNotes(Array.isArray(nData.items) ? nData.items : []);
      }
    } finally {
      setLoading(false);
    }
  }, [selectedUserId, selectedBookId, pinnedOnly, search, noteUserId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (books.length > 0 && !books.some((b) => b.id === noteBookId)) {
      setNoteBookId(books[0].id);
    }
  }, [books, noteBookId]);

  const handleCreateUser = async (e: FormEvent) => {
    e.preventDefault();
    setSavingUser(true);
    setUserError(null);
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: userName, email: userEmail, role: userRole }),
      });
      if (!res.ok) {
        const err = await res.json();
        setUserError(
          Array.isArray(err.detail)
            ? err.detail.map((d: { msg: string }) => d.msg).join('; ')
            : err.detail ?? `HTTP ${res.status}`
        );
        return;
      }
      const created = await res.json();
      setUserName('');
      setUserEmail('');
      setShowUserForm(false);
      setNoteUserId(created.id);
      await loadData();
    } finally {
      setSavingUser(false);
    }
  };

  const handleCreateNote = async (e: FormEvent) => {
    e.preventDefault();
    setSavingNote(true);
    setNoteError(null);
    try {
      const res = await fetch('/api/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: noteUserId,
          book_id: noteBookId,
          title: noteTitle,
          content: noteContent,
          pinned: notePinned,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        setNoteError(
          Array.isArray(err.detail)
            ? err.detail.map((d: { msg: string }) => d.msg).join('; ')
            : err.detail ?? `HTTP ${res.status}`
        );
        return;
      }
      setNoteTitle('');
      setNoteContent('');
      setNotePinned(false);
      await loadData();
    } finally {
      setSavingNote(false);
    }
  };

  const handleTogglePin = async (note: NoteWithRelations) => {
    await fetch(`/api/notes/${note.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pinned: !note.pinned }),
    });
    await loadData();
  };

  const handleDeleteNote = async (id: number) => {
    await fetch(`/api/notes/${id}`, { method: 'DELETE' });
    await loadData();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            SQLite Persistence &amp; Relational Notes
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Relational <span className="font-mono text-slate-800">Users -&gt; Notes &lt;- Books</span> schema persisted on disk in{' '}
            <span className="font-mono text-slate-800">{dbInfo?.database_file ?? 'data/bookstore.db'}</span> with SQLite foreign keys and JOIN queries.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowUserForm((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
        >
          <UserPlus className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
          <span>{showUserForm ? 'Close User Form' : 'New User'}</span>
        </button>
      </div>

      {/* SQLite Engine Status Strip */}
      <div className="grid grid-cols-2 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        <div className="p-4">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <Database className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
            <span>Database Engine</span>
          </div>
          <div className="mt-1 font-mono text-sm font-semibold text-slate-900">
            {dbInfo ? dbInfo.engine : '—'}
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs font-medium text-slate-500">Foreign Keys</div>
          <div className="mt-1 font-mono text-sm font-semibold text-emerald-700">
            {dbInfo ? (dbInfo.foreign_keys_enabled ? 'PRAGMA ON · CASCADE' : 'OFF') : '—'}
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs font-medium text-slate-500">Persisted Users</div>
          <div className="mt-1 font-display text-2xl font-semibold tabular-nums text-slate-900">
            {dbInfo ? dbInfo.users_count : '—'}
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs font-medium text-slate-500">Joined Notes</div>
          <div className="mt-1 font-display text-2xl font-semibold tabular-nums text-slate-900">
            {dbInfo ? dbInfo.notes_count : '—'}
          </div>
        </div>
      </div>

      {/* Optional Add User Panel */}
      {showUserForm && (
        <form onSubmit={handleCreateUser} className="rounded-lg border border-slate-200 bg-white p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Create User (POST /api/users)
            </h2>
          </div>
          {userError && (
            <div className="mb-3 flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{userError}</span>
            </div>
          )}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <input
              type="text"
              required
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              placeholder="Full name"
              className="rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
            />
            <input
              type="email"
              required
              value={userEmail}
              onChange={(e) => setUserEmail(e.target.value)}
              placeholder="email@example.edu"
              className="rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
            />
            <select
              value={userRole}
              onChange={(e) => setUserRole(e.target.value as UserRole)}
              className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
            >
              {USER_ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={savingUser}
              className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer"
            >
              {savingUser ? 'Saving...' : 'Save User'}
            </button>
          </div>
        </form>
      )}

      {/* Main Split: Users Directory + Create Note / Joined Notes Feed */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[320px_1fr]">
        {/* Left Sidebar: Users Table (one-to-many Users -> Notes) */}
        <aside className="space-y-4">
          <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
              <h2 className="font-display text-sm font-semibold text-slate-900">Users Directory</h2>
              <button
                type="button"
                onClick={() => setSelectedUserId('all')}
                className={`text-xs font-medium cursor-pointer ${
                  selectedUserId === 'all' ? 'text-teal-800 underline' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Show All
              </button>
            </div>
            <div className="divide-y divide-slate-200">
              {users.map((user) => {
                const isSelected = selectedUserId === user.id;
                return (
                  <button
                    key={user.id}
                    type="button"
                    onClick={() => setSelectedUserId(isSelected ? 'all' : user.id)}
                    className={`w-full px-4 py-3 text-left transition-colors cursor-pointer ${
                      isSelected ? 'bg-teal-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-slate-900">{user.name}</span>
                      <span className="font-mono text-xs tabular-nums text-slate-500">
                        {user.notes.length} notes
                      </span>
                    </div>
                    <div className="mt-0.5 truncate text-xs text-slate-500">
                      {user.email} · {user.role}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Create Relational Note Form */}
          <form onSubmit={handleCreateNote} className="space-y-3 rounded-lg border border-slate-200 bg-white p-4">
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Add Relational Note (POST /api/notes)
            </h2>
            {noteError && (
              <div className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{noteError}</span>
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-slate-700">Author (user_id FK)</label>
              <select
                value={noteUserId}
                onChange={(e) => setNoteUserId(Number(e.target.value))}
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
              >
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    #{u.id} · {u.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Book (book_id FK)</label>
              <select
                value={noteBookId}
                onChange={(e) => setNoteBookId(Number(e.target.value))}
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
              >
                {books.map((b) => (
                  <option key={b.id} value={b.id}>
                    #{b.id} · {b.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Note Title</label>
              <input
                type="text"
                required
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                placeholder="Key takeaway or annotation..."
                className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Content</label>
              <textarea
                rows={3}
                required
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                placeholder="Write reading notes linked to this user and book..."
                className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={notePinned}
                onChange={(e) => setNotePinned(e.target.checked)}
                className="rounded border-slate-300 text-teal-700 focus:ring-teal-600"
              />
              <span>Pin note to top</span>
            </label>
            <button
              type="submit"
              disabled={savingNote || users.length === 0 || books.length === 0}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-xs font-medium text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{savingNote ? 'Saving to SQLite...' : 'Save Relational Note'}</span>
            </button>
          </form>
        </aside>

        {/* Right Column: Joined Notes Feed */}
        <section className="space-y-4">
          <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search notes, authors, or book titles..."
                className="w-full rounded-md border border-slate-300 py-1.5 pl-9 pr-3 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={selectedBookId}
                onChange={(e) =>
                  setSelectedBookId(e.target.value === 'all' ? 'all' : Number(e.target.value))
                }
                className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-teal-600 focus:outline-none"
              >
                <option value="all">All Books</option>
                {books.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.title}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setPinnedOnly((prev) => !prev)}
                className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                  pinnedOnly
                    ? 'border-teal-700 bg-teal-700 text-white'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Pin className="h-3 w-3" aria-hidden="true" />
                <span>Pinned Only</span>
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            <div className="border-b border-slate-200 px-4 py-2.5 font-mono text-xs text-slate-500">
              GET /api/notes — INNER JOIN users ON user_id INNER JOIN books ON book_id ({notes.length} rows)
            </div>

            {loading && notes.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">Loading relational notes...</div>
            ) : notes.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-600">
                No notes match the active relational filters.
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {notes.map((note) => (
                  <article key={note.id} className="p-4 transition-colors hover:bg-slate-50/70">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="text-xs text-slate-500">
                          <span className="font-mono tabular-nums text-slate-600">Note #{note.id}</span>
                          <span aria-hidden="true"> · </span>
                          <span className="font-medium text-slate-800">{note.user_name}</span>
                          <span aria-hidden="true"> · </span>
                          <span>{note.book_title}</span>
                          {note.pinned && (
                            <>
                              <span aria-hidden="true"> · </span>
                              <span className="font-medium text-teal-800">Pinned</span>
                            </>
                          )}
                        </div>
                        <h3 className="mt-1 font-display text-base font-semibold text-slate-900">
                          {note.title}
                        </h3>
                        <p className="mt-1 text-sm leading-relaxed text-slate-700">{note.content}</p>
                        <div className="mt-2 font-mono text-[11px] text-slate-400">
                          user_id={note.user_id} ({note.user_email}) · book_id={note.book_id} (ISBN {note.book_isbn})
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleTogglePin(note)}
                          title={note.pinned ? 'Unpin note' : 'Pin note'}
                          aria-label={note.pinned ? 'Unpin note' : 'Pin note'}
                          className={`rounded p-1.5 cursor-pointer ${
                            note.pinned
                              ? 'bg-teal-50 text-teal-800 hover:bg-teal-100'
                              : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
                          }`}
                        >
                          <Pin className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteNote(note.id)}
                          title="Delete note"
                          aria-label={`Delete ${note.title}`}
                          className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
