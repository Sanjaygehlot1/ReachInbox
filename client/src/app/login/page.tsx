'use client';

import { signIn, useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function LoginPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (session) router.replace('/dashboard');
  }, [session, router]);

  if (status === 'loading') {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#fff' }}>
        <div style={{ width: 18, height: 18, border: '2px solid #16a34a', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: '#fff', padding: 24,
    }}>
      <div style={{
        width: '100%', maxWidth: 480,
        background: '#fff',
        border: '1px solid #e5e7eb',
        borderRadius: 16,
        padding: '48px 40px',
      }}>
        <h1 style={{ textAlign: 'center', fontSize: 32, fontWeight: 800, color: '#111827', marginBottom: 32, letterSpacing: '-0.5px' }}>
          Login
        </h1>

        <button
          onClick={() => signIn('google', { callbackUrl: '/dashboard' })}
          style={{
            width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
            padding: '14px 20px',
            background: '#f0fdf4',
            border: '1px solid #bbf7d0',
            borderRadius: 50,
            fontSize: 15, fontWeight: 500, color: '#111827', cursor: 'pointer',
            marginBottom: 24,
          }}
        >
          <GoogleIcon />
          Login with Google
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
          <div style={{ flex: 1, height: 1, background: '#e5e7eb' }} />
          <span style={{ fontSize: 13, color: '#9ca3af' }}>or sign up through email</span>
          <div style={{ flex: 1, height: 1, background: '#e5e7eb' }} />
        </div>

        <input
          type="email"
          placeholder="Email ID"
          style={{
            width: '100%', padding: '14px 16px',
            background: '#f3f4f6', border: '1px solid #f3f4f6',
            borderRadius: 12, fontSize: 14, color: '#111827',
            marginBottom: 12, display: 'block', outline: 'none',
          }}
        />

        <input
          type="password"
          placeholder="Password"
          style={{
            width: '100%', padding: '14px 16px',
            background: '#f3f4f6', border: '1px solid #f3f4f6',
            borderRadius: 12, fontSize: 14, color: '#111827',
            marginBottom: 20, display: 'block', outline: 'none',
          }}
        />

        <button
          onClick={() => signIn('google', { callbackUrl: '/dashboard' })}
          style={{
            width: '100%', padding: '14px',
            background: '#16a34a', color: '#fff',
            border: 'none', borderRadius: 50,
            fontSize: 15, fontWeight: 600, cursor: 'pointer',
          }}
        >
          Login
        </button>
      </div>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
    </svg>
  );
}