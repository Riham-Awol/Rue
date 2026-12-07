import 'server-only';
import { cookies } from 'next/headers';
import { config } from './config';
import { REGION_COOKIE } from './regions';
import { getSessionUser } from './session';

const valid = (r) => typeof r === 'string' && /^[A-Za-z]{2}$/.test(r);

/** Region precedence: explicit param → signed-in preference → cookie → env default (ET). */
export async function resolveRegion(explicit) {
  if (valid(explicit)) return explicit.toUpperCase();
  const user = await getSessionUser().catch(() => null);
  if (valid(user?.region)) return user.region.toUpperCase();
  const store = await cookies();
  const c = store.get(REGION_COOKIE)?.value;
  if (valid(c)) return c.toUpperCase();
  return config.defaultRegion;
}
