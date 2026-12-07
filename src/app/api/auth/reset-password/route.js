import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { route, ok, fail } from '@/lib/api-response';
import { parse, readJson, resetPasswordSchema } from '@/lib/validation';
import { prisma } from '@/lib/prisma';

export const POST = route(async (req) => {
  const { token, password } = parse(resetPasswordSchema, await readJson(req));
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const record = await prisma.passwordResetToken.findUnique({ where: { tokenHash } });
  if (!record || record.usedAt || record.expiresAt < new Date()) {
    return fail(400, 'INVALID_TOKEN', 'This reset link is invalid or has expired. Request a new one.');
  }
  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.$transaction([
    prisma.user.update({ where: { id: record.userId }, data: { passwordHash } }),
    prisma.passwordResetToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
    prisma.passwordResetToken.deleteMany({ where: { userId: record.userId, usedAt: null } }),
  ]);
  return ok({ message: 'Password updated. You can now sign in.' });
});
