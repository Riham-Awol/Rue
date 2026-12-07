// Seeds a demo account so the personal features can be tried immediately.
// No catalog data is seeded: titles always come live from TMDB.
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  const email = process.env.SEED_USER_EMAIL || 'demo@cinevault.app';
  const password = process.env.SEED_USER_PASSWORD || 'CineVault123!';
  const passwordHash = await bcrypt.hash(password, 12);

  const user = await prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      email,
      passwordHash,
      profile: { create: { displayName: 'Demo Viewer', bio: 'Exploring the vault.' } },
      preferences: {
        create: {
          // TMDB genre ids: 28 Action, 878 Science Fiction, 18 Drama
          favoriteGenres: [28, 878, 18],
          preferredLanguage: 'en',
          preferredRegion: 'ET',
        },
      },
    },
  });

  for (const [name, isDefault, description] of [
    ['My Watchlist', true, 'Everything I plan to watch'],
    ['Weekend Picks', false, 'Short list for the weekend'],
  ]) {
    await prisma.watchlist.upsert({
      where: { userId_name: { userId: user.id, name } },
      update: {},
      create: { userId: user.id, name, isDefault, description },
    });
  }

  console.log(`Seeded demo user: ${email} / ${password}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
