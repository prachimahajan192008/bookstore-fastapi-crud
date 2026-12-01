import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { z } from 'zod';
import {
  BookCreateSchema,
  BookQuerySchema,
  BookUpdateSchema,
  ConflictError,
  ForeignKeyNotFoundError,
  NoteCreateSchema,
  NoteQuerySchema,
  NoteUpdateSchema,
  SqliteBookStoreRepository,
  UserCreateSchema,
  buildOpenApiSpec,
  formatZodToPydanticError,
} from './server/bookstore.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const positiveIdSchema = z.coerce
  .number({ error: 'Input should be a valid integer' })
  .int('Input should be a valid integer')
  .min(1, 'Input should be greater than or equal to 1');

async function startServer() {
  const app = express();
  const repo = new SqliteBookStoreRepository();

  app.use(express.json());

  app.use((err: unknown, _req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (err instanceof SyntaxError && 'body' in err) {
      res.status(422).json({
        detail: [
          {
            type: 'json_invalid',
            loc: ['body'],
            msg: 'JSON decode error: malformed JSON payload',
            input: null,
          },
        ],
      });
      return;
    }
    next(err);
  });

  // OpenAPI 3.1.0 JSON Specification
  app.get('/openapi.json', (req, res) => {
    const protocol = req.headers['x-forwarded-proto'] || req.protocol || 'http';
    const host = req.headers['x-forwarded-host'] || req.headers.host || `localhost:${PORT}`;
    res.json(buildOpenApiSpec(`${protocol}://${host}`));
  });

  // System endpoints
  app.get('/api/health', (_req, res) => {
    const info = repo.dbInfo();
    res.status(200).json({
      status: 'ok',
      service: 'bookstore-sqlite-api',
      version: '2.0.0',
      engine: info.engine,
      book_count: info.books_count,
      users_count: info.users_count,
      notes_count: info.notes_count,
    });
  });

  app.get('/api/db-info', (_req, res) => {
    res.status(200).json(repo.dbInfo());
  });

  app.get('/api/stats', (_req, res) => {
    res.status(200).json(repo.stats());
  });

  app.post('/api/reset', (_req, res) => {
    repo.reset();
    res.status(200).json({
      detail: 'SQLite database restored to seed dataset',
      ...repo.stats(),
      ...repo.dbInfo(),
    });
  });

  // FastAPI Python source files endpoint
  app.get('/api/fastapi-files', (_req, res) => {
    const dir = path.resolve(__dirname, 'bookstore_fastapi');
    if (!fs.existsSync(dir)) {
      res.status(404).json({ detail: 'FastAPI source directory not found' });
      return;
    }
    const order = [
      'database.py',
      'models.py',
      'schemas.py',
      'main.py',
      'seed.py',
      'test_main.py',
      'requirements.txt',
      'README.md',
    ];
    const entries = fs.readdirSync(dir).filter((f) => fs.statSync(path.join(dir, f)).isFile());
    entries.sort((a, b) => {
      const ia = order.indexOf(a);
      const ib = order.indexOf(b);
      if (ia === -1 && ib === -1) return a.localeCompare(b);
      if (ia === -1) return 1;
      if (ib === -1) return -1;
      return ia - ib;
    });

    const files = entries.map((name) => ({
      name,
      content: fs.readFileSync(path.join(dir, name), 'utf-8'),
    }));
    res.status(200).json({ files });
  });

  // --- Users Endpoints ---

  app.get('/api/users', (_req, res) => {
    res.status(200).json(repo.listUsers());
  });

  app.post('/api/users', (req, res) => {
    const parsed = UserCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(422).json(formatZodToPydanticError(parsed.error, 'body', req.body));
      return;
    }

    try {
      const user = repo.createUser(parsed.data);
      res.status(201).location(`/api/users/${user.id}`).json(user);
    } catch (err) {
      if (err instanceof ConflictError) {
        res.status(409).json({ detail: err.message });
        return;
      }
      throw err;
    }
  });

  app.get('/api/users/:id', (req, res) => {
    const parsedId = positiveIdSchema.safeParse(req.params.id);
    if (!parsedId.success) {
      res.status(422).json(formatZodToPydanticError(parsedId.error, 'path', { user_id: req.params.id }));
      return;
    }
    const user = repo.getUserById(parsedId.data);
    if (!user) {
      res.status(404).json({ detail: `User with id ${parsedId.data} not found` });
      return;
    }
    res.status(200).json(user);
  });

  // --- Books Endpoints ---

  app.get('/api/books', (req, res) => {
    const rawQuery: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(req.query)) {
      if (v !== '' && v !== undefined) {
        rawQuery[k] = v;
      }
    }

    const parsed = BookQuerySchema.safeParse(rawQuery);
    if (!parsed.success) {
      res.status(422).json(formatZodToPydanticError(parsed.error, 'query', rawQuery));
      return;
    }

    res.status(200).json(repo.listBooks(parsed.data));
  });

  app.post('/api/books', (req, res) => {
    const parsed = BookCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(422).json(formatZodToPydanticError(parsed.error, 'body', req.body));
      return;
    }

    try {
      const created = repo.createBook(parsed.data);
      res.status(201).location(`/api/books/${created.id}`).json(created);
    } catch (err) {
      if (err instanceof ConflictError) {
        res.status(409).json({ detail: err.message });
        return;
      }
      throw err;
    }
  });

  app.get('/api/books/:id', (req, res) => {
    const parsedId = positiveIdSchema.safeParse(req.params.id);
    if (!parsedId.success) {
      res.status(422).json(formatZodToPydanticError(parsedId.error, 'path', { book_id: req.params.id }));
      return;
    }

    const book = repo.getBookById(parsedId.data);
    if (!book) {
      res.status(404).json({ detail: `Book with id ${parsedId.data} not found` });
      return;
    }

    res.status(200).json(book);
  });

  app.put('/api/books/:id', (req, res) => {
    const parsedId = positiveIdSchema.safeParse(req.params.id);
    if (!parsedId.success) {
      res.status(422).json(formatZodToPydanticError(parsedId.error, 'path', { book_id: req.params.id }));
      return;
    }

    const parsedBody = BookUpdateSchema.safeParse(req.body);
    if (!parsedBody.success) {
      res.status(422).json(formatZodToPydanticError(parsedBody.error, 'body', req.body));
      return;
    }

    try {
      const updated = repo.updateBook(parsedId.data, parsedBody.data);
      if (!updated) {
        res.status(404).json({ detail: `Book with id ${parsedId.data} not found` });
        return;
      }
      res.status(200).json(updated);
    } catch (err) {
      if (err instanceof ConflictError) {
        res.status(409).json({ detail: err.message });
        return;
      }
      throw err;
    }
  });

  app.delete('/api/books/:id', (req, res) => {
    const parsedId = positiveIdSchema.safeParse(req.params.id);
    if (!parsedId.success) {
      res.status(422).json(formatZodToPydanticError(parsedId.error, 'path', { book_id: req.params.id }));
      return;
    }

    const deleted = repo.deleteBook(parsedId.data);
    if (!deleted) {
      res.status(404).json({ detail: `Book with id ${parsedId.data} not found` });
      return;
    }

    res.status(204).send();
  });

  // --- Relational Notes Endpoints ---

  app.get('/api/notes', (req, res) => {
    const rawQuery: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(req.query)) {
      if (v !== '' && v !== undefined) {
        rawQuery[k] = v;
      }
    }

    const parsed = NoteQuerySchema.safeParse(rawQuery);
    if (!parsed.success) {
      res.status(422).json(formatZodToPydanticError(parsed.error, 'query', rawQuery));
      return;
    }

    res.status(200).json(repo.listNotes(parsed.data));
  });

  app.post('/api/notes', (req, res) => {
    const parsed = NoteCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(422).json(formatZodToPydanticError(parsed.error, 'body', req.body));
      return;
    }

    try {
      const created = repo.createNote(parsed.data);
      res.status(201).location(`/api/notes/${created.id}`).json(created);
    } catch (err) {
      if (err instanceof ForeignKeyNotFoundError) {
        res.status(404).json({ detail: err.message });
        return;
      }
      throw err;
    }
  });

  app.put('/api/notes/:id', (req, res) => {
    const parsedId = positiveIdSchema.safeParse(req.params.id);
    if (!parsedId.success) {
      res.status(422).json(formatZodToPydanticError(parsedId.error, 'path', { note_id: req.params.id }));
      return;
    }

    const parsedBody = NoteUpdateSchema.safeParse(req.body);
    if (!parsedBody.success) {
      res.status(422).json(formatZodToPydanticError(parsedBody.error, 'body', req.body));
      return;
    }

    const updated = repo.updateNote(parsedId.data, parsedBody.data);
    if (!updated) {
      res.status(404).json({ detail: `Note with id ${parsedId.data} not found` });
      return;
    }

    res.status(200).json(updated);
  });

  app.delete('/api/notes/:id', (req, res) => {
    const parsedId = positiveIdSchema.safeParse(req.params.id);
    if (!parsedId.success) {
      res.status(422).json(formatZodToPydanticError(parsedId.error, 'path', { note_id: req.params.id }));
      return;
    }

    const deleted = repo.deleteNote(parsedId.data);
    if (!deleted) {
      res.status(404).json({ detail: `Note with id ${parsedId.data} not found` });
      return;
    }

    res.status(204).send();
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BookStore SQLite REST API & Workbench listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
