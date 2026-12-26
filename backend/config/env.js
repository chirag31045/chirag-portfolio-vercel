import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const envFile = fileURLToPath(new URL('../.env',import.meta.url));
if (!process.env.VERCEL && existsSync(envFile)) process.loadEnvFile(envFile);
const vercel=process.env.VERCEL==='1';
export const config = {
 port: Number(process.env.PORT || 5000),
 email: (process.env.ADMIN_EMAIL || '').trim().toLowerCase(),
 password: process.env.ADMIN_PASSWORD || '',
 secure: vercel || process.env.COOKIE_SECURE === 'true',
 origin: (process.env.PUBLIC_ORIGIN || '').replace(/\/$/,''),
 provider: process.env.DB_PROVIDER || (vercel?'mongodb':'sqlite'),
 sqlitePath: process.env.SQLITE_PATH || fileURLToPath(new URL('../data/portfolio.sqlite',import.meta.url)),
 mongodbUri: process.env.MONGODB_URI || '',
 mongodbDb: process.env.MONGODB_DB || 'chirag_portfolio',
 identityKey: process.env.IDENTITY_ENCRYPTION_KEY || '',
 vercel
};
