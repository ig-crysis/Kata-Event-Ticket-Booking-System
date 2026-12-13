export interface FieldError {
  field: string;
  message: string;
}

interface ApiErrorOptions {
  status: number;
  code: string;
  details?: FieldError[];
}

/** A request that failed. The message can be shown to the user. */
export class ApiError extends Error {
  /** HTTP status, or 0 when there was no answer. */
  readonly status: number;
  readonly code: string;
  readonly details: FieldError[];

  constructor(message: string, { status, code, details = [] }: ApiErrorOptions) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

/** Whether the request may have worked all the same, because the API did not clearly refuse it. */
export function mayHaveWorked(error: unknown): boolean {
  if (!(error instanceof ApiError)) return false;
  return error.status === 0 || error.status >= 500 || error.code === 'UNEXPECTED_RESPONSE';
}

/** What went wrong, for the person. */
export function messageOf(error: unknown): string {
  return error instanceof ApiError ? error.message : 'Something went wrong. Please try again.';
}
