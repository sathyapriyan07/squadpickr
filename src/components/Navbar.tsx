import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { user, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `whitespace-nowrap shrink-0 px-2 py-1 text-sm font-bold uppercase tracking-wide border-b-[3px] transition-colors ${
      isActive
        ? 'border-black text-black bg-[#FFE500]'
        : 'border-transparent text-black hover:border-black'
    }`;

  const handleSignOut = async () => {
    await signOut();
    setMobileOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 bg-[#F4F0E6] border-b-[3px] border-black">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 md:gap-8">
        {/* Zone 1: Brand wordmark */}
        <Link
          to="/"
          className="font-display text-lg sm:text-xl uppercase tracking-tight text-black whitespace-nowrap shrink-0"
        >
          T20 SQUAD XI
        </Link>

        {/* Zone 2: Concise single-line nav links */}
        <nav className="hidden md:flex items-center gap-6" aria-label="Main navigation">
          <NavLink to="/" end className={navLinkClass}>
            Leagues
          </NavLink>
          <NavLink to="/players" className={navLinkClass}>
            Players
          </NavLink>
          <NavLink to="/build/IPL" className={navLinkClass}>
            Builder
          </NavLink>
          <NavLink to="/my-squads" className={navLinkClass}>
            My Squads
          </NavLink>
          <NavLink to="/admin" className={navLinkClass}>
            Admin
          </NavLink>
        </nav>

        {/* Zone 3: 1 Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          {user ? (
            <button
              type="button"
              onClick={handleSignOut}
              className="hidden md:inline-flex nb-btn-sm bg-white px-4 py-2 text-xs text-black whitespace-nowrap shrink-0"
            >
              Sign Out
            </button>
          ) : (
            <Link
              to="/auth"
              className="hidden md:inline-flex nb-btn-sm bg-[#FFE500] px-4 py-2 text-xs text-black whitespace-nowrap shrink-0"
            >
              Sign In
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden nb-btn-sm bg-white p-2"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t-[3px] border-black bg-[#F4F0E6] px-4 py-4 space-y-2">
          <Link
            to="/"
            onClick={() => setMobileOpen(false)}
            className="block nb-btn-sm bg-white px-4 py-2.5 text-sm text-black"
          >
            Leagues
          </Link>
          <Link
            to="/players"
            onClick={() => setMobileOpen(false)}
            className="block nb-btn-sm bg-white px-4 py-2.5 text-sm text-black"
          >
            Players
          </Link>
          <Link
            to="/build/IPL"
            onClick={() => setMobileOpen(false)}
            className="block nb-btn-sm bg-white px-4 py-2.5 text-sm text-black"
          >
            Squad Builder
          </Link>
          <Link
            to="/my-squads"
            onClick={() => setMobileOpen(false)}
            className="block nb-btn-sm bg-white px-4 py-2.5 text-sm text-black"
          >
            My Squads
          </Link>
          <Link
            to="/admin"
            onClick={() => setMobileOpen(false)}
            className="block nb-btn-sm bg-[#B6FF3B] px-4 py-2.5 text-sm text-black"
          >
            Admin Panel
          </Link>
          <div className="pt-2 border-t-[3px] border-black">
            {user ? (
              <button
                type="button"
                onClick={handleSignOut}
                className="w-full nb-btn bg-[#FF3EA5] px-4 py-2.5 text-xs text-black"
              >
                Sign Out ({user.email})
              </button>
            ) : (
              <Link
                to="/auth"
                onClick={() => setMobileOpen(false)}
                className="block text-center w-full nb-btn bg-[#FFE500] px-4 py-2.5 text-xs text-black"
              >
                Sign In / Sign Up
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
