import fs from 'fs';
import path from 'path';
import { DatabaseSync } from 'node:sqlite';
import { z } from 'zod';

export const BOOK_GENRES = [
  'Fiction',
  'Non-Fiction',
  'Science',
  'Engineering',
  'History',
  'Biography',
  'Philosophy',
  'Mystery',
] as const;

export type BookGenre = (typeof BOOK_GENRES)[number];

export const USER_ROLES = ['reader', 'curator', 'admin'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  created_at: string;
}

export interface NoteSummary {
  id: number;
  book_id: number;
  title: string;
  content: string;
  pinned: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserWithNotes extends User {
  notes: NoteSummary[];
}

export interface Book {
  id: number;
  title: string;
  author: string;
  isbn: string;
  genre: BookGenre;
  published_year: number;
  price: number;
  stock: number;
  pages: number;
  rating: number;
  description: string;
  created_at: string;
  updated_at: string;
}

export interface NoteWithRelations {
  id: number;
  user_id: number;
  book_id: number;
  title: string;
  content: string;
  pinned: boolean;
  user_name: string;
  user_email: string;
  book_title: string;
  book_isbn: string;
  created_at: string;
  updated_at: string;
}

export interface ValidationErrorItem {
  type: string;
  loc: (string | number)[];
  msg: string;
  input: unknown;
}

export interface HTTPValidationError {
  detail: ValidationErrorItem[];
}

const ISBN_PATTERN = /^(?:97[89])?\d{9}[\dX]$/;
const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export function normalizeIsbn(raw: string): string {
  return raw.replace(/[-\s]/g, '').trim().toUpperCase();
}

export function isValidIsbn(raw: string): boolean {
  const cleaned = normalizeIsbn(raw);
  return (cleaned.length === 10 || cleaned.length === 13) && ISBN_PATTERN.test(cleaned);
}

// --- Zod Schemas (Pydantic v2 parity) ---

export const UserCreateSchema = z.object({
  name: z
    .string({ error: 'Name is required and must be a string' })
    .trim()
    .min(1, 'String should have at least 1 character')
    .max(120, 'String should have at most 120 characters'),
  email: z
    .string({ error: 'Email is required and must be a string' })
    .trim()
    .toLowerCase()
    .max(200, 'String should have at most 200 characters')
    .refine((v) => EMAIL_PATTERN.test(v), {
      message: 'Input must be a valid email address',
    }),
  role: z
    .enum(USER_ROLES, {
      error: `Input should be one of: ${USER_ROLES.join(', ')}`,
    })
    .optional()
    .default('reader'),
});

export const BookCreateSchema = z.object({
  title: z
    .string({ error: 'Title is required and must be a string' })
    .trim()
    .min(1, 'String should have at least 1 character')
    .max(200, 'String should have at most 200 characters'),
  author: z
    .string({ error: 'Author is required and must be a string' })
    .trim()
    .min(1, 'String should have at least 1 character')
    .max(120, 'String should have at most 120 characters'),
  isbn: z
    .string({ error: 'ISBN is required and must be a string' })
    .transform((v) => normalizeIsbn(v))
    .refine((v) => isValidIsbn(v), {
      message: 'ISBN must be a valid 10-digit or 13-digit ISBN (hyphens allowed)',
    }),
  genre: z.enum(BOOK_GENRES, {
    error: `Input should be one of: ${BOOK_GENRES.join(', ')}`,
  }),
  published_year: z
    .number({ error: 'Input should be a valid integer' })
    .int('Input should be a valid integer')
    .min(1450, 'Input should be greater than or equal to 1450')
    .max(2027, 'Input should be less than or equal to 2027'),
  price: z
    .number({ error: 'Input should be a valid number' })
    .gt(0, 'Input should be greater than 0')
    .lte(10000, 'Input should be less than or equal to 10000')
    .transform((n) => Math.round(n * 100) / 100),
  stock: z
    .number({ error: 'Input should be a valid integer' })
    .int('Input should be a valid integer')
    .min(0, 'Input should be greater than or equal to 0')
    .max(100000, 'Input should be less than or equal to 100000'),
  pages: z
    .number({ error: 'Input should be a valid integer' })
    .int('Input should be a valid integer')
    .min(1, 'Input should be greater than or equal to 1')
    .max(20000, 'Input should be less than or equal to 20000'),
  rating: z
    .number({ error: 'Input should be a valid number' })
    .min(0, 'Input should be greater than or equal to 0')
    .max(5, 'Input should be less than or equal to 5')
    .transform((n) => Math.round(n * 100) / 100)
    .optional()
    .default(4.5),
  description: z
    .string({ error: 'Input should be a valid string' })
    .trim()
    .max(1000, 'String should have at most 1000 characters')
    .optional()
    .default(''),
});

export const BookUpdateSchema = z
  .object({
    title: z
      .string({ error: 'Input should be a valid string' })
      .trim()
      .min(1, 'String should have at least 1 character')
      .max(200, 'String should have at most 200 characters')
      .optional(),
    author: z
      .string({ error: 'Input should be a valid string' })
      .trim()
      .min(1, 'String should have at least 1 character')
      .max(120, 'String should have at most 120 characters')
      .optional(),
    isbn: z
      .string({ error: 'Input should be a valid string' })
      .transform((v) => normalizeIsbn(v))
      .refine((v) => isValidIsbn(v), {
        message: 'ISBN must be a valid 10-digit or 13-digit ISBN (hyphens allowed)',
      })
      .optional(),
    genre: z
      .enum(BOOK_GENRES, {
        error: `Input should be one of: ${BOOK_GENRES.join(', ')}`,
      })
      .optional(),
    published_year: z
      .number({ error: 'Input should be a valid integer' })
      .int('Input should be a valid integer')
      .min(1450, 'Input should be greater than or equal to 1450')
      .max(2027, 'Input should be less than or equal to 2027')
      .optional(),
    price: z
      .number({ error: 'Input should be a valid number' })
      .gt(0, 'Input should be greater than 0')
      .lte(10000, 'Input should be less than or equal to 10000')
      .transform((n) => Math.round(n * 100) / 100)
      .optional(),
    stock: z
      .number({ error: 'Input should be a valid integer' })
      .int('Input should be a valid integer')
      .min(0, 'Input should be greater than or equal to 0')
      .max(100000, 'Input should be less than or equal to 100000')
      .optional(),
    pages: z
      .number({ error: 'Input should be a valid integer' })
      .int('Input should be a valid integer')
      .min(1, 'Input should be greater than or equal to 1')
      .max(20000, 'Input should be less than or equal to 20000')
      .optional(),
    rating: z
      .number({ error: 'Input should be a valid number' })
      .min(0, 'Input should be greater than or equal to 0')
      .max(5, 'Input should be less than or equal to 5')
      .transform((n) => Math.round(n * 100) / 100)
      .optional(),
    description: z
      .string({ error: 'Input should be a valid string' })
      .trim()
      .max(1000, 'String should have at most 1000 characters')
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one updatable field must be provided',
  });

export const BookQuerySchema = z
  .object({
    search: z.string().max(100).optional(),
    author: z.string().max(120).optional(),
    genre: z.enum(BOOK_GENRES).optional(),
    min_price: z.coerce.number().min(0, 'Input should be greater than or equal to 0').optional(),
    max_price: z.coerce.number().min(0, 'Input should be greater than or equal to 0').optional(),
    in_stock: z
      .enum(['true', 'false'])
      .transform((v) => v === 'true')
      .optional(),
    sort_by: z.enum(['id', 'title', 'price', 'published_year', 'stock', 'rating']).optional().default('id'),
    order: z.enum(['asc', 'desc']).optional().default('asc'),
    skip: z.coerce.number().int().min(0).optional().default(0),
    limit: z.coerce.number().int().min(1).max(100).optional().default(50),
  })
  .refine(
    (q) => q.min_price === undefined || q.max_price === undefined || q.min_price <= q.max_price,
    {
      message: 'min_price cannot exceed max_price',
      path: ['min_price'],
    }
  );

export const NoteCreateSchema = z.object({
  user_id: z
    .number({ error: 'user_id must be a positive integer' })
    .int('Input should be a valid integer')
    .min(1, 'Input should be greater than or equal to 1'),
  book_id: z
    .number({ error: 'book_id must be a positive integer' })
    .int('Input should be a valid integer')
    .min(1, 'Input should be greater than or equal to 1'),
  title: z
    .string({ error: 'Title is required and must be a string' })
    .trim()
    .min(1, 'String should have at least 1 character')
    .max(160, 'String should have at most 160 characters'),
  content: z
    .string({ error: 'Content is required and must be a string' })
    .trim()
    .min(1, 'String should have at least 1 character')
    .max(2000, 'String should have at most 2000 characters'),
  pinned: z.boolean().optional().default(false),
});

export const NoteUpdateSchema = z
  .object({
    title: z
      .string({ error: 'Input should be a valid string' })
      .trim()
      .min(1, 'String should have at least 1 character')
      .max(160, 'String should have at most 160 characters')
      .optional(),
    content: z
      .string({ error: 'Input should be a valid string' })
      .trim()
      .min(1, 'String should have at least 1 character')
      .max(2000, 'String should have at most 2000 characters')
      .optional(),
    pinned: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one updatable field must be provided',
  });

export const NoteQuerySchema = z.object({
  user_id: z.coerce.number().int().min(1).optional(),
  book_id: z.coerce.number().int().min(1).optional(),
  pinned: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
  search: z.string().max(100).optional(),
});

export function formatZodToPydanticError(
  error: z.ZodError,
  locationPrefix: 'body' | 'query' | 'path',
  rawInput: Record<string, unknown> | unknown
): HTTPValidationError {
  const detail: ValidationErrorItem[] = error.issues.map((issue) => {
    const fieldPath: (string | number)[] = issue.path.map((seg) =>
      typeof seg === 'symbol' ? String(seg) : seg
    );
    let inputVal: unknown = rawInput;
    if (rawInput && typeof rawInput === 'object' && fieldPath.length > 0) {
      let current: unknown = rawInput;
      for (const seg of fieldPath) {
        if (current && typeof current === 'object' && String(seg) in (current as Record<string, unknown>)) {
          current = (current as Record<string, unknown>)[String(seg)];
        } else {
          current = undefined;
          break;
        }
      }
      inputVal = current;
    }

    const typeMap: Record<string, string> = {
      invalid_type: 'value_error.type',
      too_small: 'greater_than_equal',
      too_big: 'less_than_equal',
      invalid_value: 'enum',
      custom: 'value_error',
    };

    return {
      type: typeMap[issue.code] ?? 'value_error',
      loc: [locationPrefix, ...fieldPath],
      msg: issue.message,
      input: inputVal ?? null,
    };
  });

  return { detail };
}

export type UserCreateInput = z.infer<typeof UserCreateSchema>;
export type BookCreateInput = z.infer<typeof BookCreateSchema>;
export type BookUpdateInput = z.infer<typeof BookUpdateSchema>;
export type NoteCreateInput = z.infer<typeof NoteCreateSchema>;
export type NoteUpdateInput = z.infer<typeof NoteUpdateSchema>;

const SEED_USERS: UserCreateInput[] = [
  { name: 'Aarav Mehta', email: 'aarav.mehta@example.edu', role: 'curator' },
  { name: 'Elena Rostova', email: 'elena.rostova@example.edu', role: 'reader' },
  { name: 'Marcus Vance', email: 'marcus.vance@example.edu', role: 'admin' },
];

const SEED_BOOKS: BookCreateInput[] = [
  {
    title: 'Designing Data-Intensive Applications',
    author: 'Martin Kleppmann',
    isbn: '9781449373320',
    genre: 'Engineering',
    published_year: 2017,
    price: 49.99,
    stock: 14,
    pages: 611,
    rating: 4.9,
    description: 'Foundational guide to distributed systems, replication, and stream processing.',
  },
  {
    title: 'The Pragmatic Programmer',
    author: 'David Thomas & Andrew Hunt',
    isbn: '9780135957059',
    genre: 'Engineering',
    published_year: 2019,
    price: 44.5,
    stock: 9,
    pages: 352,
    rating: 4.8,
    description: '20th anniversary edition covering timeless software craftsmanship practices.',
  },
  {
    title: 'The Left Hand of Darkness',
    author: 'Ursula K. Le Guin',
    isbn: '9780441478125',
    genre: 'Fiction',
    published_year: 1969,
    price: 16.95,
    stock: 22,
    pages: 304,
    rating: 4.7,
    description: 'Classic Hainish Cycle novel exploring diplomacy and survival on Winter.',
  },
  {
    title: 'The Structure of Scientific Revolutions',
    author: 'Thomas S. Kuhn',
    isbn: '9780226458120',
    genre: 'Philosophy',
    published_year: 1962,
    price: 19.0,
    stock: 5,
    pages: 264,
    rating: 4.6,
    description: 'Landmark analysis of scientific paradigms and epistemic shifts.',
  },
  {
    title: 'Gödel, Escher, Bach: An Eternal Golden Braid',
    author: 'Douglas R. Hofstadter',
    isbn: '9780465026562',
    genre: 'Science',
    published_year: 1979,
    price: 26.99,
    stock: 0,
    pages: 777,
    rating: 4.8,
    description: 'A metaphorical fugue on minds and machines through formal systems.',
  },
  {
    title: 'The Warmth of Other Suns',
    author: 'Isabel Wilkerson',
    isbn: '9780679763888',
    genre: 'History',
    published_year: 2010,
    price: 22.0,
    stock: 11,
    pages: 622,
    rating: 4.9,
    description: 'Chronicle of the Great Migration told through three personal journeys.',
  },
  {
    title: 'Steve Jobs',
    author: 'Walter Isaacson',
    isbn: '9781451648539',
    genre: 'Biography',
    published_year: 2011,
    price: 24.95,
    stock: 3,
    pages: 656,
    rating: 4.7,
    description: 'Authorized biography examining product obsession, design, and leadership.',
  },
  {
    title: 'The Name of the Rose',
    author: 'Umberto Eco',
    isbn: '9780544176560',
    genre: 'Mystery',
    published_year: 1980,
    price: 18.5,
    stock: 16,
    pages: 536,
    rating: 4.6,
    description: 'Semiotics and monastic intrigue set in a 14th-century Italian abbey.',
  },
];

export class ConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConflictError';
  }
}

