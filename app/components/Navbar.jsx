'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/AuthContext';

export default function Navbar() {
  const { user, loading, logout } = useAuth();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  const links = [
    { href: '/dashboard', label: 'Dashboard', roles: ['super_admin', 'admin'] },
    { href: '/chits',     label: 'Chits',     roles: ['super_admin', 'admin'] },
    {
      href: '/members',
      label: 'Members',
      roles: ['super_admin', 'admin'],
      permission: 'manage_members',
    },
    { href: '/users',    label: 'Users',    roles: ['super_admin'] },
    { href: '/settings', label: 'Settings', roles: ['super_admin'] },
  ];

  const visibleLinks = user
    ? links.filter((link) => {
        if (!link.roles.includes(user.role)) return false;
        if (link.permission && user.role !== 'super_admin') {
          return Array.isArray(user.permissions) && user.permissions.includes(link.permission);
        }
        return true;
      })
    : [];

  const roleLabel = user?.role === 'super_admin' ? 'Super Admin' : 'Admin';

  function isActive(href) {
    return pathname === href || pathname.startsWith(href + '/');
  }

  return (
    <nav className="bg-white border-b border-slate-200 sticky top-0 z-40">
      {/* Main bar */}
      <div className="px-4 sm:px-6 h-14 flex items-center justify-between">

        {/* Logo — always visible */}
        <Link href={user ? '/dashboard' : '/'} className="text-lg font-bold text-teal-600 shrink-0">
          ChitFund
        </Link>

        {/* Desktop nav links — only when authenticated */}
        {user && (
          <div className="hidden md:flex items-center gap-1 ml-8">
            {visibleLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                  isActive(link.href)
                    ? 'bg-teal-50 text-teal-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </div>
        )}

        {/* Desktop right — only when authenticated */}
        {user && (
          <div className="hidden md:flex items-center gap-3 ml-auto">
            <span className="text-sm text-slate-700 font-medium">{user.name}</span>
            <span className="text-xs bg-teal-100 text-teal-700 px-2 py-0.5 rounded-full font-medium">
              {roleLabel}
            </span>
            <button
              onClick={logout}
              className="text-sm text-slate-500 hover:text-red-600 transition-colors ml-1"
            >
              Logout
            </button>
          </div>
        )}

        {/* Loading skeleton — shimmer in place of links */}
        {loading && (
          <div className="hidden md:flex items-center gap-3 ml-auto">
            <div className="h-3 w-24 bg-slate-200 rounded animate-pulse" />
            <div className="h-5 w-16 bg-slate-100 rounded-full animate-pulse" />
          </div>
        )}

        {/* Mobile hamburger — only when authenticated */}
        {user && (
          <button
            onClick={() => setMenuOpen((o) => !o)}
            className="md:hidden p-2 rounded-md text-slate-500 hover:bg-slate-100 transition-colors"
            aria-label="Toggle menu"
          >
            {menuOpen ? (
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            )}
          </button>
        )}
      </div>

      {/* Mobile dropdown */}
      {user && menuOpen && (
        <div className="md:hidden border-t border-slate-100 px-4 py-3 space-y-1 bg-white">
          {visibleLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMenuOpen(false)}
              className={`block px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
                isActive(link.href)
                  ? 'bg-teal-50 text-teal-700'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {link.label}
            </Link>
          ))}

          <div className="pt-3 mt-2 border-t border-slate-100 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-800">{user.name}</p>
              <span className="text-xs text-teal-700 font-medium">{roleLabel}</span>
            </div>
            <button
              onClick={() => { setMenuOpen(false); logout(); }}
              className="text-sm text-slate-500 hover:text-red-600 transition-colors"
            >
              Logout
            </button>
          </div>
        </div>
      )}
    </nav>
  );
}
