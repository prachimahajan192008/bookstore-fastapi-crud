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

export function normalizeIsbn(raw: string): string {
  return raw.replace(/[-\s]/g, '').trim().toUpperCase();
}

export function isValidIsbn(raw: string): boolean {
  const cleaned = normalizeIsbn(raw);
  return (cleaned.length === 10 || cleaned.length === 13) && ISBN_PATTERN.test(cleaned);
}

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

export type BookCreateInput = z.infer<typeof BookCreateSchema>;
export type BookUpdateInput = z.infer<typeof BookUpdateSchema>;

const SEED_DATA: BookCreateInput[] = [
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

export class DuplicateIsbnError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DuplicateIsbnError';
  }
}

export class BookStoreRepository {
  private books: Map<number, Book> = new Map();
  private nextId = 1;

  constructor() {
    this.reset();
  }

  reset(): void {
    this.books.clear();
    this.nextId = 1;
    const now = new Date().toISOString();
    for (const seed of SEED_DATA) {
      const id = this.nextId++;
      this.books.set(id, {
        id,
        ...seed,
        created_at: now,
        updated_at: now,
      });
    }
  }

  list(query: z.infer<typeof BookQuerySchema>): { items: Book[]; total: number; skip: number; limit: number } {
    let results = Array.from(this.books.values());

    if (query.search) {
      const q = query.search.toLowerCase().trim();
      results = results.filter(
        (b) =>
          b.title.toLowerCase().includes(q) ||
          b.author.toLowerCase().includes(q) ||
          b.isbn.toLowerCase().includes(q)
      );
    }

    if (query.author) {
      const a = query.author.toLowerCase().trim();
      results = results.filter((b) => b.author.toLowerCase().includes(a));
    }

    if (query.genre) {
      results = results.filter((b) => b.genre === query.genre);
    }

    if (query.min_price !== undefined) {
      results = results.filter((b) => b.price >= query.min_price!);
    }

    if (query.max_price !== undefined) {
      results = results.filter((b) => b.price <= query.max_price!);
    }

    if (query.in_stock === true) {
      results = results.filter((b) => b.stock > 0);
    } else if (query.in_stock === false) {
      results = results.filter((b) => b.stock === 0);
    }

    const dir = query.order === 'desc' ? -1 : 1;
    results.sort((a, b) => {
      const av = a[query.sort_by];
      const bv = b[query.sort_by];
      if (typeof av === 'string' && typeof bv === 'string') {
        return av.localeCompare(bv) * dir;
      }
      return (Number(av) - Number(bv)) * dir;
    });

    const total = results.length;
    const items = results.slice(query.skip, query.skip + query.limit);

    return { items, total, skip: query.skip, limit: query.limit };
  }

  getById(id: number): Book | undefined {
    return this.books.get(id);
  }

  create(payload: BookCreateInput): Book {
    for (const existing of this.books.values()) {
      if (existing.isbn === payload.isbn) {
        throw new DuplicateIsbnError(`A book with ISBN '${payload.isbn}' already exists.`);
      }
    }
    const now = new Date().toISOString();
    const book: Book = {
      id: this.nextId++,
      ...payload,
      created_at: now,
      updated_at: now,
    };
    this.books.set(book.id, book);
    return book;
  }

  update(id: number, payload: BookUpdateInput): Book | undefined {
    const existing = this.books.get(id);
    if (!existing) {
      return undefined;
    }
    if (payload.isbn) {
      for (const other of this.books.values()) {
        if (other.id !== id && other.isbn === payload.isbn) {
          throw new DuplicateIsbnError(`Another book with ISBN '${payload.isbn}' already exists.`);
        }
      }
    }
    const updated: Book = {
      ...existing,
      ...payload,
      updated_at: new Date().toISOString(),
    };
    this.books.set(id, updated);
    return updated;
  }

  delete(id: number): boolean {
    return this.books.delete(id);
  }

