const CURRENCY = 'INR';

/** A date and time in the language and time zone of the person. */
export function formatDateTime(isoDate: string): string {
  return new Intl.DateTimeFormat(navigator.language, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
    .format(new Date(isoDate))
    .replace(/\s(?=[ap]m\b)/i, '\u00a0'); // Keeps "8:00 PM" on one line.
}

export function formatPrice(price: number): string {
  if (price === 0) return 'Free';
  return new Intl.NumberFormat(navigator.language, {
    style: 'currency',
    currency: CURRENCY,
    currencyDisplay: 'narrowSymbol',
    minimumFractionDigits: Number.isInteger(price) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(price);
}

export function ticketCount(tickets: number): string {
  return tickets === 1 ? '1 ticket' : `${tickets} tickets`;
}

export function eventCount(events: number): string {
  return events === 1 ? '1 event' : `${events} events`;
}

export function seatCount(seats: number): string {
  return seats === 1 ? '1 seat' : `${seats} seats`;
}
