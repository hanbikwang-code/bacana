// Simple in-memory rate limiter
// For production with multiple instances, use Redis

interface RateLimitRecord {
  count: number;
  resetTime: number;
}

const store = new Map<string, RateLimitRecord>();

export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const record = store.get(key);

  if (!record || now > record.resetTime) {
    store.set(key, { count: 1, resetTime: now + windowMs });
    return true;
  }

  if (record.count >= limit) {
    return false;
  }

  record.count++;
  return true;
}

// Cleanup old entries periodically to prevent memory leak
setInterval(() => {
  const now = Date.now();
  Array.from(store.keys()).forEach((key) => {
    const record = store.get(key);
    if (record && now > record.resetTime) {
      store.delete(key);
    }
  });
}, 60 * 1000); // Clean every minute
