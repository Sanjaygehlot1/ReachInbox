import type { Metadata } from 'next';
import { Toaster } from 'react-hot-toast';
import SessionProvider from '@/src/components/SessionProvider';
import './globals.css';

export const metadata: Metadata = {
  title: 'ReachInbox — Email Scheduler',
  description: 'Production-grade email scheduling dashboard',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <SessionProvider>
          {children}
          <Toaster
            position="top-right"
            toastOptions={{
              style: {
                background: '#fff',
                color: '#111827',
                border: '1px solid #e5e7eb',
                borderRadius: '10px',
                fontSize: '13px',
                boxShadow: '0 4px 6px rgba(0,0,0,0.07)',
              },
            }}
          />
        </SessionProvider>
      </body>
    </html>
  );
}