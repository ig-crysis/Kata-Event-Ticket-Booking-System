import { ChevronDown, LogOut } from 'lucide-react';
import { flushSync } from 'react-dom';
import { useNavigate } from 'react-router';

import { useAuth } from '../../auth/authContext';
import type { User } from '../../auth/session';
import { useMenu } from './useMenu';

export function UserMenu({ user }: { user: User }) {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const menu = useMenu<HTMLDivElement>();

  const logOut = () => {
    // The route guard reacts first and remembers the current page, as it does for an expired session.
    // Opening the login page again forgets it, because the next person may be somebody else.
    flushSync(logout);
    void navigate('/login', { replace: true });
  };

  return (
    <div className="relative" {...menu.container}>
      <button
        {...menu.button}
        data-testid="user-menu-button"
        className="flex min-h-11 w-full items-center gap-2 rounded-control px-3 font-semibold hover:bg-cobalt-deep"
      >
        <span className="truncate md:max-w-40">{user.name}</span>
        <ChevronDown
          aria-hidden="true"
          className={`size-5 shrink-0 transition-transform ${menu.isOpen ? 'rotate-180' : ''}`}
        />
      </button>
      {menu.isOpen && (
        <div
          id={menu.menuId}
          data-testid="user-menu"
          className="z-30 mt-1 rounded-sheet bg-sheet p-2 text-ink md:absolute md:right-0 md:min-w-60 md:shadow-float"
        >
          <p className="px-3 py-2 text-sm wrap-anywhere text-ink-soft">{user.email}</p>
          <button
            type="button"
            data-testid="logout-button"
            className="flex min-h-11 w-full items-center gap-2 rounded-control px-3 font-semibold outline-offset-0 hover:bg-paper focus-visible:outline-cobalt!"
            onClick={logOut}
          >
            <LogOut aria-hidden="true" className="size-5" />
            Log out
          </button>
        </div>
      )}
    </div>
  );
}
