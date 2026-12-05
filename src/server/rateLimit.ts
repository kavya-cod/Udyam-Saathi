import type { NextFunction, Response } from 'express';
import type { AuthRequest } from '../middleware/auth.ts';

interface Bucket {
  timestamps: number[];
}

const buckets = new Map<string, Bucket>();
const WINDOW_MS = 5 * 60 * 1000;
const MAX_REQUESTS = 25;

export function aiRateLimit(
  req: AuthRequest,
  res: Response,
  next: NextFunction
) {
  const key = req.authUser?.uid || req.ip || 'anonymous';
  const now = Date.now();
  const bucket = buckets.get(key) ?? { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((t) => now - t < WINDOW_MS);

  if (bucket.timestamps.length >= MAX_REQUESTS) {
    res.status(429).json({
      error:
        'Too many AI requests in a short time. Please wait a minute before trying again.',
    });
    return;
  }

  bucket.timestamps.push(now);
  buckets.set(key, bucket);
  next();
}