  stats() {
    const all = Array.from(this.books.values());
    const totalTitles = all.length;
    const totalUnits = all.reduce((sum, b) => sum + b.stock, 0);
    const catalogValue = Math.round(all.reduce((sum, b) => sum + b.price * b.stock, 0) * 100) / 100;
    const outOfStock = all.filter((b) => b.stock === 0).length;
    const lowStock = all.filter((b) => b.stock > 0 && b.stock <= 5).length;

    const byGenre: Record<string, number> = {};
    for (const b of all) {
      byGenre[b.genre] = (byGenre[b.genre] ?? 0) + 1;
    }

    return {
      total_titles: totalTitles,
      total_units: totalUnits,
      catalog_value: catalogValue,
      out_of_stock: outOfStock,
      low_stock: lowStock,
      by_genre: byGenre,
    };
  }
}

export function buildOpenApiSpec(serverUrl = '') {
  return {
    openapi: '3.1.0',
    info: {
      title: 'BookStore REST API',
      version: '1.0.0',
      description:
        'Asynchronous CRUD REST API for managing a book catalog with strict schema validation, query filtering, and automatic OpenAPI documentation.',
    },
    servers: serverUrl ? [{ url: serverUrl }] : [{ url: '/' }],
    tags: [
      { name: 'Books', description: 'Book catalog CRUD operations and query filtering' },
      { name: 'System', description: 'Service health and catalog inventory statistics' },
    ],
    paths: {
      '/api/health': {
        get: {
          tags: ['System'],
          summary: 'Health Check',
          operationId: 'health_check',
          responses: {
            '200': {
              description: 'Successful Response',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      status: { type: 'string', example: 'ok' },
                      service: { type: 'string', example: 'bookstore-api' },
                      version: { type: 'string', example: '1.0.0' },
                      book_count: { type: 'integer', example: 8 },
                    },
                  },
                },
              },
            },
          },
        },
      },
      '/api/stats': {
        get: {
          tags: ['System'],
          summary: 'Catalog Inventory Statistics',
          operationId: 'get_stats',
          responses: {
            '200': {
              description: 'Successful Response',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/CatalogStats' },
                },
              },
            },
          },
        },
      },
      '/api/books': {
        get: {
          tags: ['Books'],
          summary: 'List & Filter Books',
          description: 'Retrieve a paginated, filtered, and sorted collection of books.',
          operationId: 'list_books',
          parameters: [
            { name: 'search', in: 'query', required: false, schema: { type: 'string', maxLength: 100 }, description: 'Search title, author, or ISBN' },
            { name: 'author', in: 'query', required: false, schema: { type: 'string', maxLength: 120 }, description: 'Filter by author substring' },
            { name: 'genre', in: 'query', required: false, schema: { $ref: '#/components/schemas/BookGenre' }, description: 'Filter by exact genre' },
            { name: 'min_price', in: 'query', required: false, schema: { type: 'number', minimum: 0 }, description: 'Minimum unit price' },
            { name: 'max_price', in: 'query', required: false, schema: { type: 'number', minimum: 0 }, description: 'Maximum unit price' },
            { name: 'in_stock', in: 'query', required: false, schema: { type: 'boolean' }, description: 'Filter by stock availability' },
            { name: 'sort_by', in: 'query', required: false, schema: { type: 'string', enum: ['id', 'title', 'price', 'published_year', 'stock', 'rating'], default: 'id' } },
            { name: 'order', in: 'query', required: false, schema: { type: 'string', enum: ['asc', 'desc'], default: 'asc' } },
            { name: 'skip', in: 'query', required: false, schema: { type: 'integer', minimum: 0, default: 0 } },
            { name: 'limit', in: 'query', required: false, schema: { type: 'integer', minimum: 1, maximum: 100, default: 50 } },
          ],
          responses: {
            '200': {
              description: 'Successful Response',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/BookListResponse' },
                },
              },
            },
            '422': {
              description: 'Validation Error',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/HTTPValidationError' },
                },
              },
            },
          },
        },
        post: {
          tags: ['Books'],
          summary: 'Create a Book',
          description: 'Validate and insert a new book into the catalog.',
          operationId: 'create_book',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/BookCreate' },
              },
            },
          },
          responses: {
            '201': {
              description: 'Book Created',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/BookResponse' },
                },
              },
            },
            '409': {
              description: 'Duplicate ISBN',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorMessage' },
                },
              },
            },
            '422': {
              description: 'Validation Error',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/HTTPValidationError' },
                },
              },
            },
          },
        },
      },
      '/api/books/{book_id}': {
        get: {
          tags: ['Books'],
          summary: 'Get Book by ID',
          operationId: 'get_book',
          parameters: [
            { name: 'book_id', in: 'path', required: true, schema: { type: 'integer', minimum: 1 }, description: 'Unique integer book ID' },
          ],
          responses: {
            '200': {
              description: 'Successful Response',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/BookResponse' },
                },
              },
            },
            '404': {
              description: 'Book Not Found',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorMessage' },
                },
              },
            },
            '422': {
              description: 'Validation Error',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/HTTPValidationError' },
                },
              },
            },
          },
        },
        put: {
          tags: ['Books'],
          summary: 'Update a Book',
          operationId: 'update_book',
          parameters: [
            { name: 'book_id', in: 'path', required: true, schema: { type: 'integer', minimum: 1 }, description: 'Unique integer book ID' },
          ],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/BookUpdate' },
              },
            },
          },
          responses: {
            '200': {
              description: 'Successful Response',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/BookResponse' },
                },
              },
            },
            '404': {
              description: 'Book Not Found',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorMessage' },
                },
              },
            },
            '409': {
              description: 'Duplicate ISBN',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorMessage' },
                },
              },
            },
            '422': {
              description: 'Validation Error',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/HTTPValidationError' },
                },
              },
            },
          },
        },
        delete: {
          tags: ['Books'],
          summary: 'Delete a Book',
          operationId: 'delete_book',
          parameters: [
            { name: 'book_id', in: 'path', required: true, schema: { type: 'integer', minimum: 1 }, description: 'Unique integer book ID' },
          ],
          responses: {
            '204': {
              description: 'No Content (Deleted)',
            },
            '404': {
              description: 'Book Not Found',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorMessage' },
                },
              },
            },
            '422': {
              description: 'Validation Error',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/HTTPValidationError' },
                },
              },
            },
          },
        },
      },
    },
    components: {
      schemas: {
        BookGenre: {
          type: 'string',
          enum: [...BOOK_GENRES],
        },
        BookCreate: {
          type: 'object',
          required: ['title', 'author', 'isbn', 'genre', 'published_year', 'price', 'stock', 'pages'],
          properties: {
            title: { type: 'string', minLength: 1, maxLength: 200 },
            author: { type: 'string', minLength: 1, maxLength: 120 },
            isbn: { type: 'string', description: '10 or 13-digit ISBN identifier' },
            genre: { $ref: '#/components/schemas/BookGenre' },
            published_year: { type: 'integer', minimum: 1450, maximum: 2027 },
            price: { type: 'number', exclusiveMinimum: 0, maximum: 10000 },
            stock: { type: 'integer', minimum: 0, maximum: 100000 },
            pages: { type: 'integer', minimum: 1, maximum: 20000 },
            rating: { type: 'number', minimum: 0, maximum: 5, default: 4.5 },
            description: { type: 'string', maxLength: 1000, default: '' },
          },
        },
        BookUpdate: {
          type: 'object',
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
        BookResponse: {
          type: 'object',
          required: ['id', 'title', 'author', 'isbn', 'genre', 'published_year', 'price', 'stock', 'pages', 'rating', 'description', 'created_at', 'updated_at'],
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
        CatalogStats: {
          type: 'object',
          properties: {
            total_titles: { type: 'integer' },
            total_units: { type: 'integer' },
            catalog_value: { type: 'number' },
            out_of_stock: { type: 'integer' },
            low_stock: { type: 'integer' },
            by_genre: { type: 'object', additionalProperties: { type: 'integer' } },
          },
        },
        ErrorMessage: {
          type: 'object',
          properties: { detail: { type: 'string' } },
        },
        ValidationError: {
          type: 'object',
          properties: {
            type: { type: 'string' },
            loc: { type: 'array', items: { type: 'string' } },
            msg: { type: 'string' },
            input: {},
          },
        },
        HTTPValidationError: {
          type: 'object',
          properties: {
            detail: { type: 'array', items: { $ref: '#/components/schemas/ValidationError' } },
          },
        },
      },
    },
  };
}
