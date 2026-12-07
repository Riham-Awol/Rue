'use client';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { useSession } from 'next-auth/react';
import { Camera, Check, Loader2, Trash2 } from 'lucide-react';
import { api, cn } from '@/lib/utils';
import { toast } from '@/stores/toast';
import { FEATURED_REGIONS, regionName } from '@/lib/regions';

const LANGUAGES = [
  ['en', 'English'],
  ['am', 'Amharic'],
  ['om', 'Oromo'],
  ['ti', 'Tigrinya'],
  ['so', 'Somali'],
  ['ar', 'Arabic'],
  ['fr', 'French'],
  ['es', 'Spanish'],
  ['de', 'German'],
  ['hi', 'Hindi'],
  ['ja', 'Japanese'],
  ['ko', 'Korean'],
  ['zh', 'Chinese'],
  ['pt', 'Portuguese'],
  ['sw', 'Swahili'],
];

/** Resize an image file to a square ≤256px data URL so it fits in the profile row. */
async function resizeImage(file, size = 256) {
  const bitmap = await createImageBitmap(file);
  const s = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  canvas.getContext('2d').drawImage(bitmap, (bitmap.width - s) / 2, (bitmap.height - s) / 2, s, s, 0, 0, size, size);
  return canvas.toDataURL('image/jpeg', 0.85);
}

export default function ProfileEditor({ profile, genres, welcome }) {
  const { update } = useSession();
  const [form, setForm] = useState({
    displayName: profile.displayName,
    bio: profile.bio || '',
    avatarUrl: profile.avatarUrl,
    favoriteGenres: profile.favoriteGenres,
    preferredLanguage: profile.preferredLanguage,
    preferredRegion: profile.preferredRegion,
  });
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const fileRef = useRef(null);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const allGenres = [...new Map([...genres.movie, ...genres.tv].map((g) => [g.id, g])).values()].sort((a, b) => a.name.localeCompare(b.name));
  const regions = [...new Set([form.preferredRegion, ...FEATURED_REGIONS])];

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) return toast.error('Use a PNG, JPEG or WebP image');
    if (file.size > 8 * 1024 * 1024) return toast.error('Image must be under 8 MB');
    try {
      set('avatarUrl', await resizeImage(file));
    } catch {
      toast.error('Could not read that image');
    }
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    try {
      await api('/api/profile', {
        method: 'PATCH',
        body: { ...form, bio: form.bio.trim() || null },
      });
      await update();
      toast.success('Profile saved');
    } catch (err) {
      if (err.details?.fields) setErrors(err.details.fields);
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="grid gap-8 lg:grid-cols-[320px_1fr]">
      {welcome && (
        <p className="rounded-lg bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200 lg:col-span-2">
          Welcome to CineVault! Pick a few favorite genres so we can tailor recommendations.
        </p>
      )}
      <aside className="card h-fit space-y-6 p-6 text-center">
        <div className="relative mx-auto h-32 w-32">
          {form.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={form.avatarUrl} alt="Your avatar" className="h-32 w-32 rounded-2xl object-cover ring-2 ring-vault-accent/50" />
          ) : (
            <div className="flex h-32 w-32 items-center justify-center rounded-2xl bg-gradient-to-br from-vault-accent to-red-950 text-5xl font-bold">
              {form.displayName.charAt(0).toUpperCase()}
            </div>
          )}
          <button type="button" onClick={() => fileRef.current?.click()} className="btn-icon absolute -bottom-2 -right-2 h-10 w-10 bg-vault-accent" aria-label="Upload profile picture">
            <Camera className="h-4 w-4" />
          </button>
          <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={onFile} />
        </div>
        {form.avatarUrl && (
          <button type="button" onClick={() => set('avatarUrl', null)} className="btn-ghost mx-auto text-xs">
            <Trash2 className="h-3.5 w-3.5" /> Remove photo
          </button>
        )}
        {errors.avatarUrl && <p className="text-xs text-vault-accent">{errors.avatarUrl}</p>}
        <div>
          <p className="text-lg font-semibold">{form.displayName}</p>
          <p className="text-xs text-vault-muted">{profile.email}</p>
          <p className="mt-1 text-xs text-vault-muted">Member since {new Date(profile.createdAt).toLocaleDateString()}</p>
        </div>
        <dl className="grid grid-cols-2 gap-3 text-left">
          {[
            ['Watchlist', profile.stats.watchlist, '/watchlist'],
            ['Favorites', profile.stats.favorites, '/favorites'],
            ['Watched', profile.stats.watched, '/history'],
            ['Ratings', profile.stats.ratings, '/history'],
          ].map(([l, v, href]) => (
            <Link key={l} href={href} className="rounded-lg bg-white/5 p-3 hover:bg-white/10">
              <dt className="text-[11px] uppercase tracking-wider text-vault-muted">{l}</dt>
              <dd className="text-xl font-bold">{v}</dd>
            </Link>
          ))}
        </dl>
      </aside>

      <div className="card space-y-6 p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="displayName" className="label">
              Display name
            </label>
            <input id="displayName" className="input" value={form.displayName} maxLength={60} onChange={(e) => set('displayName', e.target.value)} required />
            {errors.displayName && <p className="mt-1 text-xs text-vault-accent">{errors.displayName}</p>}
          </div>
          <div>
            <label htmlFor="language" className="label">
              Preferred language
            </label>
            <select id="language" className="input" value={form.preferredLanguage} onChange={(e) => set('preferredLanguage', e.target.value)}>
              {LANGUAGES.map(([c, n]) => (
                <option key={c} value={c}>
                  {n}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="bio" className="label">
              Bio
            </label>
            <textarea id="bio" className="input min-h-[80px]" maxLength={280} value={form.bio} onChange={(e) => set('bio', e.target.value)} placeholder="Sci-fi devotee, sucker for heist films…" />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="region" className="label">
              Streaming region
            </label>
            <select id="region" className="input" value={form.preferredRegion} onChange={(e) => set('preferredRegion', e.target.value)}>
              {regions.map((r) => (
                <option key={r} value={r}>
                  {regionName(r)} ({r})
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-vault-muted">Used for “Where to Watch”. We only show providers confirmed for this country.</p>
          </div>
        </div>

        <fieldset>
          <legend className="label">Favorite genres</legend>
          <div className="flex flex-wrap gap-2">
            {allGenres.map((g) => {
              const active = form.favoriteGenres.includes(g.id);
              return (
                <button
                  key={g.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => set('favoriteGenres', active ? form.favoriteGenres.filter((x) => x !== g.id) : [...form.favoriteGenres, g.id])}
                  className={cn('chip', active && 'chip-active')}
                >
                  {active && <Check className="h-3 w-3" />} {g.name}
                </button>
              );
            })}
          </div>
        </fieldset>

        <div className="flex justify-end border-t border-white/5 pt-6">
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save changes
          </button>
        </div>
      </div>
    </form>
  );
}
