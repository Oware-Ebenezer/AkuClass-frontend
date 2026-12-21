export interface Pagination {
  page: number;
  page_size: number;
  total: number;
  total_pages: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination: Pagination;
}

export interface ApiErrorBody {
  success: false;
  error: { code: string; message: string; details?: FieldError[] };
}

// One entry of a validation or conflict error's `details` (docs/api-contract.md §4.5).
export interface FieldError {
  field: string | null;
  code: 'REQUIRED' | 'INVALID' | 'TOO_LONG' | 'OUT_OF_RANGE' | 'DUPLICATE' | 'NOT_FOUND';
  message: string;
}
