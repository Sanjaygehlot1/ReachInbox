import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { JobStatus } from '@prisma/client';
import { prisma } from '../db/prisma';
import { scheduleBulkEmails } from '../services/scheduler';
import { getRateLimitStats } from '../services/rateLimit';
import { getAllSenders } from '../services/emailService';
import { emailQueue } from '../config/queue';

const router = Router();

const scheduleSchema = z.object({
  recipients: z.array(z.string().email()).min(1).max(1000),
  subject: z.string().min(1).max(500),
  body: z.string().min(1),
  startTime: z.string().datetime({offset: true}),
  delayBetweenEmails: z.number().min(0).max(3600000).default(2000),
  hourlyLimit: z.number().optional(),
  senderEmail: z.string().email().optional(),
});

router.post('/schedule', async (req: Request, res: Response) => {
  try {
    const data = scheduleSchema.parse(req.body);
    const result = await scheduleBulkEmails(data);
    res.status(201).json({ success: true, message: `Scheduled ${result.scheduled} emails`, data: result });
  } catch (err: any) {
    if (err.name === 'ZodError') return res.status(400).json({ success: false, error: err.errors });
    console.error('[Route] Schedule error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/scheduled', async (req: Request, res: Response) => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(100, parseInt(req.query.limit as string) || 20);
    const skip = (page - 1) * limit;

    const where = { status: { in: ['SCHEDULED', 'RATE_LIMITED', 'SENDING'] as JobStatus[] } };

    const [jobs, total] = await prisma.$transaction([
      prisma.emailJob.findMany({
        where,
        orderBy: { scheduledAt: 'asc' },
        skip,
        take: limit,
      }),
      prisma.emailJob.count({ where }),
    ]);

    res.json({ success: true, data: jobs, total, page, limit });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/sent', async (req: Request, res: Response) => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(100, parseInt(req.query.limit as string) || 20);
    const skip = (page - 1) * limit;

    const where = { status: { in: ['SENT', 'FAILED'] as JobStatus[] } };

    const [jobs, total] = await prisma.$transaction([
      prisma.emailJob.findMany({
        where,
        orderBy: { sentAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.emailJob.count({ where }),
    ]);

    res.json({ success: true, data: jobs, total, page, limit });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/stats', async (req: Request, res: Response) => {
  try {
    const statusGroups = await prisma.emailJob.groupBy({
      by: ['status'],
      _count: { status: true },
    });

    const dbStats = statusGroups.reduce((acc: Record<string, number>, row) => {
      acc[row.status.toLowerCase()] = row._count.status;
      return acc;
    }, {});

    const [queueCounts, rateLimitStats, senders] = await Promise.all([
      emailQueue.getJobCounts('active', 'delayed', 'completed', 'failed', 'waiting'),
      getRateLimitStats(),
      getAllSenders(),
    ]);

    res.json({
      success: true,
      data: {
        db: dbStats,
        queue: queueCounts,
        rateLimit: rateLimitStats,
        senders: senders.map((s) => ({ id: s.id, email: s.email, displayName: s.displayName })),
      },
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const job = await prisma.emailJob.findFirst({
      where: { id: req.params.id, status: 'SCHEDULED' },
    });

    if (!job) return res.status(404).json({ success: false, error: 'Job not found or already processed' });

    if (job.bullJobId) {
      const bullJob = await emailQueue.getJob(job.bullJobId);
      if (bullJob) await bullJob.remove();
    }

    await prisma.emailJob.update({
      where: { id: job.id },
      data: { status: 'FAILED', errorMessage: 'Cancelled by user' },
    });

    res.json({ success: true, message: 'Email cancelled' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;