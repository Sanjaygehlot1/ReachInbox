import { redis } from '../config/redis';

const MAX_EMAILS_PER_HOUR = parseInt(process.env.MAX_EMAILS_PER_HOUR || '200');
const MAX_PER_SENDER = parseInt(process.env.MAX_EMAILS_PER_HOUR_PER_SENDER || '50');


function getHourKey(prefix: string, date: Date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  const h = String(date.getUTCHours()).padStart(2, '0');
  return `${prefix}:${y}-${m}-${d}:${h}`;
}


export async function checkAndIncrementRateLimit(
  senderEmail: string
): Promise<{ allowed: boolean; retryAfterMs?: number }> {
  const now = new Date();
  const globalKey = getHourKey('rate:global', now);
  const senderKey = getHourKey(`rate:sender:${senderEmail}`, now);
  const ttl = 3600; // 1 hour TTL

  const pipe = redis.pipeline();
  pipe.incr(globalKey);
  pipe.expire(globalKey, ttl);
  pipe.incr(senderKey);
  pipe.expire(senderKey, ttl);

  const results = await pipe.exec();
  if (!results) throw new Error('Redis pipeline failed');

  const globalCount = results[0][1] as number;
  const senderCount = results[2][1] as number;

  if (globalCount > MAX_EMAILS_PER_HOUR) {
    await redis.pipeline()
      .decr(globalKey)
      .decr(senderKey)
      .exec();

    const msToNextHour = getMsToNextHour(now);
    return { allowed: false, retryAfterMs: msToNextHour };
  }

  if (senderCount > MAX_PER_SENDER) {
    await redis.pipeline()
      .decr(globalKey)
      .decr(senderKey)
      .exec();

    const msToNextHour = getMsToNextHour(now);
    return { allowed: false, retryAfterMs: msToNextHour };
  }

  return { allowed: true };
}


function getMsToNextHour(now: Date): number {
  const nextHour = new Date(now);
  nextHour.setUTCHours(now.getUTCHours() + 1, 0, 0, 0);
  return nextHour.getTime() - now.getTime();
}


export async function getRateLimitStats(senderEmail?: string): Promise<{
  global: number;
  sender?: number;
  maxGlobal: number;
  maxPerSender: number;
}> {
  const now = new Date();
  const globalKey = getHourKey('rate:global', now);

  const globalCount = parseInt((await redis.get(globalKey)) || '0');

  if (senderEmail) {
    const senderKey = getHourKey(`rate:sender:${senderEmail}`, now);
    const senderCount = parseInt((await redis.get(senderKey)) || '0');
    return {
      global: globalCount,
      sender: senderCount,
      maxGlobal: MAX_EMAILS_PER_HOUR,
      maxPerSender: MAX_PER_SENDER,
    };
  }

  return {
    global: globalCount,
    maxGlobal: MAX_EMAILS_PER_HOUR,
    maxPerSender: MAX_PER_SENDER,
  };
}