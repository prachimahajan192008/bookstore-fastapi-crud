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

export interface NoteSummary {
  id: number;
  book_id: number;
  title: string;
  content: string;
  pinned: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserWithNotes {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  created_at: string;
  notes: NoteSummary[];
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

export interface DatabaseStatus {
  engine: string;
  database_file: string;
  foreign_keys_enabled: boolean;
  journal_mode: string;
  users_count: number;
  books_count: number;
  notes_count: number;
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

export interface BookPayload {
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
}

export interface BookListResponse {
  items: Book[];
  total: number;
  skip: number;
  limit: number;
}

export interface CatalogStats {
  total_titles: number;
  total_units: number;
  catalog_value: number;
  out_of_stock: number;
  low_stock: number;
  by_genre: Record<string, number>;
}

export interface ValidationErrorItem {
  type: string;
  loc: (string | number)[];
  msg: string;
  input: unknown;
}

export interface HTTPValidationError {
  detail: ValidationErrorItem[] | string;
}

export interface FastApiFile {
  name: string;
  content: string;
}

export type ActiveTab = 'catalog' | 'notes' | 'docs' | 'validation' | 'source';
