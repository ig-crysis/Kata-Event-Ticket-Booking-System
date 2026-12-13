import { useEffect, useState } from 'react';

import { api } from '../lib/api';
import { messageOf } from '../lib/apiError';
import type { MyBooking } from './booking';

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
        if (isNewest) setAnswer({ bookings: null, error: messageOf(error) });
      },
    );
    return () => {
      isNewest = false;
    };
  }, [attempt]);

  return {
    ...answer,
    retry: () => {
      setAnswer(LOADING);
      setAttempt((count) => count + 1);
    },
  };
}
