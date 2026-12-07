import { NextResponse } from 'next/server';
import { route, ok } from '@/lib/api-response';
import { parse, regionSchema, readJson } from '@/lib/validation';
import { z } from 'zod';
import { REGION_COOKIE, regionName } from '@/lib/regions';
import { resolveRegion } from '@/lib/region.server';

export const GET = route(async () => {
  const region = await resolveRegion();
  return ok({ region, name: regionName(region) });
});

// Guests store their region in a cookie; signed-in users use their profile.
export const POST = route(async (req) => {
  const { region } = parse(z.object({ region: regionSchema }), await readJson(req));
  const res = NextResponse.json({ success: true, data: { region, name: regionName(region) } });
  res.cookies.set(REGION_COOKIE, region, { path: '/', maxAge: 60 * 60 * 24 * 365, sameSite: 'lax' });
  return res;
});
