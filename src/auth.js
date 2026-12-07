import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { authConfig } from './auth.config';
import { loginSchema } from '@/lib/validation';
import { rateLimit } from '@/lib/rate-limit';

async function tokenClaims(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { profile: { select: { displayName: true, updatedAt: true, avatarUrl: true } }, preferences: true },
  });
  if (!user) return null;
  return {
    uid: user.id,
    name: user.profile?.displayName || user.email.split('@')[0],
    email: user.email,
    avatarVersion: user.profile?.avatarUrl ? user.profile.updatedAt.getTime() : null,
    region: user.preferences?.preferredRegion || null,
  };
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(raw) {
        const parsed = loginSchema.safeParse(raw);
        if (!parsed.success) return null;
        const { email, password } = parsed.data;

        // Brute-force protection per account
        if (!rateLimit(`login:${email}`, { limit: 10, windowMs: 15 * 60_000 }).allowed) return null;

        const user = await prisma.user.findUnique({ where: { email } });
        // Compare against a dummy hash when the user doesn't exist to keep timing uniform
        const hash = user?.passwordHash || '$2a$12$C6UzMDM.H6dfI/f/IKcEeO7Ot1Yy5o3H5fO6rYp6m2aTbS5V1wq2a';
        const valid = await bcrypt.compare(password, hash);
        if (!user || !valid) return null;
        return { id: user.id, email: user.email };
      },
    }),
  ],
  callbacks: {
    ...authConfig.callbacks,
    async jwt({ token, user, trigger }) {
      if (user?.id) {
        Object.assign(token, await tokenClaims(user.id));
      } else if (trigger === 'update' && token.uid) {
        const claims = await tokenClaims(token.uid);
        if (claims) Object.assign(token, claims);
      }
      return token;
    },
  },
});
