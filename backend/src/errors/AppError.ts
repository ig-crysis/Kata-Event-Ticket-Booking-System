export interface AppErrorOptions {
  code?: string;
  details?: unknown[];
}

// Stubs: status codes and error codes are not implemented yet.
export class AppError extends Error {
  constructor(message: string, _options: AppErrorOptions = {}) {
    super(message);
  }
}

export class ValidationError extends AppError {}
export class UnauthorizedError extends AppError {}
export class ForbiddenError extends AppError {}
export class NotFoundError extends AppError {}
export class ConflictError extends AppError {}
