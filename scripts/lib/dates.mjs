/** A time such as "2030-01-05 14:00 UTC". */
export const formatTime = (date) => `${date.toISOString().slice(0, 16).replace('T', ' ')} UTC`;
