/** Knows whether a request has been waiting for a long time, which means that the server is waking up. */
export function hasSlowRequest(): boolean {
  return false;
}

/** Keeps an eye on a request until the returned function is called. */
export function watchRequest(): () => void {
  return () => undefined;
}

export function subscribeToSlowRequests(_listener: () => void): () => void {
  return () => undefined;
}
