import { useEffect, useRef } from 'react';
import { Outlet, useLocation, useNavigationType } from 'react-router';

import { Navbar } from './Navbar';
import { WakingBanner } from './WakingBanner';

/**
 * After going to another page, the focus moves to its content, so that screen readers announce it and the
 * keyboard continues there. A browser does this by itself only when it loads a whole page.
 */
function useFocusOnPageChange() {
  const { pathname } = useLocation();
  const navigationType = useNavigationType();
  const contentRef = useRef<HTMLElement>(null);
  const shownPath = useRef(pathname);

  useEffect(() => {
    if (shownPath.current === pathname) return;
    shownPath.current = pathname;
    contentRef.current?.focus({ preventScroll: true });
    // When going back or forward, the browser returns to the old position.
    if (navigationType !== 'POP') window.scrollTo(0, 0);
  }, [pathname, navigationType]);

  return contentRef;
}

/** The header and footer around every page. */
export function AppShell() {
  const contentRef = useFocusOnPageChange();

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
      <main ref={contentRef} id="content" tabIndex={-1} className="grow outline-none">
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
