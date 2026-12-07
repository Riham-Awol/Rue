import 'server-only';
import { auth } from '@/auth';
import { AppError } from './errors';

export async function getSessionUser() {
  const session = await auth();
  return session?.user?.id ? session.user : null;
}

/** Throw 401 unless signed in. Returns the session user. */
export async function requireUser() {
  const user = await getSessionUser();
  if (!user) throw new AppError('Sign in to continue', { status: 401, code: 'UNAUTHORIZED' });
  return user;
}
