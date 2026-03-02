'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import Sidebar from '@/src/components/dashboard/SideBar';
import { api } from '@/src/lib/api';
import { PaginatedResponse, EmailJob } from '@/src/types';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [scheduledTotal, setScheduledTotal] = useState(0);
  const [sentTotal, setSentTotal] = useState(0);

  useEffect(() => {
    if (status === 'unauthenticated') router.replace('/login');
  }, [status, router]);

  const loadCounts = useCallback(async () => {
    try {
      const [s, d] = await Promise.all([
        api.getScheduled(1, 1) as Promise<PaginatedResponse<EmailJob>>,
        api.getSent(1, 1) as Promise<PaginatedResponse<EmailJob>>,
      ]);
      setScheduledTotal(s.total);
      setSentTotal(d.total);
    } catch {}
  }, []);

  useEffect(() => {
    if (session) loadCounts();
  }, [session, loadCounts]);

  if (status === 'loading') {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ width: 20, height: 20, border: '2px solid #16a34a', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </div>
    );
  }

  if (!session) return null;

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden', background: '#fff' }}>
      <Sidebar scheduledCount={scheduledTotal} sentCount={sentTotal} />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {children}
      </div>
    </div>
  );
}