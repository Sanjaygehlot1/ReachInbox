const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.error || `Request failed: ${res.status}`);
  }

  return data;
}

export const api = {
  scheduleEmails: (body: object) =>
    request('/api/emails/schedule', { method: 'POST', body: JSON.stringify(body) }),

  getScheduled: (page = 1, limit = 20) =>
    request(`/api/emails/scheduled?page=${page}&limit=${limit}`),

  getSent: (page = 1, limit = 20) =>
    request(`/api/emails/sent?page=${page}&limit=${limit}`),

  getStats: () =>
    request('/api/emails/stats'),

  cancelEmail: (id: string) =>
    request(`/api/emails/${id}`, { method: 'DELETE' }),
};