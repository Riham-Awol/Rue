// Runs `prisma migrate deploy` during the Vercel build when a database is
// configured. Without DATABASE_URL the build still succeeds, so the site can
// go live (showing setup notices) before the database is attached.
const { execSync } = require('node:child_process');

if (!process.env.DATABASE_URL) {
  console.warn('[build] DATABASE_URL is not set – skipping database migrations.');
  process.exit(0);
}
execSync('npx prisma migrate deploy', { stdio: 'inherit' });
