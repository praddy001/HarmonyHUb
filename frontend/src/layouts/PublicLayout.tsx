import React, { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { HarmonyLogo } from '../components/HarmonyIllustrations';
import { useAuth } from '../hooks/useAuth';

export const PublicLayout: React.FC = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user } = useAuth();

  const navLinks = [
    { to: '/', label: 'Home' },
    { to: '/about', label: 'About UHV' },
    { to: '/how-it-works', label: 'How It Works' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-warmwhite text-forest-900">
      <header className="sticky top-0 z-40 border-b border-forest-100 bg-warmwhite/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-3">
            <HarmonyLogo className="h-9 w-9" />
            <div>
              <span className="block text-lg font-bold tracking-tight text-forest-900">HarmonyHub</span>
              <span className="hidden sm:block text-[11px] text-forest-500">
                Understand Yourself. Build Better Relationships. Live in Harmony.
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-7">
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `text-sm font-medium transition ${
                    isActive ? 'text-forest-700 font-semibold' : 'text-forest-600 hover:text-forest-900'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <Link
                to={user.role === 'admin' ? '/admin' : '/app/dashboard'}
                className="rounded-xl bg-forest-700 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-forest-800"
              >
                Open Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-xl px-4 py-2 text-sm font-semibold text-forest-700 transition hover:bg-forest-50"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="rounded-xl bg-forest-700 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-forest-800"
                >
                  Start Your Journey
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="rounded-xl p-2 text-forest-700 hover:bg-forest-50 md:hidden"
            aria-label="Toggle navigation menu"
          >
            {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        {menuOpen && (
          <div className="border-t border-forest-100 bg-white px-4 py-4 md:hidden">
            <div className="flex flex-col gap-3">
              {navLinks.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-forest-700 hover:bg-forest-50"
                >
                  {item.label}
                </Link>
              ))}
              <hr className="border-forest-100" />
              {user ? (
                <Link
                  to={user.role === 'admin' ? '/admin' : '/app/dashboard'}
                  onClick={() => setMenuOpen(false)}
                  className="rounded-xl bg-forest-700 px-4 py-2.5 text-center text-sm font-semibold text-white"
                >
                  Open Dashboard
                </Link>
              ) : (
                <div className="flex flex-col gap-2">
                  <Link
                    to="/login"
                    onClick={() => setMenuOpen(false)}
                    className="rounded-xl border border-forest-200 px-4 py-2 text-center text-sm font-semibold text-forest-700"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMenuOpen(false)}
                    className="rounded-xl bg-forest-700 px-4 py-2 text-center text-sm font-semibold text-white"
                  >
                    Start Your Journey
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-forest-100 bg-sand/60">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-3">
              <HarmonyLogo className="h-8 w-8" />
              <div>
                <p className="font-semibold text-forest-900">HarmonyHub</p>
                <p className="text-xs text-forest-600">
                  Universal Human Values &amp; Professional Ethics Educational Platform
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-6 text-sm text-forest-600">
              <Link to="/about" className="hover:text-forest-900">About</Link>
              <Link to="/how-it-works" className="hover:text-forest-900">How It Works</Link>
              <Link to="/register" className="hover:text-forest-900">Student Registration</Link>
              <Link to="/login" className="hover:text-forest-900">Sign In</Link>
            </div>
          </div>
          <p className="mt-6 border-t border-forest-200/60 pt-6 text-xs text-forest-500">
            Educational self-reflection platform for engineering students. Insights are for personal growth only—never moral grading or psychological diagnosis.
          </p>
        </div>
      </footer>
    </div>
  );
};
