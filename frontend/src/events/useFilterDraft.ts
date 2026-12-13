import { startTransition, useEffect, useEffectEvent, useState } from 'react';

import { checkFilters, type EventFilters, NO_FILTERS } from './filters';

const TYPING_PAUSE_MS = 300;

type FilterName = keyof EventFilters;

/**
 * Keeps what the person is typing apart from the filters that are in use, and applies it after a short
 * pause. Limits that make no sense stay in the draft until they are corrected.
 */
export function useFilterDraft(filters: EventFilters, apply: (filters: EventFilters) => void) {
  const [draft, setDraft] = useState<Partial<EventFilters>>({});
  const values = { ...filters, ...draft };
  const errors = checkFilters(values);

  const isUsable = (name: FilterName) => {
    if (name === 'from' || name === 'to') return !errors.from && !errors.to;
    if (name === 'minPrice' || name === 'maxPrice') return !errors.minPrice && !errors.maxPrice;
    return true;
  };

  const applyDraft = () => {
    const names = (Object.keys(draft) as FilterName[]).filter(isUsable);
    if (names.length === 0) return;
    // One transition, so that a field never falls back to its old value for a moment.
    startTransition(() => {
      apply({ ...filters, ...Object.fromEntries(names.map((name) => [name, draft[name]])) });
      setDraft((current) => {
        const rest = { ...current };
        for (const name of names) delete rest[name];
        return rest;
      });
    });
  };

  const applyAfterPause = useEffectEvent(applyDraft);
  useEffect(() => {
    const timer = setTimeout(() => applyAfterPause(), TYPING_PAUSE_MS);
    return () => clearTimeout(timer);
  }, [draft]);

  return {
    values,
    errors,
    change: (name: FilterName, value: string) =>
      setDraft((current) => ({ ...current, [name]: value })),
    /** Does not wait for the pause. */
    applyNow: applyDraft,
    clear: () =>
      startTransition(() => {
        apply(NO_FILTERS);
        setDraft({});
      }),
  };
}
