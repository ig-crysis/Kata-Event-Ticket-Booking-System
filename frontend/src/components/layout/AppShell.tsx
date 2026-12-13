import { Outlet } from 'react-router';

import { Navbar } from './Navbar';
import { WakingBanner } from './WakingBanner';

/** The header and footer around every page. */
export function AppShell() {
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#content"
        className="sr-only z-30 rounded-control bg-marigold px-4 py-2 font-bold focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      <Navbar />
      <WakingBanner />
      <main id="content" tabIndex={-1} className="grow outline-none">
        <Outlet />
      </main>
      <footer data-testid="footer" className="bg-ink text-white">
        <p className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
          Tearline is a practice project. Its events and tickets are not real.
        </p>
      </footer>
    </div>
  );
}
