import { EmailJob as PrismaEmailJob, Sender as PrismaSender } from '@prisma/client';

export type EmailJob = PrismaEmailJob;
export type Sender = PrismaSender;

export interface EmailJobPayload {
  emailJobId: string;
  senderEmail: string;
  recipientEmail: string;
  subject: string;
  body: string;
  idempotencyKey: string;
}

export interface ScheduleEmailRequest {
  recipients: string[];
  subject: string;
  body: string;
  startTime: string;
  delayBetweenEmails: number;
  hourlyLimit?: number;
  senderEmail?: string;
}

export interface BulkScheduleResult {
  scheduled: number;
  jobs: Array<{ recipient: string; jobId: string; scheduledAt: string }>;
}