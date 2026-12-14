import Link from 'next/link';
import { Play, ShieldCheck } from 'lucide-react';
import { findFreeCopy } from '@/lib/services/archive.service';
import { settle } from '@/lib/server-utils';

/** Shows a "watch free" banner when an openly licensed copy exists. Renders nothing otherwise or on failure. */
export default async function FreeCopyBanner({ title, originalTitle, year }) {
  if (!year) return null;
  let { data: film } = await settle(findFreeCopy({ title, year }));
  if (!film && originalTitle && originalTitle !== title) film = (await settle(findFreeCopy({ title: originalTitle, year }))).data;
  if (!film) return null;
  return (
    <Link
      href={`/free/${encodeURIComponent(film.id)}`}
      className="group flex items-center gap-4 rounded-2xl border border-emerald-500/30 bg-gradient-to-r from-emerald-500/15 to-transparent p-4 transition hover:border-emerald-400/60 sm:p-5"
    >
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-black transition group-hover:scale-105">
        <Play className="ml-0.5 h-5 w-5 fill-current" />
      </span>
      <span className="min-w-0">
        <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.15em] text-emerald-400">
          <ShieldCheck className="h-3.5 w-3.5" /> {film.license.label}
        </span>
        <span className="block text-base font-semibold sm:text-lg">Watch the full movie free on CineVault</span>
        <span className="block text-xs text-vault-muted">Streamed legally from the Internet Archive{film.runtime ? ` · ${film.runtime} min` : ''}</span>
      </span>
    </Link>
  );
}
