'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { signOut } from '@/app/actions';
import { RESOURCES, RESOURCE_KEYS } from '@/lib/resources';
import type { AdminUser } from '@/lib/types';

export default function Shell({
  user,
  frontendUrl,
  children,
}: {
  user: AdminUser | null;
  frontendUrl: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);

  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`));
  const link = (href: string, label: string) => (
    <Link key={href} href={href} aria-current={isActive(href) ? 'page' : undefined}>
      {label}
    </Link>
  );
  const initials = (user?.name || user?.email || '?').slice(0, 1).toUpperCase();

  return (
    <div className="shell" data-nav-open={open}>
      <aside className="sidebar" id="sidebar" aria-label="Main navigation">
        <Link href="/" className="brand">
          <span className="brand__mark" aria-hidden="true">GO</span>
          <span className="brand__text">
            GoBus Admin<small>Chicago charter bus</small>
          </span>
        </Link>
        <nav className="nav">
          {link('/', 'Dashboard')}
          {link('/quotes', 'Quotes')}
          {link('/messages', 'Messages')}
          <div className="nav__label">Content</div>
          {RESOURCE_KEYS.map((k) => link(`/${k}`, RESOURCES[k].label))}
          <div className="nav__label">Site</div>
          {link('/settings', 'Settings')}
          {(!user || user.role === 'owner') && link('/users', 'Users')}
        </nav>
      </aside>
      <button type="button" className="scrim" aria-label="Close menu" tabIndex={-1} onClick={() => setOpen(false)} />

      <div className="main">
        <header className="topbar">
          <div className="topbar__left">
            <button
              type="button"
              className="btn btn--ghost btn--icon menu-btn"
              aria-controls="sidebar"
              aria-expanded={open}
              onClick={() => setOpen((v) => !v)}
            >
              <span aria-hidden="true">☰</span>
              <span className="sr-only">Menu</span>
            </button>
            <a className="btn btn--sm" href={frontendUrl} target="_blank" rel="noopener noreferrer">
              View site ↗
            </a>
          </div>
          <div className="topbar__right">
            {user && (
              <div className="user">
                {user.picture ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={user.picture} alt="" referrerPolicy="no-referrer" width={30} height={30} />
                ) : (
                  <span className="avatar" aria-hidden="true">{initials}</span>
                )}
                <span className="user__meta">
                  {user.name || user.email}
                  <small>{user.role}</small>
                </span>
              </div>
            )}
            <form action={signOut}>
              <button className="btn btn--sm" type="submit">Sign out</button>
            </form>
          </div>
        </header>
        <main className="content" id="content">
          {children}
        </main>
      </div>
    </div>
  );
}
