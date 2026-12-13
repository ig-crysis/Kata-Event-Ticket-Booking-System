const SLOW_AFTER_MS = 3000;

const listeners = new Set<() => void>();
let slowRequests = 0;

function changeBy(difference: number): void {
  slowRequests += difference;
  listeners.forEach((listener) => listener());
}

/** Whether a request has been waiting for a long time, which means that the server is waking up. */
export function hasSlowRequest(): boolean {
  return slowRequests > 0;
}

/** Keeps an eye on a request until the returned function is called. */
export function watchRequest(): () => void {
  let isSlow = false;
  const timer = setTimeout(() => {
    isSlow = true;
    changeBy(1);
  }, SLOW_AFTER_MS);

  return () => {
    clearTimeout(timer);
    if (isSlow) changeBy(-1);
  };
}

export function subscribeToSlowRequests(listener: () => void): () => void {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}
