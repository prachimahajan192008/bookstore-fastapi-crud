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

export type ActiveTab = 'catalog' | 'docs' | 'validation' | 'source';
