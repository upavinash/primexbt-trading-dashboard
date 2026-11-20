'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut } from 'next-auth/react';

interface NavItem {
  href: string;
  label: string;
  icon: string;
}

const navItems: NavItem[] = [
  { href: '/',           label: 'Overview',    icon: '◈' },
  { href: '/positions',  label: 'Positions',   icon: '⊞' },
  { href: '/orders',     label: 'Orders',      icon: '≡' },
  { href: '/history',    label: 'History',     icon: '⊡' },
  { href: '/analytics',  label: 'Analytics',   icon: '↗' },
  { href: '/journal',    label: 'Journal',     icon: '✎' },
  { href: '/settings',   label: 'Settings',    icon: '⚙' },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="sidebar">
      {/* Logo */}
      <div className="sidebar-logo">
        <div className="logo-icon">A</div>
        <div className="logo-text">
          <span className="logo-title">Avinash</span>
          <span className="logo-subtitle">Trading Dashboard</span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="sidebar-nav">
        <div className="nav-section-label">Navigation</div>
        {navItems.slice(0, 5).map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`nav-item ${pathname === item.href ? 'active' : ''}`}
          >
            <span className="nav-icon">{item.icon}</span>
            <span>{item.label}</span>
          </Link>
        ))}

        <div className="nav-section-label" style={{ marginTop: '0.5rem' }}>Tools</div>
        {navItems.slice(5).map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`nav-item ${pathname === item.href ? 'active' : ''}`}
          >
            <span className="nav-icon">{item.icon}</span>
            <span>{item.label}</span>
          </Link>
        ))}
      </nav>

      {/* Footer */}
      <div className="sidebar-footer">
        <button
          onClick={() => signOut({ callbackUrl: '/login' })}
          className="nav-item btn-ghost"
          style={{ width: '100%', justifyContent: 'flex-start', background: 'transparent', border: '1px solid transparent' }}
        >
          <span className="nav-icon">↩</span>
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
