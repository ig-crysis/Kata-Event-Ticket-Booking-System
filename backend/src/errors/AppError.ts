export interface AppErrorOptions {
  code?: string;
  details?: unknown[];
}

/** An expected failure that the API reports to the client. */
export class AppError extends Error {
  readonly details?: unknown[];
  readonly code: string;

  constructor(
    message: string,
    readonly statusCode: number,
    defaultCode: string,
    { code = defaultCode, details }: AppErrorOptions = {},
  ) {
    super(message);
    this.code = code;
    this.details = details;
  }
}

export class ValidationError extends AppError {
  constructor(message: string, options?: AppErrorOptions) {
    super(message, 400, 'VALIDATION_ERROR', options);
  }
}

export interface InvalidField {
  field: string;
  message: string;
}

export class InvalidFieldsError extends ValidationError {
  constructor(fields: InvalidField[]) {
    super('Some fields are not valid', { details: fields });
  }
}

export class UnauthorizedError extends AppError {
  constructor(message: string, options?: AppErrorOptions) {
    super(message, 401, 'UNAUTHORIZED', options);
  }
}

export class ForbiddenError extends AppError {
  constructor(message: string, options?: AppErrorOptions) {
    super(message, 403, 'FORBIDDEN', options);
  }
}

export class NotFoundError extends AppError {
  constructor(message: string, options?: AppErrorOptions) {
    super(message, 404, 'NOT_FOUND', options);
  }
}

export class ConflictError extends AppError {
  constructor(message: string, options?: AppErrorOptions) {
    super(message, 409, 'CONFLICT', options);
  }
}
