/** The only source of "now", so time-based rules can be tested with a fixed time. */
export interface Clock {
  now(): Date;
}
