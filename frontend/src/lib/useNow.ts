import { useEffect, useState } from 'react';

const REFRESH_MS = 10_000;

/** The current time in milliseconds, at most 10 seconds old. */
export function useNow(): number {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), REFRESH_MS);
    return () => clearInterval(timer);
  }, []);

  return now;
}
