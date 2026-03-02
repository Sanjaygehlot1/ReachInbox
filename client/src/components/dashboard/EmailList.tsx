'use client';

import { format } from 'date-fns';
import { EmailJob } from '@/src/types';

interface Props {
  emails: EmailJob[];
  type: 'scheduled' | 'sent';
  onCancel?: (id: string) => void;
}
const STATUS_CONFIG: Record<
  'SENT' | 'FAILED' | 'SENDING' | 'RATE_LIMITED' | 'SCHEDULED',
  {
    label: string;
    bg: string;
    text: string;
    border: string;
  }
> = {
  SENT: {
    label: 'Sent',
    bg: '#dcfce7',
    text: '#15803d',
    border: '#bbf7d0',
  },
  FAILED: {
    label: 'Failed',
    bg: '#fee2e2',
    text: '#b91c1c',
    border: '#fecaca',
  },
  SENDING: {
    label: 'Sending',
    bg: '#fef3c7',
    text: '#b45309',
    border: '#fde68a',
  },
  RATE_LIMITED: {
    label: 'Rate Limit',
    bg: '#e0f2fe',
    text: '#0369a1',
    border: '#bae6fd',
  },
  SCHEDULED: {
    label: 'Scheduled',
    bg: '#e0f2fe',
    text: '#0369a1',
    border: '#bae6fd',
  },
};

export default function EmailList({ emails, type, onCancel }: Props) {
  

  if (!emails.length) {
    return (
      <div style={{ padding: '80px 24px', textAlign: 'center' }}>
        <div style={{
          width: 48, height: 48, borderRadius: 12, margin: '0 auto 14px',
          background: '#f3f4f6',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: '#9ca3af',
        }}>
          {type === 'scheduled' ? (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />
            </svg>
          ) : (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" />
            </svg>
          )}
        </div>
        <p style={{ fontWeight: 600, color: '#374151', marginBottom: 4 }}>
          No {type} emails
        </p>
        <p style={{ color: '#9ca3af', fontSize: 13 }}>
          {type === 'scheduled' ? 'Compose a new email to get started' : 'Sent emails will appear here'}
        </p>
      </div>
    );
  }

  return (
    <div>
      {emails.map((job, i) => {
        const status = job.status;

        const statusConfig = STATUS_CONFIG[job.status];
        const displayTime = job.sentAt;

        return (
          <div
            key={job.id}
            
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 16,
              padding: '16px 24px',
              borderBottom:
                i < emails.length - 1
                  ? '1px solid #f3f4f6'
                  : 'none',
              cursor: 'default',
              transition: 'background 0.15s ease',
            }}
            onMouseEnter={e =>
              (e.currentTarget.style.background = '#f9fafb')
            }
            onMouseLeave={e =>
              (e.currentTarget.style.background = '#fff')
            }
          >
            <span
              style={{
                fontSize: 13,
                color: '#374151',
                fontWeight: 500,
                width: 180,
                flexShrink: 0,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {job.recipientEmail}
            </span>

            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '4px 12px',
                borderRadius: 20,
                flexShrink: 0,
                background: statusConfig.bg,
                color: statusConfig.text,
                fontSize: 11,
                fontWeight: 600,
                border: `1px solid ${statusConfig.border}`,
              }}
              title={job.errorMessage || ''}
            >
              {statusConfig.label}
            </span>

            <div
              style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                minWidth: 0,
              }}
            >
              <span
                style={{
                  fontSize: 14,
                  fontWeight: 600,
                  color: '#111827',
                  flexShrink: 0,
                }}
              >
                {job.subject}
              </span>
              <span style={{ fontSize: 13, color: '#9ca3af' }}>—</span>
              <span
                style={{
                  fontSize: 13,
                  color: '#9ca3af',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {stripHtml(job.body)}
              </span>
            </div>

            <span
              style={{
                fontSize: 12,
                color: '#6b7280',
                flexShrink: 0,
                width: 160,
                textAlign: 'right',
              }}
            >
              {displayTime
                ? format(new Date(displayTime), 'MMM d, yyyy h:mm a')
                : '-'}
            </span>

            {type === 'scheduled' &&
              onCancel &&
              (status === 'SCHEDULED' ||
                status === 'SENDING') && (
                <button
                  onClick={() => onCancel(job.id)}
                  style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: '#dc2626',
                    fontSize: 12,
                    padding: '4px 8px',
                    borderRadius: 6,
                    marginLeft: 8,
                  }}
                  onMouseEnter={e =>
                  (e.currentTarget.style.background =
                    '#fef2f2')
                  }
                  onMouseLeave={e =>
                  (e.currentTarget.style.background =
                    'transparent')
                  }
                >
                  Cancel
                </button>
              )}
          </div>
        );
      })}
    </div>
  );
}

function getRecipientName(email: string): string {
  const local = email.split('@')[0];
  return local.charAt(0).toUpperCase() + local.slice(1).replace(/[._]/g, ' ');
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, '').slice(0, 80);
}