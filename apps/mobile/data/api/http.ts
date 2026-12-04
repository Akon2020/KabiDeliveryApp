import { AppError, type AppErrorCode } from '../errors';

/**
 * Client HTTP pour la future API Django (REST, /api/v1/).
 * Aucun backend n'est branché à ce jour : ce client n'est utilisé par aucun service.
 * Conventions proposées, à valider avec le développeur backend : docs/api-hypotheses.md.
 */

export interface HttpClientOptions {
  baseUrl: string;
  getAccessToken?: () => Promise<string | null> | string | null;
  fetchImpl?: typeof fetch;
}

export interface RequestOptions {
  query?: Record<string, string | number | boolean | undefined>;
  body?: unknown;
  idempotencyKey?: string;
  signal?: AbortSignal;
}

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };

export function toCamel(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(toCamel);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [
        k.replace(/_([a-z0-9])/g, (_, c: string) => c.toUpperCase()),
        toCamel(v),
      ]),
    );
  }
  return value;
}

export function toSnake(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(toSnake);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [
        k.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`),
        toSnake(v),
      ]),
    );
  }
  return value;
}

const CODE_BY_STATUS: Record<number, AppErrorCode> = {
  400: 'validation_error',
  401: 'unauthorized',
  403: 'forbidden',
  404: 'not_found',
  409: 'conflict',
  422: 'validation_error',
  429: 'rate_limited',
};

export function createHttpClient(options: HttpClientOptions) {
  const fetchImpl = options.fetchImpl ?? fetch;

  async function request<T>(method: string, path: string, opts: RequestOptions = {}): Promise<T> {
    const url = new URL(
      path.replace(/^\//, ''),
      options.baseUrl.endsWith('/') ? options.baseUrl : `${options.baseUrl}/`,
    );
    for (const [k, v] of Object.entries(opts.query ?? {})) {
      if (v !== undefined)
        url.searchParams.set(
          k.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`),
          String(v),
        );
    }
    const headers: Record<string, string> = { Accept: 'application/json' };
    const token = await options.getAccessToken?.();
    if (token) headers.Authorization = `Bearer ${token}`;
    if (opts.idempotencyKey) headers['Idempotency-Key'] = opts.idempotencyKey;
    let body: BodyInit | undefined;
    if (opts.body instanceof FormData) body = opts.body;
    else if (opts.body !== undefined) {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify(toSnake(opts.body));
    }

    let response: Response;
    try {
      response = await fetchImpl(url.toString(), { method, headers, body, signal: opts.signal });
    } catch {
      throw new AppError(
        'network_error',
        'Connexion impossible. Vérifiez votre réseau et réessayez.',
      );
    }

    const text = await response.text();
    const data = text ? (toCamel(JSON.parse(text) as Json) as Record<string, unknown>) : null;
    if (!response.ok) {
      const code = CODE_BY_STATUS[response.status] ?? 'unknown';
      const message = typeof data?.message === 'string' ? data.message : 'Une erreur est survenue.';
      const fieldErrors = (data?.fieldErrors ?? undefined) as Record<string, string[]> | undefined;
      throw new AppError(code, message, { status: response.status, fieldErrors });
    }
    return data as T;
  }

  return {
    get: <T>(path: string, opts?: RequestOptions) => request<T>('GET', path, opts),
    post: <T>(path: string, opts?: RequestOptions) => request<T>('POST', path, opts),
    patch: <T>(path: string, opts?: RequestOptions) => request<T>('PATCH', path, opts),
    delete: <T>(path: string, opts?: RequestOptions) => request<T>('DELETE', path, opts),
  };
}

export type HttpClient = ReturnType<typeof createHttpClient>;
