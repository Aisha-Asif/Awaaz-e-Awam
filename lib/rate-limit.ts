// Simple fixed-window limit for public AI routes. shortcut: per Node process; use a shared store if more than one instance serves traffic.
const WINDOW_MS = 60_000;
const LIMIT = 60;
const MAX_IPS = 5_000;

type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();

export function allowRequest(ip: string, now = Date.now()): boolean {
  const bucket = buckets.get(ip);

  if (!bucket || now >= bucket.resetAt) {
    if (!bucket && buckets.size >= MAX_IPS) {
      const oldest = buckets.keys().next().value;
      if (oldest) buckets.delete(oldest);
    }
    buckets.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return true;
  }

  if (bucket.count >= LIMIT) return false;
  bucket.count += 1;
  return true;
}
