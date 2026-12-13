import { ApiError, type FieldError } from './apiError';
import { watchRequest } from './slowRequests';

const RETRY_DELAY_MS = 2000;

interface ApiClientOptions {
  /** Address of the API, such as "http://localhost:4000/api". */
  baseUrl: string;
  getToken: () => string | null;
  /** Called with the refused token when the API says that it is no longer valid. */
  onSessionExpired: (token: string) => void;
}

type QueryValue = string | number | undefined;

export interface ApiClient {
  get<T>(path: string, query?: Record<string, QueryValue>): Promise<T>;
  post<T>(path: string, body?: object): Promise<T>;
  put<T>(path: string, body: object): Promise<T>;
  delete(path: string): Promise<void>;
}

/** The shape of every error of our API. Anything else comes from something in between. */
interface ErrorBody {
  error: { code: string; message: string; details?: FieldError[] };
}

function isErrorBody(body: unknown): body is ErrorBody {
  const error = (body as Partial<ErrorBody> | null)?.error;
  return typeof error?.code === 'string' && typeof error.message === 'string';
}

function toQueryString(query: Record<string, QueryValue>): string {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(query)) {
    if (value !== undefined && value !== '') params.set(name, String(value));
  }
  return params.size > 0 ? `?${params.toString()}` : '';
}

async function readAnswer(response: Response): Promise<unknown> {
  if (response.status === 204) return undefined;

  const body: unknown = await response.json().catch(() => undefined);
  if (response.ok && body !== undefined) return body;
  if (!response.ok && isErrorBody(body)) {
    const { code, message, details } = body.error;
    throw new ApiError(message, { status: response.status, code, details });
  }
  throw new ApiError('Something went wrong. Please try again.', {
    status: response.status,
    code: 'UNEXPECTED_RESPONSE',
  });
}

async function retry<T>(send: () => Promise<T>): Promise<T> {
  await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
  return send();
}

export function createApiClient(options: ApiClientOptions): ApiClient {
  const { baseUrl, getToken, onSessionExpired } = options;

  async function request<T>(method: string, path: string, body?: object): Promise<T> {
    const token = getToken();
    const headers = new Headers();
    if (token) headers.set('Authorization', `Bearer ${token}`);
    if (body) headers.set('Content-Type', 'application/json');

    const send = () =>
      fetch(baseUrl + path, { method, headers, body: body && JSON.stringify(body) });

    const stopWatching = watchRequest();
    try {
      // Only a GET may be repeated: a booking that got no answer may still have been made.
      const sending = method === 'GET' ? send().catch(() => retry(send)) : send();
      const response = await sending.catch(() => {
        throw new ApiError('The server cannot be reached. Check your connection and try again.', {
          status: 0,
          code: 'NETWORK_ERROR',
        });
      });
      return (await readAnswer(response)) as T;
    } catch (error) {
      // A wrong password is a 401 too, but with another code.
      const isRefused = error instanceof ApiError && error.code === 'UNAUTHORIZED';
      if (isRefused && token) onSessionExpired(token);
      throw error;
    } finally {
      stopWatching();
    }
  }

  return {
    get: (path, query = {}) => request('GET', path + toQueryString(query)),
    post: (path, body) => request('POST', path, body),
    put: (path, body) => request('PUT', path, body),
    delete: (path) => request('DELETE', path),
  };
}
