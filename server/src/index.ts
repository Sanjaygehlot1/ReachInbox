import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
dotenv.config();

import { prisma } from './db/prisma';
import { redis } from './config/redis';
import { initEtherealAccount } from './services/emailService';
import { recoverPendingJobs } from './services/scheduler';
import emailRoutes from './routes/emails';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:3000', credentials: true }));
app.use(express.json({ limit: '10mb' }));

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/emails', emailRoutes);

app.use((req, res) => res.status(404).json({ success: false, error: 'Route not found' }));

app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ success: false, error: 'Internal server error' });
});

async function start() {
  try {
    await prisma.$connect();
    console.log('✅ Database connected (Prisma)');

    await redis.connect();
    console.log('✅ Redis connected');

    await initEtherealAccount();
    await recoverPendingJobs();

    app.listen(PORT, () => console.log(`🚀 Server on http://localhost:${PORT}`));
  } catch (err) {
    console.error('Failed to start:', err);
    await prisma.$disconnect();
    process.exit(1);
  }
}

start();
export default app;