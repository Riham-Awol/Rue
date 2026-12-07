import bcrypt from 'bcryptjs';
import { route, ok, fail } from '@/lib/api-response';
import { parse, readJson, registerSchema } from '@/lib/validation';
import { prisma } from '@/lib/prisma';
import { config } from '@/lib/config';

export const POST = route(async (req) => {
  const { displayName, email, password } = parse(registerSchema, await readJson(req));
  const exists = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (exists) return fail(409, 'EMAIL_TAKEN', 'An account with this e-mail already exists');

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await prisma.user.create({
    data: {
      email,
      passwordHash,
      profile: { create: { displayName } },
      preferences: { create: { favoriteGenres: [], preferredRegion: config.defaultRegion } },
      watchlists: { create: { name: 'My Watchlist', isDefault: true } },
    },
    select: { id: true, email: true },
  });
  return ok({ id: user.id, email: user.email }, { status: 201 });
});
