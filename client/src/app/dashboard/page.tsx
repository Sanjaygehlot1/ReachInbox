'use client';

import { useState, useCallback, useEffect } from 'react';
import toast from 'react-hot-toast';
import EmailList from '@/src/components/dashboard/EmailList';
import { api } from '@/src/lib/api';
import { EmailJob, PaginatedResponse } from '@/src/types';

export default function ScheduledPage() {
  const [emails, setEmails] = useState<EmailJob[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getScheduled(1, 50) as PaginatedResponse<EmailJob>;
      setEmails(res.data);
    } catch { toast.error('Failed to load scheduled emails'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const cancel = async (id: string) => {
    try {
      await api.cancelEmail(id);
      toast.success('Email cancelled');
      load();
    } catch (e: any) { toast.error(e.message); }
  };

  return (
    <main style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <div style={{
        padding: '12px 24px', borderBottom: '1px solid #e5e7eb',
        display: 'flex', alignItems: 'center', gap: 12,
      }}>
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 10, background: '#f3f4f6', borderRadius: 50, padding: '8px 16px' }}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="2">
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <input placeholder="Search" style={{ background: 'none', border: 'none', outline: 'none', fontSize: 14, color: '#374151', flex: 1 }} />
        </div>
        <button onClick={load} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', padding: 6 }} title="Refresh">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>
          </svg>
        </button>
        <button style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', padding: 6 }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/>
          </svg>
        </button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto' }}>
        {loading ? <Skeleton /> : <EmailList emails={emails} type="scheduled" onCancel={cancel} />}
      </div>
    </main>
  );
}

function Skeleton() {
  return (
    <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 8 }}>
      {[...Array(6)].map((_, i) => (
        <div key={i} style={{ height: 48, borderRadius: 8, background: '#f3f4f6', animation: 'pulse 1.5s infinite', opacity: 1 - i * 0.12 }} />
      ))}
      <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:.5}}`}</style>
    </div>
  );
}