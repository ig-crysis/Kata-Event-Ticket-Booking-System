import { useEffect, useState } from 'react';

const REFRESH_MS = 10_000;

/** The current time in milliseconds: at most 10 seconds old, and exact at the given moments. */
export function useNow(moments: number[] = []): number {
  const [now, setNow] = useState(() => Date.now());
  const next = Math.min(...moments.filter((moment) => moment > now));

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), REFRESH_MS);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    // Later moments wait for the next refresh, because a timer cannot be longer than 24 days.
    if (next - now > REFRESH_MS) return;
    // A timer can be a little early, so the moment itself counts as reached.
    const timer = setTimeout(() => setNow(Math.max(Date.now(), next)), next - Date.now());
    return () => clearTimeout(timer);
  }, [now, next]);

  return now;
}
