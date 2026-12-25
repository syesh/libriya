import { NextResponse } from "next/server";

const MAX_TRACKED_KEYS = 2000;
const buckets = new Map();

function getClientIp(request) {
  const vercelFwd = request.headers.get("x-vercel-forwarded-for");
  if (vercelFwd) return vercelFwd.split(",")[0].trim().slice(0, 64);

  const xff = request.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim().slice(0, 64);

  const realIp = request.headers.get("x-real-ip");
  if (realIp) return realIp.trim().slice(0, 64);

  return "unknown";
}

/**
 * Bounded fixed-window in-memory rate limiter for API routes.
 * Prevents single-IP bandwidth amplification and request floods without external infra.
 */
export function checkRateLimit(
  request,
  { scope = "api", limit = 60, windowMs = 60_000 } = {}
) {
  const now = Date.now();
  const ip = getClientIp(request);
  const key = `${scope}:${ip}`;

  let entry = buckets.get(key);
  if (!entry || now >= entry.resetAt) {
    if (buckets.size >= MAX_TRACKED_KEYS) {
      for (const [k, v] of buckets) {
        if (now >= v.resetAt) buckets.delete(k);
        if (buckets.size < MAX_TRACKED_KEYS) break;
      }
      if (buckets.size >= MAX_TRACKED_KEYS) {
        const oldestKey = buckets.keys().next().value;
        if (oldestKey) buckets.delete(oldestKey);
      }
    }
    entry = { count: 1, resetAt: now + windowMs };
    buckets.set(key, entry);
    return { allowed: true, remaining: limit - 1, resetAt: entry.resetAt };
  }

  entry.count += 1;
  if (entry.count > limit) {
    const retryAfterSec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
    return {
      allowed: false,
      remaining: 0,
      resetAt: entry.resetAt,
      retryAfterSec,
    };
  }

  return {
    allowed: true,
    remaining: Math.max(0, limit - entry.count),
    resetAt: entry.resetAt,
  };
}

export function rateLimitExceededResponse(retryAfterSec = 60) {
  return NextResponse.json(
    { error: "Too many requests. Please slow down and try again shortly." },
    {
      status: 429,
      headers: {
        "Retry-After": String(retryAfterSec),
        "Cache-Control": "no-store",
      },
    }
  );
}
