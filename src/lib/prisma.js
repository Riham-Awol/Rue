import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis;

export const prisma =
  globalForPrisma.__prisma ??
  new PrismaClient({
    // On Vercel, Prisma Postgres also provides a pooled URL, which suits
    // serverless functions; migrations keep using the direct DATABASE_URL.
    datasourceUrl: process.env.DATABASE_URL_POOLED || process.env.DATABASE_URL,
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') globalForPrisma.__prisma = prisma;
