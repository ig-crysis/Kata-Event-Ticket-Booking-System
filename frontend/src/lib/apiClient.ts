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

export function createApiClient(_options: ApiClientOptions): ApiClient {
  const notImplemented = () => Promise.reject(new Error('Not implemented'));
  return { get: notImplemented, post: notImplemented, put: notImplemented, delete: notImplemented };
}
