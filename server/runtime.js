import { createApp } from './app.js';
import { createPool } from './db.js';

export function createRuntime(env = process.env, expressApp) {
  const port = Number(env.PORT || 3000);
  if (!env.DATABASE_URL) throw new Error('DATABASE_URL is required. Copy .env.example to .env or use Docker Compose.');
  if (!env.JWT_SECRET || env.JWT_SECRET.length < 24) throw new Error('JWT_SECRET must contain at least 24 characters.');

  const pool = createPool(env.DATABASE_URL);
  const app = createApp({ pool, jwtSecret: env.JWT_SECRET, corsOrigin: env.CORS_ORIGIN || `http://localhost:${port}`, app: expressApp });
  // Configure only when direct access bypassing the trusted proxy is impossible.
  if (env.TRUST_PROXY_HOPS) {
    const hops = Number(env.TRUST_PROXY_HOPS);
    if (!Number.isInteger(hops) || hops < 1 || hops > 10) throw new Error('TRUST_PROXY_HOPS must be an integer between 1 and 10.');
    app.set('trust proxy', hops);
  }
  return { app, pool, port };
}
