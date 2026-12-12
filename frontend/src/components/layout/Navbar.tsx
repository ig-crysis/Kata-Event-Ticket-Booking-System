import { Menu, X } from 'lucide-react';
import { Link, NavLink } from 'react-router';

import { useAuth } from '../../auth/authContext';
import { Logo } from './Logo';
import { useMenu } from './useMenu';
import { UserMenu } from './UserMenu';

const linkStyle =
  'flex min-h-11 items-center rounded-control px-3 font-semibold hover:bg-cobalt-deep aria-[current=page]:underline aria-[current=page]:decoration-marigold aria-[current=page]:decoration-3 aria-[current=page]:underline-offset-8';

export function Navbar() {
  const { user, isAdmin } = useAuth();
  const menu = useMenu<HTMLElement>();

  return (
    <header className="on-cobalt relative z-20 bg-cobalt text-white" {...menu.container}>
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 px-4 py-3 sm:px-6">
        <Link to="/" aria-label="Tearline, go to the events" data-testid="nav-logo">
          <Logo />
        </Link>
        <button
          {...menu.button}
          aria-label="Menu"
          data-testid="mobile-menu-button"
          className="ml-auto grid size-11 place-items-center rounded-control hover:bg-cobalt-deep md:hidden"
        >
          {menu.isOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </button>
        <nav
          id={menu.menuId}
          aria-label="Main"
          data-testid="main-nav"
          className={`${menu.isOpen ? 'grid' : 'hidden'} w-full gap-1 pt-3 md:flex md:w-auto md:grow md:pt-0`}
        >
          {user ? (
            <>
              <NavLink
                to="/"
                end
                className={linkStyle}
                onClick={menu.close}
                data-testid="nav-events"
              >
                Events
              </NavLink>
              <NavLink
                to="/bookings"
                className={linkStyle}
                onClick={menu.close}
                data-testid="nav-bookings"
              >
                My bookings
              </NavLink>
              {isAdmin && (
                <NavLink
                  to="/admin"
                  className={linkStyle}
                  onClick={menu.close}
                  data-testid="nav-admin"
                >
                  Admin
                </NavLink>
              )}
              <div className="md:ml-auto">
                <UserMenu user={user} />
              </div>
            </>
          ) : (
            <>
              <NavLink
                to="/login"
                className={`${linkStyle} md:ml-auto`}
                onClick={menu.close}
                data-testid="nav-login"
              >
                Log in
              </NavLink>
              <NavLink
                to="/register"
                className={linkStyle}
                onClick={menu.close}
                data-testid="nav-register"
              >
                Create account
              </NavLink>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
