// server/rateLimiter.ts
//
// Minimal in-memory rate limiter, purpose-built for the login endpoints.
// Before this, /api/auth/login and /api/auth/admin-login had NO throttle —
// SUPER_ADMIN_PASSWORD and STAFF_PASSCODE could be brute-forced with
// unlimited attempts and zero delay.
//
// This is intentionally simple: per-IP sliding window, in-memory. On a
// serverless host each instance has its own counter, so this is a
// deterrent against casual brute-forcing, not a hard cryptographic
// guarantee — that's an acceptable tradeoff for a two-password admin
// gate on a single-event ticketing site, not a bank. If this app ever
// needs it to be airtight, move the counter into the same Supabase
// project (a table keyed by IP+route) so it's shared across instances.

import { Request, Response, NextFunction } from 'express';

interface Bucket {
  count: number;
  windowStart: number;
}

const WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_ATTEMPTS = 8;

const buckets = new Map<string, Bucket>();

// Periodic cleanup so this Map doesn't grow unbounded on a long-lived process.
setInterval(() => {
  const now = Date.now();
  for (const [key, bucket] of buckets) {
    if (now - bucket.windowStart > WINDOW_MS) buckets.delete(key);
  }
}, WINDOW_MS).unref();

function clientKey(req: Request): string {
  // Express's req.ip already respects trust proxy settings if configured.
  return req.ip || req.socket.remoteAddress || 'unknown';
}

export function loginRateLimit(req: Request, res: Response, next: NextFunction) {
  const key = clientKey(req);
  const now = Date.now();
  const bucket = buckets.get(key);

  if (!bucket || now - bucket.windowStart > WINDOW_MS) {
    buckets.set(key, { count: 1, windowStart: now });
    return next();
  }

  if (bucket.count >= MAX_ATTEMPTS) {
    const retryAfterSec = Math.ceil((WINDOW_MS - (now - bucket.windowStart)) / 1000);
    res.setHeader('Retry-After', String(retryAfterSec));
    return res.status(429).json({
      success: false,
      error: 'Too many login attempts. Please wait before trying again.'
    });
  }

  bucket.count += 1;
  next();
}
