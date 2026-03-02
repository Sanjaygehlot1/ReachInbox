import { v4 as uuidv4 } from 'uuid';
import crypto from 'crypto';
import { emailQueue } from '../config/queue';
import { prisma } from '../db/prisma';
import { EmailJobPayload, ScheduleEmailRequest, BulkScheduleResult } from '../types';
import { getDefaultSender } from './emailService';

export async function scheduleBulkEmails(req: ScheduleEmailRequest): Promise<BulkScheduleResult> {
  const sender = getDefaultSender();
  if (!sender) throw new Error('No email sender configured');

  const senderEmail = req.senderEmail ?? sender.email;
  const startTime = new Date(req.startTime);
  const now = Date.now();
  const results: BulkScheduleResult['jobs'] = [];

  for (let i = 0; i < req.recipients.length; i++) {
    const recipient = req.recipients[i];
    const scheduledAt = new Date(startTime.getTime() + i * req.delayBetweenEmails);
    const delay = Math.max(0, scheduledAt.getTime() - now);

    const idempotencyKey = crypto
      .createHash('sha256')
      .update(`${senderEmail}:${recipient}:${req.subject}:${scheduledAt.toISOString()}`)
      .digest('hex');

    const existing = await prisma.emailJob.findUnique({
      where: { idempotencyKey },
      select: { id: true },
    });

    if (existing) {
      console.log(`[Scheduler] Duplicate skipped for ${recipient}`);
      results.push({ recipient, jobId: existing.id, scheduledAt: scheduledAt.toISOString() });
      continue;
    }

    const emailJobId = uuidv4();

    await prisma.emailJob.create({
      data: {
        id: emailJobId,
        senderEmail,
        recipientEmail: recipient,
        subject: req.subject,
        body: req.body,
        scheduledAt,
        idempotencyKey,
        status: 'SCHEDULED',
      },
    });

    const payload: EmailJobPayload = {
      emailJobId,
      senderEmail,
      recipientEmail: recipient,
      subject: req.subject,
      body: req.body,
      idempotencyKey,
    };

    const bullJob = await emailQueue.add('send-email', payload, {
      jobId: emailJobId,
      delay,
    });

    await prisma.emailJob.update({
      where: { id: emailJobId },
      data: { bullJobId: bullJob.id },
    });

    results.push({ recipient, jobId: emailJobId, scheduledAt: scheduledAt.toISOString() });
  }

  return { scheduled: results.length, jobs: results };
}

export async function recoverPendingJobs(): Promise<void> {
  console.log('[Recovery] Scanning for orphaned jobs...');

  const pendingJobs = await prisma.emailJob.findMany({
    where: {
      status: 'SCHEDULED',
      scheduledAt: { gt: new Date() },
    },
    orderBy: { scheduledAt: 'asc' },
  });

  let recovered = 0;

  for (const job of pendingJobs) {
    if (job.bullJobId) {
      const existingBullJob = await emailQueue.getJob(job.bullJobId);
      if (existingBullJob) continue;
    }

    const delay = Math.max(0, job.scheduledAt.getTime() - Date.now());
    const payload: EmailJobPayload = {
      emailJobId: job.id,
      senderEmail: job.senderEmail,
      recipientEmail: job.recipientEmail,
      subject: job.subject,
      body: job.body,
      idempotencyKey: job.idempotencyKey,
    };

    const bullJob = await emailQueue.add('send-email', payload, {
      jobId: job.id,
      delay,
    });

    await prisma.emailJob.update({
      where: { id: job.id },
      data: { bullJobId: bullJob.id },
    });

    recovered++;
    console.log(`[Recovery] Re-queued ${job.id} → ${job.recipientEmail}`);
  }

  console.log(`[Recovery] Done — ${recovered} job(s) re-queued`);
}