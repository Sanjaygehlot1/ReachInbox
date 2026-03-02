'use client';

import { useSession, signOut } from 'next-auth/react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';

interface Props {
  scheduledCount: number;
  sentCount: number;
}

export default function Sidebar({ scheduledCount, sentCount }: Props) {
  const { data: session } = useSession();
  const pathname = usePathname();
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const isScheduled = pathname === '/dashboard' || pathname === '/dashboard/scheduled';
  const isSent = pathname === '/dashboard/sent';

  return (
    <aside style={{
      width: 260, flexShrink: 0,
      background: '#fff',
      borderRight: '1px solid #e5e7eb',
      display: 'flex', flexDirection: 'column',
      height: '100vh', position: 'sticky', top: 0,
    }}>
      <div style={{ padding: '20px 20px 16px', borderBottom: '1px solid #e5e7eb' }}>
        <div style={{
          fontFamily: 'monospace', fontWeight: 900, fontSize: 24,
          letterSpacing: '-1px', color: '#111827',
          display: 'inline-block',
          border: '3px solid #111827',
          padding: '2px 6px',
          lineHeight: 1,
        }}>
          ONB
        </div>
      </div>

      <div style={{ padding: '12px 16px', borderBottom: '1px solid #e5e7eb' }}>
        <div style={{ position: 'relative' }}>
          <button
            onClick={() => setUserMenuOpen(p => !p)}
            style={{
              width: '100%', display: 'flex', alignItems: 'center', gap: 10,
              padding: '8px 10px', borderRadius: 10,
              background: 'transparent', border: 'none', cursor: 'pointer',
              textAlign: 'left',
            }}
            onMouseEnter={e => (e.currentTarget.style.background = '#f3f4f6')}
            onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
          >
            {session?.user?.image ? (
              <Image src={session.user.image} alt="" width={34} height={34} style={{ borderRadius: '50%' }} />
            ) : (
              <div style={{
                width: 34, height: 34, borderRadius: '50%',
                background: '#16a34a', color: '#fff',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 14, fontWeight: 600, flexShrink: 0,
              }}>
                {session?.user?.name?.[0] ?? 'U'}
              </div>
            )}
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: '#111827', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {session?.user?.name ?? 'User'}
              </p>
              <p style={{ margin: 0, fontSize: 11, color: '#6b7280', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {session?.user?.email ?? ''}
              </p>
            </div>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="2">
              <polyline points="6 9 12 15 18 9"/>
            </svg>
          </button>

          {userMenuOpen && (
            <>
              <div style={{ position: 'fixed', inset: 0, zIndex: 10 }} onClick={() => setUserMenuOpen(false)} />
              <div style={{
                position: 'absolute', left: 0, top: 'calc(100% + 4px)', right: 0,
                background: '#fff', border: '1px solid #e5e7eb', borderRadius: 10,
                boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                zIndex: 20, overflow: 'hidden',
              }}>
                <button
                  onClick={() => signOut({ callbackUrl: '/login' })}
                  style={{
                    width: '100%', padding: '10px 14px', background: 'transparent',
                    border: 'none', textAlign: 'left', color: '#dc2626',
                    fontSize: 13, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8,
                  }}
                  onMouseEnter={e => (e.currentTarget.style.background = '#fef2f2')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                    <polyline points="16 17 21 12 16 7"/>
                    <line x1="21" y1="12" x2="9" y2="12"/>
                  </svg>
                  Sign out
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      <div style={{ padding: '16px' }}>
        <Link href="/compose" style={{
          display: 'block', width: '100%',
          padding: '10px', textAlign: 'center',
          border: '1.5px solid #16a34a', borderRadius: 50,
          color: '#16a34a', fontSize: 14, fontWeight: 600,
          textDecoration: 'none', background: '#fff',
        }}>
          Compose
        </Link>
      </div>

      <nav style={{ padding: '0 12px', flex: 1 }}>
        <p style={{ fontSize: 11, fontWeight: 600, color: '#9ca3af', letterSpacing: '0.8px', padding: '8px 8px 6px', textTransform: 'uppercase' }}>
          Core
        </p>

        <NavItem
          href="/dashboard"
          active={isScheduled}
          icon={
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
            </svg>
          }
          label="Scheduled"
          count={scheduledCount}
        />

        <NavItem
          href="/dashboard/sent"
          active={isSent}
          icon={
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="22" y1="2" x2="11" y2="13"/>
              <polygon points="22 2 15 22 11 13 2 9 22 2"/>
            </svg>
          }
          label="Sent"
          count={sentCount}
        />
      </nav>
    </aside>
  );
}

function NavItem({ href, active, icon, label, count }: {
  href: string; active: boolean;
  icon: React.ReactNode; label: string; count: number;
}) {
  return (
    <Link href={href} style={{
      display: 'flex', alignItems: 'center', gap: 10,
      padding: '9px 10px', borderRadius: 8, marginBottom: 2,
      background: active ? '#f0fdf4' : 'transparent',
      color: active ? '#16a34a' : '#374151',
      textDecoration: 'none', fontWeight: active ? 600 : 400,
      fontSize: 14,
    }}>
      {icon}
      <span style={{ flex: 1 }}>{label}</span>
      <span style={{
        fontSize: 12, fontWeight: 500,
        color: active ? '#16a34a' : '#9ca3af',
      }}>
        {count}
      </span>
    </Link>
  );
}