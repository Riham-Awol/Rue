import { z } from 'zod';
import { AppError } from './errors';

const currentYear = new Date().getFullYear();

export const pageSchema = z.coerce.number().int().min(1).max(500).default(1);
export const tmdbIdSchema = z.coerce.number().int().positive().max(100_000_000);
export const mediaTypeSchema = z.enum(['movie', 'tv']);
export const regionSchema = z
  .string()
  .trim()
  .regex(/^[A-Za-z]{2}$/, 'Region must be a 2-letter country code')
  .transform((s) => s.toUpperCase());
export const languageSchema = z
  .string()
  .trim()
  .regex(/^[a-z]{2}(-[A-Z]{2})?$/, 'Invalid language code');

export const MOVIE_SORTS = [
  'popularity.desc',
  'popularity.asc',
  'vote_average.desc',
  'vote_average.asc',
  'primary_release_date.desc',
  'primary_release_date.asc',
  'title.asc',
  'title.desc',
  'revenue.desc',
];
export const TV_SORTS = [
  'popularity.desc',
  'popularity.asc',
  'vote_average.desc',
  'vote_average.asc',
  'first_air_date.desc',
  'first_air_date.asc',
  'name.asc',
  'name.desc',
];

const csvIds = z
  .string()
  .trim()
  .regex(/^\d+(,\d+)*$/, 'Expected comma separated ids')
  .optional();

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD')
  .optional();

export const discoverSchema = z.object({
  mediaType: mediaTypeSchema.default('movie'),
  page: pageSchema,
  genres: csvIds,
  year: z.coerce.number().int().min(1874).max(currentYear + 5).optional(),
  minRating: z.coerce.number().min(0).max(10).optional(),
  minVotes: z.coerce.number().int().min(0).max(100000).optional(),
  language: z.string().trim().regex(/^[a-z]{2}$/).optional(),
  releaseFrom: isoDate,
  releaseTo: isoDate,
  sort: z.string().optional(),
});

export const searchSchema = z.object({
  q: z.string().trim().min(1, 'Query is required').max(120),
  type: z.enum(['multi', 'movie', 'tv', 'person', 'director']).default('multi'),
  page: pageSchema,
  year: z.coerce.number().int().min(1874).max(currentYear + 5).optional(),
  limit: z.coerce.number().int().min(1).max(20).optional(),
});

export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password must be at most 72 characters')
  .regex(/[A-Za-z]/, 'Password must contain a letter')
  .regex(/\d/, 'Password must contain a number');

export const registerSchema = z.object({
  displayName: z.string().trim().min(2, 'Name is too short').max(60),
  email: z.string().trim().toLowerCase().email('Enter a valid e-mail').max(191),
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(191),
  password: z.string().min(1).max(72),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid e-mail').max(191),
});

export const resetPasswordSchema = z.object({
  token: z.string().regex(/^[a-f0-9]{64}$/, 'Invalid reset link'),
  password: passwordSchema,
});

/** Snapshot of a title the client sends when saving it to a personal list. */
export const titleSnapshotSchema = z.object({
  mediaType: mediaTypeSchema,
  tmdbId: tmdbIdSchema,
  title: z.string().trim().min(1).max(255),
  posterPath: z
    .string()
    .regex(/^\/[A-Za-z0-9_.-]+$/)
    .max(100)
    .nullable()
    .optional(),
  releaseYear: z.coerce.number().int().min(1800).max(3000).nullable().optional(),
  genreIds: z.array(z.number().int().positive()).max(20).default([]),
  imdbId: z
    .string()
    .regex(/^tt\d{5,12}$/)
    .nullable()
    .optional(),
});

export const watchStatusSchema = z.enum(['PLANNED', 'WATCHING', 'WATCHED', 'DROPPED']);

export const addWatchlistItemSchema = titleSnapshotSchema.extend({
  watchlistId: z.string().min(1).max(40).optional(),
  status: watchStatusSchema.optional(),
  notes: z.string().max(2000).optional(),
});

export const updateWatchlistItemSchema = z
  .object({
    status: watchStatusSchema.optional(),
    notes: z.string().max(2000).nullable().optional(),
    watchlistId: z.string().min(1).max(40).optional(),
  })
  .refine((v) => Object.keys(v).length > 0, 'Nothing to update');

export const createWatchlistSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(60),
  description: z.string().trim().max(200).optional(),
});

export const ratingSchema = titleSnapshotSchema.extend({
  rating: z.coerce.number().int().min(1).max(10),
});

export const profileUpdateSchema = z.object({
  displayName: z.string().trim().min(2).max(60).optional(),
  bio: z.string().trim().max(280).nullable().optional(),
  avatarUrl: z
    .string()
    .max(350_000, 'Image is too large')
    .regex(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/, 'Unsupported image')
    .nullable()
    .optional(),
  favoriteGenres: z.array(z.number().int().positive()).max(20).optional(),
  preferredLanguage: languageSchema.optional(),
  preferredRegion: regionSchema.optional(),
  includeAdult: z.boolean().optional(),
});

/** Parse with a zod schema and throw a 400 AppError with field errors. */
export function parse(schema, input) {
  const result = schema.safeParse(input);
  if (!result.success) {
    const fields = {};
    for (const issue of result.error.issues) {
      const key = issue.path.join('.') || '_';
      if (!fields[key]) fields[key] = issue.message;
    }
    throw new AppError(Object.values(fields)[0] || 'Invalid request', {
      status: 400,
      code: 'VALIDATION_ERROR',
      details: { fields },
    });
  }
  return result.data;
}

export function searchParamsToObject(searchParams) {
  return Object.fromEntries(searchParams.entries());
}

export async function readJson(req) {
  try {
    return await req.json();
  } catch {
    throw new AppError('Request body must be valid JSON', { status: 400, code: 'INVALID_JSON' });
  }
}
