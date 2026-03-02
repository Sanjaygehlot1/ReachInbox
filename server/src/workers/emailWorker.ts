import { Worker, Job } from 'bullmq';
import dotenv from 'dotenv';
dotenv.config();

import { redisConnection, redis } from '../config/redis';
import { EMAIL_QUEUE_NAME } from '../config/queue';
import { prisma } from '../db/prisma';
import { EmailJobPayload } from '../types';
import { getSenderByEmail, sendEmail, initEtherealAccount } from '../services/emailService';
import { checkAndIncrementRateLimit } from '../services/rateLimit';

const WORKER_CONCURRENCY = parseInt(process.env.WORKER_CONCURRENCY || '5');
const MIN_SEND_DELAY_MS = parseInt(process.env.MIN_SEND_DELAY_MS || '2000');

async function processEmailJob(job: Job<EmailJobPayload>): Promise<void> {
  const { emailJobId, senderEmail, recipientEmail, subject, body } = job.data;
  console.log(`[Worker] Processing ${emailJobId} → ${recipientEmail}`);

  const dbJob = await prisma.emailJob.findUnique({
    where: { id: emailJobId },
    select: { status: true },
  });

  if (!dbJob) {
    console.warn(`[Worker] Job ${emailJobId} not found in DB — skipping`);
    return;
  }

  if (dbJob.status === 'SENT') {
    console.log(`[Worker] Already sent — skipping (idempotency)`);
    return;
  }

  const rateCheck = await checkAndIncrementRateLimit(senderEmail);
  if (!rateCheck.allowed) {
    await prisma.emailJob.update({
      where: { id: emailJobId },
      data: { status: 'RATE_LIMITED' },
    });
    throw new Error(`RATE_LIMITED:${rateCheck.retryAfterMs ?? 3600000}`);
  }

  await prisma.emailJob.update({
    where: { id: emailJobId },
    data: { status: 'SENDING' },
  });

  try {
    const sender = await getSenderByEmail(senderEmail);
    if (!sender) throw new Error(`Sender ${senderEmail} not found`);

    await enforceMinDelay(senderEmail);

    await sendEmail(sender, recipientEmail, subject, body);

    await prisma.emailJob.update({
      where: { id: emailJobId },
      data: { status: 'SENT', sentAt: new Date() },
    });

    console.log(`[Worker] ✅ Sent ${emailJobId} to ${recipientEmail}`);
  } catch (err: any) {
    await prisma.emailJob.update({
      where: { id: emailJobId },
      data: {
        status: 'FAILED',
        errorMessage: err.message,
        retryCount: { increment: 1 },
      },
    });
    throw err;
  }
}

async function enforceMinDelay(senderEmail: string): Promise<void> {
  const key = `last_send:${senderEmail}`;
  const lastSend = await redis.get(key);
  if (lastSend) {
    const elapsed = Date.now() - parseInt(lastSend);
    if (elapsed < MIN_SEND_DELAY_MS) {
      await sleep(MIN_SEND_DELAY_MS - elapsed);
    }
  }
  await redis.set(key, Date.now().toString(), 'PX', MIN_SEND_DELAY_MS * 2);
}

function sleep(ms: number) {
  return new Promise<void>((r) => setTimeout(r, ms));
}

async function startWorker() {
  await initEtherealAccount();
  await redis.connect();

  const worker = new Worker<EmailJobPayload>(EMAIL_QUEUE_NAME, processEmailJob, {
    connection: redisConnection,
    concurrency: WORKER_CONCURRENCY,
    limiter: { max: 10, duration: 1000 },
  });

  worker.on('completed', (job) => console.log(`[Worker] Job ${job.id} completed`));
  worker.on('failed', (job, err) => {
    if (!err.message.startsWith('RATE_LIMITED')) {
      console.error(`[Worker] Job ${job?.id} failed:`, err.message);
    }
  });

  console.log(`✅ Worker started | concurrency=${WORKER_CONCURRENCY} | minDelay=${MIN_SEND_DELAY_MS}ms`);

  process.on('SIGTERM', async () => {
    await worker.close();
    await prisma.$disconnect();
    process.exit(0);
  });
}

startWorker().catch(console.error);