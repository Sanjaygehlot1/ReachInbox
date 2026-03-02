'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import EmailList from '@/src/components/dashboard/EmailList';
import { api } from '@/src/lib/api';
import { EmailJob, PaginatedResponse } from '@/src/types';

export default function SentPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [scheduled, setScheduled] = useState<EmailJob[]>([]);
  const [sent, setSent] = useState<EmailJob[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (status === 'unauthenticated') router.replace('/login');
  }, [status, router]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [s, d] = await Promise.all([
        api.getScheduled(1, 50) as Promise<PaginatedResponse<EmailJob>>,
        api.getSent(1, 50) as Promise<PaginatedResponse<EmailJob>>,
      ]);
      setScheduled(s.data);
      setSent(d.data);

    } catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  }, []);
  console.log(scheduled)
  console.log(sent)
  useEffect(() => { if (session) loadData(); }, [session, loadData]);

  if (status === 'loading') return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ width: 18, height: 18, border: '2px solid #16a34a', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin .7s linear infinite' }} />
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
  if (!session) return null;

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden', background: '#fff' }}>
      <main style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <div style={{
          padding: '12px 24px', borderBottom: '1px solid #e5e7eb',
          display: 'flex', alignItems: 'center', gap: 12,
        }}>
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 10, background: '#f3f4f6', borderRadius: 50, padding: '8px 16px' }}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="2">
              <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input placeholder="Search" style={{ background: 'none', border: 'none', outline: 'none', fontSize: 14, color: '#374151', flex: 1 }} />
          </div>
          <button onClick={loadData} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', padding: 6 }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="23 4 23 10 17 10" /><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
            </svg>
          </button>
        </div>
        <div style={{ flex: 1, overflowY: 'auto' }}>
          {loading ? (
            <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[...Array(5)].map((_, i) => (
                <div key={i} style={{ height: 48, borderRadius: 8, background: '#f3f4f6', animation: 'pulse 1.5s infinite' }} />
              ))}
              <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:.5}}`}</style>
            </div>
          ) : (
            <EmailList emails={sent} type="sent" />
          )}
        </div>
      </main>
    </div>
  );
}