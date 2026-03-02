'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Papa from 'papaparse';
import toast from 'react-hot-toast';
import { api } from '@/src/lib/api';
import { signIn, useSession } from 'next-auth/react';


function getISTDateTimeLocal(offsetMinutes = 5): string {
  const now = new Date(Date.now() + offsetMinutes * 60000);
  const ist = new Date(now.getTime() + 5.5 * 60 * 60000);
  return ist.toISOString().slice(0, 16);
}

function localToIST(dt: string): string {
  return `${dt}:00+05:30`;
}

type EmailChip = string;

export default function ComposePage() {
  const router = useRouter();
  const [chips, setChips] = useState<EmailChip[]>([]);
  const [chipInput, setChipInput] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [delay, setDelay] = useState(2000);
  const [hourlyLimit, setHourlyLimit] = useState(50);
  const [startTime, setStartTime] = useState(getISTDateTimeLocal(5));
  const [loading, setLoading] = useState(false);
  const [sendLaterOpen, setSendLaterOpen] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const { data } = useSession();
  console.log(data)
  const addChip = (email: string) => {
    const e = email.trim().toLowerCase();
    if (e && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && !chips.includes(e)) {
      setChips(c => [...c, e]);
      setChipInput('');
    }
  };

  const handleChipKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',' || e.key === ' ') {
      e.preventDefault();
      addChip(chipInput);
    } else if (e.key === 'Backspace' && !chipInput) {
      setChips(c => c.slice(0, -1));
    }
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    Papa.parse(file, {
      complete: (results) => {
        const emails: string[] = [];
        results.data.forEach((row: any) => {
          const values = Array.isArray(row) ? row : Object.values(row);
          values.forEach((v: any) => {
            if (typeof v === 'string' && v.includes('@')) emails.push(v.trim().toLowerCase());
          });
        });
        const unique = [...new Set(emails)].filter(e => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e));
        setChips(c => [...new Set([...c, ...unique])]);
        toast.success(`${unique.length} emails added`);
      },
      error: () => toast.error('Failed to parse file'),
    });
  };

  const handleSend = async (schedule = false) => {
    if (chips.length === 0) return toast.error('Add at least one recipient');
    if (!subject.trim()) return toast.error('Subject is required');
    if (!body.trim()) return toast.error('Body is required');

    setLoading(true);
    try {
      const res: any = await api.scheduleEmails({
        recipients: chips,
        subject,
        body,
        startTime: schedule ? localToIST(startTime) : new Date(Date.now() + 5000).toISOString(),
        delayBetweenEmails: delay,
        hourlyLimit,
      });
      toast.success(`${res.data?.scheduled} emails scheduled!`);
      router.push('/dashboard');
    } catch (e: any) {
      toast.error(e.message);
    } finally { setLoading(false); }
  };

  const tomorrow10 = (() => {
    const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(10, 0, 0, 0);
    return d;
  })();
  const tomorrow11 = (() => {
    const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(11, 0, 0, 0);
    return d;
  })();
  const tomorrow15 = (() => {
    const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(15, 0, 0, 0);
    return d;
  })();

  const setPreset = (date: Date) => {
    const ist = new Date(date.getTime() + 5.5 * 60 * 60000);
    setStartTime(ist.toISOString().slice(0, 16));
    setSendLaterOpen(false);
    setShowTimePicker(false);
    toast.success('Time set — click Send to schedule', {
      position: "top-center"
    });
  };

  const fmt = (d: Date) => d.toLocaleDateString('en-IN', { weekday: 'short', hour: 'numeric', minute: '2-digit', hour12: true });

  return (
    <div style={{ minHeight: '100vh', background: '#fff', display: 'flex', flexDirection: 'column' }}>

      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '14px 32px', borderBottom: '1px solid #e5e7eb',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <button
            onClick={() => router.back()}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#374151', display: 'flex', alignItems: 'center', gap: 4, fontSize: 14, fontWeight: 500 }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" />
            </svg>
          </button>
          <h1 style={{ fontSize: 18, fontWeight: 700, color: '#111827' }}>Compose New Email</h1>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            onClick={() => fileRef.current?.click()}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: chips.length > 0 ? '#16a34a' : '#9ca3af', position: 'relative', padding: 4 }}
            title="Upload CSV list"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
            </svg>
            {chips.length > 0 && (
              <span style={{
                position: 'absolute', top: -2, right: -2,
                width: 14, height: 14, borderRadius: '50%',
                background: '#16a34a', color: '#fff',
                fontSize: 9, fontWeight: 700,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>{chips.length}</span>
            )}
          </button>
          <input ref={fileRef} type="file" accept=".csv,.txt" style={{ display: 'none' }} onChange={handleFile} />

          <button style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', padding: 4 }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />
            </svg>
          </button>

          <div style={{ position: 'relative' }}>
            <div style={{ display: 'flex', border: '1.5px solid #16a34a', borderRadius: 50, overflow: 'hidden' }}>
              <button
                onClick={() => handleSend(true)}
                disabled={loading}
                style={{
                  padding: '8px 18px', background: '#fff', border: 'none',
                  color: '#16a34a', fontSize: 14, fontWeight: 600, cursor: 'pointer',
                }}
              >
                {loading ? 'Scheduling…' : sendLaterOpen ? 'Send Later' : 'Send'}
              </button>
              <button
                onClick={() => setSendLaterOpen(p => !p)}
                style={{
                  padding: '8px 10px', background: '#fff',
                  border: 'none', borderLeft: '1.5px solid #16a34a',
                  color: '#16a34a', cursor: 'pointer',
                }}
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </button>
            </div>

            {sendLaterOpen && (
              <>
                <div style={{ position: 'fixed', inset: 0, zIndex: 10 }} onClick={() => setSendLaterOpen(false)} />
                <div style={{
                  position: 'absolute', right: 0, top: 'calc(100% + 6px)',
                  width: 220, background: '#fff',
                  border: '1px solid #e5e7eb', borderRadius: 12,
                  boxShadow: '0 8px 24px rgba(0,0,0,0.1)',
                  zIndex: 20, overflow: 'hidden',
                }}>
                  <div style={{ padding: '12px 16px', borderBottom: '1px solid #f3f4f6' }}>
                    <p style={{ margin: '0 0 8px', fontSize: 12, color: '#9ca3af', fontWeight: 500 }}>Pick date & time</p>
                    <input
                      type="datetime-local"
                      value={startTime}
                      onChange={e => setStartTime(e.target.value)}
                      style={{ width: '100%', fontSize: 12, border: '1px solid #e5e7eb', borderRadius: 6, padding: '6px 8px', color: '#374151', outline: 'none' }}
                    />
                  </div>
                  <div style={{ padding: '8px 0' }}>
                    {[
                      { label: 'Tomorrow', sub: null, date: null },
                      { label: 'Tomorrow, 10:00 AM', sub: null, date: tomorrow10 },
                      { label: 'Tomorrow, 11:00 AM', sub: null, date: tomorrow11 },
                      { label: 'Tomorrow, 3:00 PM', sub: null, date: tomorrow15 },
                    ].map(({ label, date }) => (
                      <button
                        key={label}
                        onClick={() => date && setPreset(date)}
                        style={{
                          width: '100%', textAlign: 'left', padding: '9px 16px',
                          background: 'none', border: 'none', fontSize: 13,
                          color: '#374151', cursor: 'pointer',
                        }}
                        onMouseEnter={e => (e.currentTarget.style.background = '#f9fafb')}
                        onMouseLeave={e => (e.currentTarget.style.background = 'none')}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <div style={{ padding: '8px 16px 12px', borderTop: '1px solid #f3f4f6' }}>
                    <button
                      onClick={() => setSendLaterOpen(false)}
                      style={{ width: '100%', textAlign: 'center', padding: '8px', background: 'none', border: '1px solid #e5e7eb', borderRadius: 8, fontSize: 13, color: '#374151', cursor: 'pointer' }}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      <div style={{ flex: 1, maxWidth: 900, width: '100%', margin: '0 auto', padding: '0 32px' }}>

        <div style={{ display: 'flex', alignItems: 'center', gap: 24, padding: '16px 0', borderBottom: '1px solid #f3f4f6' }}>
          <span style={{ fontSize: 14, color: '#374151', width: 60, flexShrink: 0 }}>From</span>
          <div style={{
            display: 'flex', alignItems: 'center', gap: 8,
            padding: '6px 14px', background: '#f3f4f6', borderRadius: 50,
            fontSize: 14, color: '#374151',
          }}>
            {data?.user?.email}
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2">
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 24, padding: '12px 0', borderBottom: '1px solid #f3f4f6' }}>
          <span style={{ fontSize: 14, color: '#374151', width: 60, flexShrink: 0, paddingTop: 6 }}>To</span>
          <div style={{ flex: 1, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
            {chips.map(chip => (
              <span key={chip} style={{
                display: 'inline-flex', alignItems: 'center', gap: 6,
                padding: '4px 10px 4px 12px', borderRadius: 50,
                background: '#fff', border: '1.5px solid #16a34a',
                fontSize: 13, color: '#16a34a', fontWeight: 500,
              }}>
                {chip}
                <button
                  onClick={() => setChips(c => c.filter(x => x !== chip))}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#16a34a', fontSize: 14, lineHeight: 1, padding: 0 }}
                >×</button>
              </span>
            ))}
            <input
              value={chipInput}
              onChange={e => setChipInput(e.target.value)}
              onKeyDown={handleChipKeyDown}
              onBlur={() => addChip(chipInput)}
              placeholder={chips.length === 0 ? 'recipient@example.com' : ''}
              style={{ border: 'none', outline: 'none', fontSize: 14, color: '#374151', minWidth: 200, flex: 1 }}
            />
          </div>
          <button
            onClick={() => fileRef.current?.click()}
            style={{
              display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0,
              padding: '6px 14px', background: 'none',
              border: 'none', color: '#16a34a', fontSize: 13, fontWeight: 600, cursor: 'pointer',
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" />
            </svg>
            Upload List
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 24, padding: '14px 0', borderBottom: '1px solid #f3f4f6' }}>
          <span style={{ fontSize: 14, color: '#374151', width: 60, flexShrink: 0 }}>Subject</span>
          <input
            value={subject}
            onChange={e => setSubject(e.target.value)}
            placeholder="Subject"
            style={{ flex: 1, border: 'none', outline: 'none', fontSize: 14, color: '#374151' }}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 32, padding: '14px 0', borderBottom: '1px solid #f3f4f6' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 14, color: '#374151' }}>Delay between 2 emails</span>
            <input
              type="number"
              value={delay}
              onChange={e => setDelay(parseInt(e.target.value) || 2000)}
              style={{
                width: 72, padding: '6px 10px', border: '1px solid #e5e7eb',
                borderRadius: 8, fontSize: 13, color: '#374151', textAlign: 'center', outline: 'none',
              }}
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 14, color: '#374151' }}>Hourly Limit</span>
            <input
              type="number"
              value={hourlyLimit}
              onChange={e => setHourlyLimit(parseInt(e.target.value) || 50)}
              style={{
                width: 72, padding: '6px 10px', border: '1px solid #e5e7eb',
                borderRadius: 8, fontSize: 13, color: '#374151', textAlign: 'center', outline: 'none',
              }}
            />
          </div>
        </div>

        <div style={{ marginTop: 4 }}>
          <textarea
            value={body}
            onChange={e => setBody(e.target.value)}
            placeholder="Type Your Reply..."
            style={{
              width: '100%', minHeight: 300, border: 'none', outline: 'none',
              resize: 'none', fontSize: 14, color: '#374151',
              fontFamily: 'inherit', padding: '16px 0', lineHeight: 1.7,
            }}
          />

          <div style={{
            display: 'flex', alignItems: 'center', gap: 2,
            padding: '10px 0', borderTop: '1px solid #f3f4f6',
            flexWrap: 'wrap',
          }}>
            <ToolBtn title="Undo">↩</ToolBtn>
            <ToolBtn title="Redo">↪</ToolBtn>
            <Divider />
            <ToolBtn title="Font size">T<span style={{ fontSize: 8 }}>↕</span></ToolBtn>
            <Divider />
            <ToolBtn title="Bold"><b>B</b></ToolBtn>
            <ToolBtn title="Italic"><i>I</i></ToolBtn>
            <ToolBtn title="Underline"><u>U</u></ToolBtn>
            <Divider />
            <ToolBtn title="Align center">≡</ToolBtn>
            <ToolBtn title="Indent">⇕</ToolBtn>
            <Divider />
            <ToolBtn title="Numbered list">1≡</ToolBtn>
            <ToolBtn title="Bullet list">•≡</ToolBtn>
            <ToolBtn title="Increase indent">→≡</ToolBtn>
            <ToolBtn title="Decrease indent">←≡</ToolBtn>
            <Divider />
            <ToolBtn title="Quote">"</ToolBtn>
            <ToolBtn title="Code">{'</>'}</ToolBtn>
            <Divider />
            <ToolBtn title="Strike"><s>S</s></ToolBtn>
          </div>
        </div>
      </div>
    </div>
  );
}

function ToolBtn({ children, title }: { children: React.ReactNode; title: string }) {
  return (
    <button
      title={title}
      style={{
        width: 30, height: 30, display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'none', border: 'none', borderRadius: 6, cursor: 'pointer',
        color: '#6b7280', fontSize: 13, fontWeight: 500,
      }}
      onMouseEnter={e => (e.currentTarget.style.background = '#f3f4f6')}
      onMouseLeave={e => (e.currentTarget.style.background = 'none')}
    >
      {children}
    </button>
  );
}

function Divider() {
  return <div style={{ width: 1, height: 18, background: '#e5e7eb', margin: '0 4px' }} />;
}