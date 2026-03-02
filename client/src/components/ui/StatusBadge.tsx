type Status = 'SCHEDULED' | 'SENDING' | 'SENT' | 'FAILED' | 'RATE_LIMITED'
            | 'scheduled' | 'sending' | 'sent' | 'failed' | 'rate_limited';

const config: Record<string, { label: string; color: string; bg: string }> = {
  SCHEDULED:    { label: 'Scheduled',    color: 'var(--accent)',   bg: 'var(--accent-bg)' },
  SENDING:      { label: 'Sending',      color: 'var(--warning)',  bg: 'var(--warning-bg)' },
  SENT:         { label: 'Sent',         color: 'var(--success)',  bg: 'var(--success-bg)' },
  FAILED:       { label: 'Failed',       color: 'var(--danger)',   bg: 'var(--danger-bg)' },
  RATE_LIMITED: { label: 'Rate Limited', color: 'var(--purple)',   bg: 'var(--purple-bg)' },
};

export default function StatusBadge({ status }: { status: Status }) {
  const key = status.toUpperCase();
  const c = config[key] || config.SCHEDULED;
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      padding: '3px 9px', borderRadius: 20,
      fontSize: 11, fontWeight: 600, letterSpacing: '0.2px',
      color: c.color, background: c.bg,
    }}>
      <span style={{ width: 5, height: 5, borderRadius: '50%', background: c.color, flexShrink: 0 }} />
      {c.label}
    </span>
  );
}