export class ForeignKeyNotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ForeignKeyNotFoundError';
  }
}

export class SqliteBookStoreRepository {
  private db: DatabaseSync;
  public readonly dbFilePath: string;

  constructor(dbFilePath?: string) {
    const resolved = dbFilePath ?? path.resolve(process.cwd(), 'data', 'bookstore.db');
    fs.mkdirSync(path.dirname(resolved), { recursive: true });
    this.dbFilePath = resolved;
    this.db = new DatabaseSync(resolved);

    // Enforce SQLite foreign keys and WAL durability
    this.db.exec('PRAGMA foreign_keys = ON;');
    this.db.exec('PRAGMA journal_mode = WAL;');

    this.initSchema();
    this.seedIfEmpty();
  }

  private initSchema(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        role TEXT NOT NULL DEFAULT 'reader',
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS books (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        author TEXT NOT NULL,
        isbn TEXT NOT NULL UNIQUE,
        genre TEXT NOT NULL,
        published_year INTEGER NOT NULL,
        price REAL NOT NULL,
        stock INTEGER NOT NULL DEFAULT 0,
        pages INTEGER NOT NULL,
        rating REAL NOT NULL DEFAULT 4.5,
        description TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS notes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        book_id INTEGER NOT NULL REFERENCES books(id) ON DELETE CASCADE,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        pinned INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_books_genre ON books(genre);
      CREATE INDEX IF NOT EXISTS idx_notes_user_id ON notes(user_id);
      CREATE INDEX IF NOT EXISTS idx_notes_book_id ON notes(book_id);
    `);
  }

  private seedIfEmpty(): void {
    const userCount = (this.db.prepare('SELECT COUNT(*) AS cnt FROM users').get() as { cnt: number }).cnt;
    const bookCount = (this.db.prepare('SELECT COUNT(*) AS cnt FROM books').get() as { cnt: number }).cnt;

    if (userCount > 0 || bookCount > 0) {
      return;
    }

    this.insertSeedRecords();
  }

  private insertSeedRecords(): void {
    const now = new Date().toISOString();
    const insertUser = this.db.prepare(
      'INSERT INTO users (name, email, role, created_at) VALUES (?, ?, ?, ?)'
    );
    const userIds: number[] = [];
    for (const u of SEED_USERS) {
      const res = insertUser.run(u.name, u.email, u.role, now);
      userIds.push(Number(res.lastInsertRowid));
    }

    const insertBook = this.db.prepare(`
      INSERT INTO books (
        title, author, isbn, genre, published_year, price, stock, pages, rating, description, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const bookIds: number[] = [];
    for (const b of SEED_BOOKS) {
      const res = insertBook.run(
        b.title,
        b.author,
        b.isbn,
        b.genre,
        b.published_year,
        b.price,
        b.stock,
        b.pages,
        b.rating,
        b.description,
        now,
        now
      );
      bookIds.push(Number(res.lastInsertRowid));
    }

    const insertNote = this.db.prepare(`
      INSERT INTO notes (user_id, book_id, title, content, pinned, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    if (userIds.length >= 3 && bookIds.length >= 4) {
      insertNote.run(
        userIds[0],
        bookIds[0],
        'Chapter 7: Transactions & Isolation',
        'Compare snapshot isolation vs serializability trade-offs for inventory stock updates.',
        1,
        now,
        now
      );
      insertNote.run(
        userIds[1],
        bookIds[2],
        'Worldbuilding Motif Analysis',
        'Notice how winter climate metaphors reinforce political ambiguity throughout Part II.',
        0,
        now,
        now
      );
      insertNote.run(
        userIds[2],
        bookIds[1],
        'Orthogonality & DB Session Injection',
        'Keep SQLAlchemy sessionmaker and SQLite PRAGMA foreign_keys decoupled from route handlers.',
        1,
        now,
        now
      );
      insertNote.run(
        userIds[0],
        bookIds[3],
        'Paradigm Shifts Summary',
        'Normal science accumulates anomalies until an epistemic crisis triggers a structural shift.',
        0,
        now,
        now
      );
    }
  }

  reset(): void {
    this.db.exec('DELETE FROM notes; DELETE FROM books; DELETE FROM users;');
    this.db.exec("DELETE FROM sqlite_sequence WHERE name IN ('notes', 'books', 'users');");
    this.insertSeedRecords();
  }

  // --- Users & Relational Notes ---

  listUsers(): UserWithNotes[] {
    const users = this.db
      .prepare('SELECT id, name, email, role, created_at FROM users ORDER BY id ASC')
      .all() as unknown as User[];

    const notesStmt = this.db.prepare(
      'SELECT id, book_id, title, content, pinned, created_at, updated_at FROM notes WHERE user_id = ? ORDER BY pinned DESC, id DESC'
    );

    return users.map((user) => {
      const rawNotes = notesStmt.all(user.id) as unknown as Array<Omit<NoteSummary, 'pinned'> & { pinned: number }>;
      return {
        ...user,
        notes: rawNotes.map((n) => ({ ...n, pinned: Boolean(n.pinned) })),
      };
    });
  }

  getUserById(userId: number): UserWithNotes | undefined {
    const user = this.db
      .prepare('SELECT id, name, email, role, created_at FROM users WHERE id = ?')
      .get(userId) as unknown as User | undefined;

    if (!user) return undefined;

    const rawNotes = this.db
      .prepare(
        'SELECT id, book_id, title, content, pinned, created_at, updated_at FROM notes WHERE user_id = ? ORDER BY pinned DESC, id DESC'
      )
      .all(userId) as unknown as Array<Omit<NoteSummary, 'pinned'> & { pinned: number }>;

    return {
      ...user,
      notes: rawNotes.map((n) => ({ ...n, pinned: Boolean(n.pinned) })),
    };
  }

  createUser(payload: UserCreateInput): User {
    const existing = this.db.prepare('SELECT id FROM users WHERE email = ?').get(payload.email);
    if (existing) {
      throw new ConflictError(`A user with email '${payload.email}' already exists.`);
    }
    const now = new Date().toISOString();
    const res = this.db
      .prepare('INSERT INTO users (name, email, role, created_at) VALUES (?, ?, ?, ?)')
      .run(payload.name, payload.email, payload.role, now);

    return this.db
      .prepare('SELECT id, name, email, role, created_at FROM users WHERE id = ?')
      .get(Number(res.lastInsertRowid)) as unknown as User;
  }

  // --- Books CRUD & Filtering ---

  listBooks(query: z.infer<typeof BookQuerySchema>): { items: Book[]; total: number; skip: number; limit: number } {
    const conditions: string[] = [];
    const params: (string | number)[] = [];

    if (query.search) {
      const q = `%${query.search.trim().toLowerCase()}%`;
      conditions.push('(LOWER(title) LIKE ? OR LOWER(author) LIKE ? OR LOWER(isbn) LIKE ?)');
      params.push(q, q, q);
    }

    if (query.author) {
      conditions.push('LOWER(author) LIKE ?');
      params.push(`%${query.author.trim().toLowerCase()}%`);
    }

    if (query.genre) {
      conditions.push('genre = ?');
      params.push(query.genre);
    }

    if (query.min_price !== undefined) {
      conditions.push('price >= ?');
      params.push(query.min_price);
    }

    if (query.max_price !== undefined) {
      conditions.push('price <= ?');
      params.push(query.max_price);
    }

    if (query.in_stock === true) {
      conditions.push('stock > 0');
    } else if (query.in_stock === false) {
      conditions.push('stock = 0');
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const allowedSortCols: Record<string, string> = {
      id: 'id',
      title: 'title',
      price: 'price',
      published_year: 'published_year',
      stock: 'stock',
      rating: 'rating',
    };
    const sortCol = allowedSortCols[query.sort_by] ?? 'id';
    const orderDir = query.order === 'desc' ? 'DESC' : 'ASC';

    const countRow = this.db
      .prepare(`SELECT COUNT(*) AS total FROM books ${whereClause}`)
      .get(...params) as { total: number };

    const items = this.db
      .prepare(
        `SELECT id, title, author, isbn, genre, published_year, price, stock, pages, rating, description, created_at, updated_at
         FROM books ${whereClause}
         ORDER BY ${sortCol} ${orderDir}
         LIMIT ? OFFSET ?`
      )
      .all(...params, query.limit, query.skip) as unknown as Book[];

    return {
      items,
      total: countRow.total,
      skip: query.skip,
      limit: query.limit,
    };
  }

  getBookById(id: number): Book | undefined {
    return this.db
      .prepare(
        'SELECT id, title, author, isbn, genre, published_year, price, stock, pages, rating, description, created_at, updated_at FROM books WHERE id = ?'
      )
      .get(id) as unknown as Book | undefined;
  }

  createBook(payload: BookCreateInput): Book {
    const existing = this.db.prepare('SELECT id FROM books WHERE isbn = ?').get(payload.isbn);
    if (existing) {
      throw new ConflictError(`A book with ISBN '${payload.isbn}' already exists.`);
    }

    const now = new Date().toISOString();
    const res = this.db
      .prepare(`
        INSERT INTO books (
          title, author, isbn, genre, published_year, price, stock, pages, rating, description, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        payload.title,
        payload.author,
        payload.isbn,
        payload.genre,
        payload.published_year,
        payload.price,
        payload.stock,
        payload.pages,
        payload.rating,
        payload.description,
        now,
        now
      );

    return this.getBookById(Number(res.lastInsertRowid))!;
  }

  updateBook(id: number, payload: BookUpdateInput): Book | undefined {
    const existing = this.getBookById(id);
    if (!existing) {
      return undefined;
    }

    if (payload.isbn) {
      const dup = this.db
        .prepare('SELECT id FROM books WHERE isbn = ? AND id != ?')
        .get(payload.isbn, id);
      if (dup) {
        throw new ConflictError(`Another book with ISBN '${payload.isbn}' already exists.`);
      }
    }

    const merged = {
      title: payload.title ?? existing.title,
      author: payload.author ?? existing.author,
      isbn: payload.isbn ?? existing.isbn,
      genre: payload.genre ?? existing.genre,
      published_year: payload.published_year ?? existing.published_year,
      price: payload.price ?? existing.price,
      stock: payload.stock ?? existing.stock,
      pages: payload.pages ?? existing.pages,
      rating: payload.rating ?? existing.rating,
      description: payload.description ?? existing.description,
      updated_at: new Date().toISOString(),
    };

    this.db
      .prepare(`
        UPDATE books
        SET title = ?, author = ?, isbn = ?, genre = ?, published_year = ?,
            price = ?, stock = ?, pages = ?, rating = ?, description = ?, updated_at = ?
        WHERE id = ?
      `)
      .run(
        merged.title,
        merged.author,
        merged.isbn,
        merged.genre,
        merged.published_year,
        merged.price,
        merged.stock,
        merged.pages,
        merged.rating,
        merged.description,
        merged.updated_at,
        id
      );

    return this.getBookById(id);
  }

  deleteBook(id: number): boolean {
    const res = this.db.prepare('DELETE FROM books WHERE id = ?').run(id);
    return Number(res.changes) > 0;
  }

  // --- Relational Notes (JOIN Users + Books) ---

  listNotes(query: z.infer<typeof NoteQuerySchema>): { items: NoteWithRelations[]; total: number } {
    const conditions: string[] = [];
    const params: (string | number)[] = [];

    if (query.user_id !== undefined) {
      conditions.push('n.user_id = ?');
      params.push(query.user_id);
    }
    if (query.book_id !== undefined) {
      conditions.push('n.book_id = ?');
      params.push(query.book_id);
    }
    if (query.pinned !== undefined) {
      conditions.push('n.pinned = ?');
      params.push(query.pinned ? 1 : 0);
    }
    if (query.search) {
      const q = `%${query.search.trim().toLowerCase()}%`;
      conditions.push('(LOWER(n.title) LIKE ? OR LOWER(n.content) LIKE ? OR LOWER(u.name) LIKE ? OR LOWER(b.title) LIKE ?)');
      params.push(q, q, q, q);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = this.db
      .prepare(`
        SELECT
          n.id, n.user_id, n.book_id, n.title, n.content, n.pinned,
          n.created_at, n.updated_at,
          u.name AS user_name, u.email AS user_email,
          b.title AS book_title, b.isbn AS book_isbn
        FROM notes n
        INNER JOIN users u ON n.user_id = u.id
        INNER JOIN books b ON n.book_id = b.id
        ${whereClause}
        ORDER BY n.pinned DESC, n.id DESC
      `)
      .all(...params) as unknown as Array<Omit<NoteWithRelations, 'pinned'> & { pinned: number }>;

    const items: NoteWithRelations[] = rows.map((r) => ({
      ...r,
      pinned: Boolean(r.pinned),
    }));

    return { items, total: items.length };
  }

  getNoteById(noteId: number): NoteWithRelations | undefined {
    const row = this.db
      .prepare(`
        SELECT
          n.id, n.user_id, n.book_id, n.title, n.content, n.pinned,
          n.created_at, n.updated_at,
          u.name AS user_name, u.email AS user_email,
          b.title AS book_title, b.isbn AS book_isbn
        FROM notes n
        INNER JOIN users u ON n.user_id = u.id
        INNER JOIN books b ON n.book_id = b.id
        WHERE n.id = ?
      `)
      .get(noteId) as unknown as (Omit<NoteWithRelations, 'pinned'> & { pinned: number }) | undefined;

    if (!row) return undefined;
    return { ...row, pinned: Boolean(row.pinned) };
  }

  createNote(payload: NoteCreateInput): NoteWithRelations {
    const userExists = this.db.prepare('SELECT id FROM users WHERE id = ?').get(payload.user_id);
    if (!userExists) {
      throw new ForeignKeyNotFoundError(`Referenced user_id ${payload.user_id} does not exist.`);
    }
    const bookExists = this.db.prepare('SELECT id FROM books WHERE id = ?').get(payload.book_id);
    if (!bookExists) {
      throw new ForeignKeyNotFoundError(`Referenced book_id ${payload.book_id} does not exist.`);
    }

    const now = new Date().toISOString();
    const res = this.db
      .prepare(`
        INSERT INTO notes (user_id, book_id, title, content, pinned, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        payload.user_id,
        payload.book_id,
        payload.title,
        payload.content,
        payload.pinned ? 1 : 0,
        now,
        now
      );

    return this.getNoteById(Number(res.lastInsertRowid))!;
  }

  updateNote(noteId: number, payload: NoteUpdateInput): NoteWithRelations | undefined {
    const existing = this.getNoteById(noteId);
    if (!existing) return undefined;

    const title = payload.title ?? existing.title;
    const content = payload.content ?? existing.content;
    const pinned = payload.pinned !== undefined ? payload.pinned : existing.pinned;
    const now = new Date().toISOString();

    this.db
      .prepare('UPDATE notes SET title = ?, content = ?, pinned = ?, updated_at = ? WHERE id = ?')
      .run(title, content, pinned ? 1 : 0, now, noteId);

    return this.getNoteById(noteId);
  }

  deleteNote(noteId: number): boolean {
    const res = this.db.prepare('DELETE FROM notes WHERE id = ?').run(noteId);
    return Number(res.changes) > 0;
  }

  // --- Stats & SQLite Metadata ---

  stats() {
    const agg = this.db
      .prepare(`
        SELECT
          COUNT(*) AS total_titles,
          COALESCE(SUM(stock), 0) AS total_units,
          COALESCE(ROUND(SUM(price * stock), 2), 0) AS catalog_value,
          COALESCE(SUM(CASE WHEN stock = 0 THEN 1 ELSE 0 END), 0) AS out_of_stock,
          COALESCE(SUM(CASE WHEN stock > 0 AND stock <= 5 THEN 1 ELSE 0 END), 0) AS low_stock
        FROM books
      `)
      .get() as {
      total_titles: number;
      total_units: number;
      catalog_value: number;
      out_of_stock: number;
      low_stock: number;
    };

    const genreRows = this.db
      .prepare('SELECT genre, COUNT(*) AS cnt FROM books GROUP BY genre')
      .all() as Array<{ genre: string; cnt: number }>;

    const byGenre: Record<string, number> = {};
    for (const row of genreRows) {
      byGenre[row.genre] = row.cnt;
    }

    return {
      ...agg,
      by_genre: byGenre,
    };
  }

  dbInfo() {
    const fk = (this.db.prepare('PRAGMA foreign_keys').get() as { foreign_keys: number }).foreign_keys === 1;
    const jm = (this.db.prepare('PRAGMA journal_mode').get() as { journal_mode: string }).journal_mode;
    const sqliteVersion = (this.db.prepare('SELECT sqlite_version() AS v').get() as { v: string }).v;
    const usersCount = (this.db.prepare('SELECT COUNT(*) AS c FROM users').get() as { c: number }).c;
    const booksCount = (this.db.prepare('SELECT COUNT(*) AS c FROM books').get() as { c: number }).c;
    const notesCount = (this.db.prepare('SELECT COUNT(*) AS c FROM notes').get() as { c: number }).c;

    return {
      engine: `SQLite ${sqliteVersion} (WAL)`,
      database_file: 'data/bookstore.db',
      foreign_keys_enabled: fk,
      journal_mode: jm,
      users_count: usersCount,
      books_count: booksCount,
      notes_count: notesCount,
    };
  }
}

export function buildOpenApiSpec(serverUrl = '') {
  return {
    openapi: '3.1.0',
    info: {
      title: 'BookStore & Notes Relational REST API',
      version: '2.0.0',
      description:
        'Persistent asynchronous CRUD REST API backed by SQLite with foreign-key relational models (Users -> Notes <- Books), strict schema validation, and query filtering.',
    },
    servers: serverUrl ? [{ url: serverUrl }] : [{ url: '/' }],
    tags: [
      { name: 'Books', description: 'Persistent Book catalog CRUD operations and SQL filtering' },
      { name: 'Users', description: 'User records and one-to-many joined Notes' },
      { name: 'Notes', description: 'Relational reading notes joining Users and Books' },
      { name: 'System', description: 'Health, catalog stats, and SQLite persistence status' },
    ],
    paths: {
      '/api/health': {
        get: {
          tags: ['System'],
          summary: 'Health Check',
          operationId: 'health_check',
          responses: { '200': { description: 'Service OK' } },
        },
      },
      '/api/db-info': {
        get: {
          tags: ['System'],
          summary: 'SQLite Database Persistence Status',
          operationId: 'get_db_info',
          responses: {
            '200': {
              description: 'Database engine, foreign-key pragma, and table row counts',
              content: { 'application/json': { schema: { $ref: '#/components/schemas/DatabaseStatus' } } },
            },
          },
        },
      },
      '/api/stats': {
        get: {
          tags: ['System'],
          summary: 'Catalog Inventory Statistics',
          operationId: 'get_stats',
          responses: { '200': { description: 'Successful Response' } },
        },
      },
      '/api/books': {
        get: {
          tags: ['Books'],
          summary: 'List & Filter Books',
          operationId: 'list_books',
          parameters: [
            { name: 'search', in: 'query', required: false, schema: { type: 'string' } },
            { name: 'author', in: 'query', required: false, schema: { type: 'string' } },
            { name: 'genre', in: 'query', required: false, schema: { $ref: '#/components/schemas/BookGenre' } },
            { name: 'min_price', in: 'query', required: false, schema: { type: 'number', minimum: 0 } },
            { name: 'max_price', in: 'query', required: false, schema: { type: 'number', minimum: 0 } },
            { name: 'in_stock', in: 'query', required: false, schema: { type: 'boolean' } },
            { name: 'sort_by', in: 'query', required: false, schema: { type: 'string', enum: ['id', 'title', 'price', 'published_year', 'stock', 'rating'] } },
            { name: 'order', in: 'query', required: false, schema: { type: 'string', enum: ['asc', 'desc'] } },
          ],
          responses: {
            '200': { description: 'Book list', content: { 'application/json': { schema: { $ref: '#/components/schemas/BookListResponse' } } } },
            '422': { description: 'Validation Error', content: { 'application/json': { schema: { $ref: '#/components/schemas/HTTPValidationError' } } } },
          },
        },
        post: {
          tags: ['Books'],
          summary: 'Create a Book',
          operationId: 'create_book',
          requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/BookCreate' } } } },
          responses: {
            '201': { description: 'Book Created', content: { 'application/json': { schema: { $ref: '#/components/schemas/BookResponse' } } } },
            '409': { description: 'Duplicate ISBN' },
            '422': { description: 'Validation Error', content: { 'application/json': { schema: { $ref: '#/components/schemas/HTTPValidationError' } } } },
          },
        },
      },
      '/api/books/{book_id}': {
        get: {
          tags: ['Books'],
          summary: 'Get Book by ID',
          operationId: 'get_book',
          parameters: [{ name: 'book_id', in: 'path', required: true, schema: { type: 'integer', minimum: 1 } }],
          responses: { '200': { description: 'Book record' }, '404': { description: 'Book Not Found' } },
        },
        put: {
          tags: ['Books'],
          summary: 'Update a Book',
          operationId: 'update_book',
          parameters: [{ name: 'book_id', in: 'path', required: true, schema: { type: 'integer', minimum: 1 } }],
          requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/BookUpdate' } } } },
          responses: { '200': { description: 'Updated' }, '404': { description: 'Not Found' }, '409': { description: 'Duplicate ISBN' } },
        },
        delete: {
          tags: ['Books'],
          summary: 'Delete a Book (cascades Notes)',
          operationId: 'delete_book',
          parameters: [{ name: 'book_id', in: 'path', required: true, schema: { type: 'integer', minimum: 1 } }],
          responses: { '204': { description: 'Deleted' }, '404': { description: 'Not Found' } },
        },
      },
      '/api/users': {
        get: {
          tags: ['Users'],
          summary: 'List Users with Joined Notes',
          operationId: 'list_users',
          responses: { '200': { description: 'Users with nested notes' } },
        },
        post: {
          tags: ['Users'],
          summary: 'Create User',
          operationId: 'create_user',
          requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/UserCreate' } } } },
          responses: { '201': { description: 'User Created' }, '409': { description: 'Duplicate Email' }, '422': { description: 'Validation Error' } },
        },
      },
      '/api/users/{user_id}': {
        get: {
          tags: ['Users'],
          summary: 'Get User with Relational Notes',
          operationId: 'get_user',
          parameters: [{ name: 'user_id', in: 'path', required: true, schema: { type: 'integer', minimum: 1 } }],
          responses: { '200': { description: 'User with joined notes' }, '404': { description: 'User Not Found' } },
        },
      },
      '/api/notes': {
        get: {
          tags: ['Notes'],
          summary: 'List Notes (INNER JOIN Users & Books)',
          operationId: 'list_notes',
          parameters: [
            { name: 'user_id', in: 'query', required: false, schema: { type: 'integer', minimum: 1 } },
            { name: 'book_id', in: 'query', required: false, schema: { type: 'integer', minimum: 1 } },
            { name: 'pinned', in: 'query', required: false, schema: { type: 'boolean' } },
            { name: 'search', in: 'query', required: false, schema: { type: 'string' } },
          ],
          responses: { '200': { description: 'Relational notes list' } },
        },
        post: {
          tags: ['Notes'],
          summary: 'Create Relational Note',
          operationId: 'create_note',
          requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/NoteCreate' } } } },
          responses: { '201': { description: 'Note Created' }, '404': { description: 'User or Book FK not found' }, '422': { description: 'Validation Error' } },
        },
      },
      '/api/notes/{note_id}': {
        put: {
          tags: ['Notes'],
          summary: 'Update Note',
          operationId: 'update_note',
          parameters: [{ name: 'note_id', in: 'path', required: true, schema: { type: 'integer', minimum: 1 } }],
          requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/NoteUpdate' } } } },
          responses: { '200': { description: 'Note Updated' }, '404': { description: 'Not Found' } },
        },
        delete: {
          tags: ['Notes'],
          summary: 'Delete Note',
          operationId: 'delete_note',
          parameters: [{ name: 'note_id', in: 'path', required: true, schema: { type: 'integer', minimum: 1 } }],
          responses: { '204': { description: 'Deleted' }, '404': { description: 'Not Found' } },
        },
      },
    },
    components: {
      schemas: {
        BookGenre: { type: 'string', enum: [...BOOK_GENRES] },
        UserRole: { type: 'string', enum: [...USER_ROLES] },
        UserCreate: {
          type: 'object',
          required: ['name', 'email'],
          properties: {
            name: { type: 'string', minLength: 1, maxLength: 120 },
            email: { type: 'string', format: 'email' },
            role: { $ref: '#/components/schemas/UserRole' },
          },
        },
        BookCreate: {
          type: 'object',
          required: ['title', 'author', 'isbn', 'genre', 'published_year', 'price', 'stock', 'pages'],
          properties: {
            title: { type: 'string', minLength: 1, maxLength: 200 },
            author: { type: 'string', minLength: 1, maxLength: 120 },
            isbn: { type: 'string' },
            genre: { $ref: '#/components/schemas/BookGenre' },
            published_year: { type: 'integer', minimum: 1450, maximum: 2027 },
            price: { type: 'number', exclusiveMinimum: 0, maximum: 10000 },
            stock: { type: 'integer', minimum: 0, maximum: 100000 },
            pages: { type: 'integer', minimum: 1, maximum: 20000 },
            rating: { type: 'number', minimum: 0, maximum: 5 },
            description: { type: 'string', maxLength: 1000 },
          },
        },
        BookUpdate: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            author: { type: 'string' },
            isbn: { type: 'string' },
            genre: { $ref: '#/components/schemas/BookGenre' },
            published_year: { type: 'integer' },
            price: { type: 'number' },
            stock: { type: 'integer' },
            pages: { type: 'integer' },
            rating: { type: 'number' },
            description: { type: 'string' },
          },
        },
        BookResponse: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            title: { type: 'string' },
            author: { type: 'string' },
            isbn: { type: 'string' },
            genre: { $ref: '#/components/schemas/BookGenre' },
            published_year: { type: 'integer' },
            price: { type: 'number' },
            stock: { type: 'integer' },
            pages: { type: 'integer' },
            rating: { type: 'number' },
            description: { type: 'string' },
            created_at: { type: 'string', format: 'date-time' },
            updated_at: { type: 'string', format: 'date-time' },
          },
        },
        BookListResponse: {
          type: 'object',
          properties: {
            items: { type: 'array', items: { $ref: '#/components/schemas/BookResponse' } },
            total: { type: 'integer' },
            skip: { type: 'integer' },
            limit: { type: 'integer' },
          },
        },
        NoteCreate: {
          type: 'object',
          required: ['user_id', 'book_id', 'title', 'content'],
          properties: {
            user_id: { type: 'integer', minimum: 1 },
            book_id: { type: 'integer', minimum: 1 },
            title: { type: 'string', minLength: 1, maxLength: 160 },
            content: { type: 'string', minLength: 1, maxLength: 2000 },
            pinned: { type: 'boolean', default: false },
          },
        },
        NoteUpdate: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            content: { type: 'string' },
            pinned: { type: 'boolean' },
          },
        },
        DatabaseStatus: {
          type: 'object',
          properties: {
            engine: { type: 'string' },
            database_file: { type: 'string' },
            foreign_keys_enabled: { type: 'boolean' },
            journal_mode: { type: 'string' },
            users_count: { type: 'integer' },
            books_count: { type: 'integer' },
            notes_count: { type: 'integer' },
          },
        },
        HTTPValidationError: {
          type: 'object',
          properties: {
            detail: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  type: { type: 'string' },
                  loc: { type: 'array', items: { type: 'string' } },
                  msg: { type: 'string' },
                  input: {},
                },
              },
            },
          },
        },
      },
    },
  };
}
