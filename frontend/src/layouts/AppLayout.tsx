import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Compass,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareHeart,
  NotebookPen,
  ShieldCheck,
  Sparkles,
  UserCog,
  X,
} from 'lucide-react';
import { HarmonyLogo } from '../components/HarmonyIllustrations';
import { useAuth } from '../hooks/useAuth';

export const AppLayout: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const studentNav = [
    { to: '/app/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/app/modules', label: 'UHV Modules', icon: BookOpen },
    { to: '/app/personality', label: 'Harmony Profile', icon: Compass },
    { to: '/app/scenarios', label: 'Ethical Simulator', icon: ShieldCheck },
    { to: '/app/reflections', label: 'Reflection Journal', icon: NotebookPen },
    { to: '/app/assistant', label: 'AI Reflection Guide', icon: MessageSquareHeart },
  ];

  const adminNav = [
    { to: '/admin', label: 'Faculty CMS & Analytics', icon: UserCog },
  ];

  const renderNavLinks = (onNavigate?: () => void) => (
    <div className="flex flex-col gap-1.5">
      <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-forest-400">
        Learning Workspace
      </p>
      {studentNav.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                isActive
                  ? 'bg-forest-700 text-white shadow-sm'
                  : 'text-forest-700 hover:bg-forest-50 hover:text-forest-900'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{item.label}</span>
          </NavLink>
        );
      })}

      {user?.role === 'admin' && (
        <>
          <p className="mt-5 px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-forest-400">
            Administration
          </p>
          {adminNav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onNavigate}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-tealcalm-600 text-white shadow-sm'
                      : 'text-tealcalm-700 hover:bg-tealcalm-50'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-warmwhite flex">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:w-72 lg:flex-col lg:fixed lg:inset-y-0 border-r border-forest-100 bg-white">
        <div className="flex h-16 items-center gap-3 border-b border-forest-100 px-5">
          <Link to="/" className="flex items-center gap-2.5">
            <HarmonyLogo className="h-8 w-8" />
            <span className="text-lg font-bold tracking-tight text-forest-900">HarmonyHub</span>
          </Link>
        </div>

        <div className="flex-1 overflow-y-auto px-3.5 py-5">{renderNavLinks()}</div>

        <div className="border-t border-forest-100 p-4">
          <div className="mb-3 flex items-center gap-3 rounded-xl bg-forest-50/70 p-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-forest-700 text-sm font-bold text-white">
              {user?.full_name?.charAt(0).toUpperCase() || 'U'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-forest-900">{user?.full_name}</p>
              <p className="truncate text-xs text-forest-500 capitalize">{user?.role}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-forest-200 px-3 py-2 text-sm font-medium text-forest-700 transition hover:bg-forest-50"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-forest-900/40 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-white shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-forest-100 px-5">
              <Link to="/" className="flex items-center gap-2.5" onClick={() => setSidebarOpen(false)}>
                <HarmonyLogo className="h-8 w-8" />
                <span className="text-lg font-bold text-forest-900">HarmonyHub</span>
              </Link>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="rounded-lg p-1.5 text-forest-600 hover:bg-forest-50"
                aria-label="Close sidebar"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-3.5 py-5">
              {renderNavLinks(() => setSidebarOpen(false))}
            </div>
            <div className="border-t border-forest-100 p-4">
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-forest-200 px-3 py-2 text-sm font-medium text-forest-700"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex flex-1 flex-col lg:pl-72">
        <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between border-b border-forest-100 bg-warmwhite/90 px-4 backdrop-blur-md sm:px-6 lg:hidden">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="rounded-xl p-2 text-forest-700 hover:bg-forest-50"
            aria-label="Open menu"
          >
            <Menu className="h-6 w-6" />
          </button>
          <div className="flex items-center gap-2">
            <HarmonyLogo className="h-7 w-7" />
            <span className="font-bold text-forest-900">HarmonyHub</span>
          </div>
          <Link
            to="/app/assistant"
            className="rounded-xl bg-tealcalm-50 p-2 text-tealcalm-700"
            aria-label="AI Assistant"
          >
            <Sparkles className="h-5 w-5" />
          </Link>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
          <div className="mx-auto max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};
