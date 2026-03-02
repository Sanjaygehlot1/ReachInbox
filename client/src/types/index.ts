export interface EmailJob {
  id: string;
  bullJobId?: string;
  senderEmail: string;
  recipientEmail: string;
  subject: string;
  body: string;
  scheduledAt: string;
  sentAt?: string;
  status: 'SCHEDULED' | 'SENDING' | 'SENT' | 'FAILED' | 'RATE_LIMITED';
  errorMessage?: string;
  retryCount: number;
  createdAt: string;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  total: number;
  page: number;
  limit: number;
}

export interface StatsResponse {
  success: boolean;
  data: {
    db: Record<string, number>;
    queue: {
      active: number;
      delayed: number;
      completed: number;
      failed: number;
      waiting: number;
    };
    rateLimit: {
      global: number;
      maxGlobal: number;
      maxPerSender: number;
    };
    senders: Array<{ id: string; email: string; displayName?: string }>;
  };
}

export interface ScheduleFormData {
  subject: string;
  body: string;
  recipients: string[];
  startTime: string;
  delayBetweenEmails: number;
  hourlyLimit?: number;
  senderEmail?: string;
}