export type AppErrorCode =
  | 'validation_error'
  | 'not_found'
  | 'forbidden'
  | 'unauthorized'
  | 'conflict'
  | 'network_error'
  | 'rate_limited'
  | 'not_available'
  | 'unknown';

/** Format d'erreur unique, identique en mode mock et en mode API. */
export class AppError extends Error {
  readonly code: AppErrorCode;
  readonly status: number;
  readonly fieldErrors?: Record<string, string[]>;

  constructor(
    code: AppErrorCode,
    message: string,
    options: { status?: number; fieldErrors?: Record<string, string[]> } = {},
  ) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.status = options.status ?? STATUS_BY_CODE[code];
    this.fieldErrors = options.fieldErrors;
  }
}

const STATUS_BY_CODE: Record<AppErrorCode, number> = {
  validation_error: 400,
  unauthorized: 401,
  forbidden: 403,
  not_found: 404,
  conflict: 409,
  rate_limited: 429,
  network_error: 0,
  not_available: 503,
  unknown: 500,
};

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}

export function toAppError(error: unknown): AppError {
  if (isAppError(error)) return error;
  if (error instanceof Error) return new AppError('unknown', error.message);
  return new AppError('unknown', 'Une erreur inattendue est survenue.');
}

export const notFound = (what: string) => new AppError('not_found', `${what} introuvable.`);
export const conflict = (message: string) => new AppError('conflict', message);
export const forbidden = (message = 'Action non autorisée pour ce compte.') =>
  new AppError('forbidden', message);
