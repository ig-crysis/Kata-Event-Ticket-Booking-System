import { useSyncExternalStore } from 'react';

import { hasSlowRequest, subscribeToSlowRequests } from '../../lib/slowRequests';
import { Spinner } from '../ui/Spinner';

/** Explains a long wait: the free server sleeps when nobody uses it. */
export function WakingBanner() {
  const isWaking = useSyncExternalStore(subscribeToSlowRequests, hasSlowRequest);

  // The region is always there, because screen readers only announce changes inside an existing one.
  return (
    <div role="status">
      {isWaking && (
        <div data-testid="waking-banner" className="bg-marigold">
          <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3 sm:px-6">
            <Spinner className="shrink-0" />
            <p>
              <strong>Waking up the server…</strong> It runs on a free plan and sleeps when nobody
              uses it. This can take about a minute.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
