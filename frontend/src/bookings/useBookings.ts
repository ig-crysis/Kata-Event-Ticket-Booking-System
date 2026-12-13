import { useEffect, useState } from 'react';

import { api } from '../lib/api';
import { messageOf } from '../lib/apiError';
import type { Booking, MyBooking } from './booking';

interface Answer {
  bookings: MyBooking[] | null;
  /** Why the bookings could not be loaded. */
  error: string | null;
}

const LOADING: Answer = { bookings: null, error: null };

/** All bookings of the person who is logged in. */
export function useBookings() {
  const [answer, setAnswer] = useState(LOADING);
  const [attempt, setAttempt] = useState(1);

  useEffect(() => {
    let isNewest = true;
    api.get<MyBooking[]>('/bookings/me').then(
      (bookings) => {
        if (isNewest) setAnswer({ bookings, error: null });
      },
      (error: unknown) => {
        if (!isNewest) return;
        // Bookings that are already on the page are better than an error.
        setAnswer(({ bookings }) => ({ bookings, error: bookings ? null : messageOf(error) }));
      },
    );
    return () => {
      isNewest = false;
    };
  }, [attempt]);

  /** Loads the bookings again and keeps those on the page meanwhile. */
  const reload = () => setAttempt((count) => count + 1);

  return {
    ...answer,
    reload,
    retry: () => {
      setAnswer(LOADING);
      reload();
    },
    /** Shows the answer of the API to a cancellation. */
    markCancelled: (cancelled: Booking) =>
      setAnswer(({ bookings, error }) => ({
        bookings:
          bookings?.map((booking) =>
            booking.id === cancelled.id ? { ...booking, ...cancelled, canCancel: false } : booking,
          ) ?? null,
        error,
      })),
  };
}
