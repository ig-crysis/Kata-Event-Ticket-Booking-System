import type { FormErrors } from '../forms/useForm';

/** What the person typed or chose. An empty text means that the filter is not used. */
export interface EventFilters {
  q: string;
  category: string;
  venue: string;
  /** Days such as "2030-01-31", in the time zone of the person. */
  from: string;
  to: string;
  minPrice: string;
  maxPrice: string;
}

export const NO_FILTERS: EventFilters = {
  q: '',
  category: '',
  venue: '',
  from: '',
  to: '',
  minPrice: '',
  maxPrice: '',
};

export function checkFilters(_filters: EventFilters): FormErrors<EventFilters> {
  throw new Error('Not implemented');
}

export function readFilters(_params: URLSearchParams): EventFilters {
  throw new Error('Not implemented');
}

export function writeFilters(_params: URLSearchParams, _filters: EventFilters): URLSearchParams {
  throw new Error('Not implemented');
}

export function toSearchQuery(_filters: EventFilters): Record<string, string> {
  throw new Error('Not implemented');
}

export function countFilters(_filters: EventFilters): number {
  throw new Error('Not implemented');
}
