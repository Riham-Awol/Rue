import crypto from 'node:crypto';
import { route, ok } from '@/lib/api-response';
import { parse, readJson, forgotPasswordSchema } from '@/lib/validation';
import { prisma } from '@/lib/prisma';
import { config } from '@/lib/config';
import { sendPasswordResetEmail } from '@/lib/mailer';

const GENERIC = 'If an account exists for that e-mail, a reset link has been sent.';

export const POST = route(async (req) => {
  const { email } = parse(forgotPasswordSchema, await readJson(req));
  const user = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (user) {
    const token = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    await prisma.passwordResetToken.deleteMany({ where: { userId: user.id, usedAt: null } });
    await prisma.passwordResetToken.create({
      data: { userId: user.id, tokenHash, expiresAt: new Date(Date.now() + 60 * 60 * 1000) },
    });
    const link = `${config.appUrl.replace(/\/$/, '')}/reset-password?token=${token}`;
    await sendPasswordResetEmail(email, link).catch((e) => console.error('[mailer] failed', e.message));
  }
  // Same response either way: don't reveal which e-mails are registered.
  return ok({ message: GENERIC });
});
