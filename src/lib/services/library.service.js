// Personal library: watchlists, favourites, watched history, ratings and
// search history. Every query is scoped by userId so one user can never read
// or change another user's data.
import 'server-only';
import { prisma } from '../prisma';
import { AppError, notFound } from '../errors';
import { invalidateRecommendations } from './recommendation.service';

const snapshot = (d) => ({
  title: d.title,
  posterPath: d.posterPath ?? null,
  releaseYear: d.releaseYear ?? null,
  genreIds: d.genreIds ?? [],
});

export const libKey = (mediaType, tmdbId) => `${mediaType}:${tmdbId}`;

// ── Watchlists ───────────────────────────────────────────────────────
export async function getDefaultWatchlist(userId) {
  const existing = await prisma.watchlist.findFirst({ where: { userId, isDefault: true } });
  if (existing) return existing;
  return prisma.watchlist.upsert({
    where: { userId_name: { userId, name: 'My Watchlist' } },
    update: { isDefault: true },
    create: { userId, name: 'My Watchlist', isDefault: true },
  });
}

export async function listWatchlists(userId) {
  await getDefaultWatchlist(userId);
  const lists = await prisma.watchlist.findMany({
    where: { userId },
    orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
    include: { _count: { select: { items: true } } },
  });
  return lists.map(({ _count, ...l }) => ({ ...l, itemCount: _count.items }));
}

export async function createWatchlist(userId, { name, description }) {
  const count = await prisma.watchlist.count({ where: { userId } });
  if (count >= 30) throw new AppError('You can have up to 30 watchlists', { status: 400, code: 'LIMIT_REACHED' });
  try {
    return await prisma.watchlist.create({ data: { userId, name, description } });
  } catch (e) {
    if (e.code === 'P2002') throw new AppError('A watchlist with this name already exists', { status: 409, code: 'CONFLICT' });
    throw e;
  }
}

export async function deleteWatchlist(userId, id) {
  const list = await prisma.watchlist.findFirst({ where: { id, userId } });
  if (!list) throw notFound('Watchlist');
  if (list.isDefault) throw new AppError('The default watchlist cannot be deleted', { status: 400, code: 'FORBIDDEN_ACTION' });
  await prisma.watchlist.delete({ where: { id } });
  invalidateRecommendations(userId);
}

async function ownedWatchlist(userId, watchlistId) {
  if (!watchlistId) return getDefaultWatchlist(userId);
  const list = await prisma.watchlist.findFirst({ where: { id: watchlistId, userId } });
  if (!list) throw notFound('Watchlist');
  return list;
}

export async function getWatchlistItems(userId, { watchlistId, status, mediaType } = {}) {
  return prisma.watchlistItem.findMany({
    where: {
      userId,
      ...(watchlistId ? { watchlistId } : {}),
      ...(status ? { status } : {}),
      ...(mediaType ? { mediaType } : {}),
    },
    orderBy: { addedAt: 'desc' },
    take: 500,
  });
}

export async function addToWatchlist(userId, data) {
  const list = await ownedWatchlist(userId, data.watchlistId);
  const item = await prisma.watchlistItem.upsert({
    where: { watchlistId_mediaType_tmdbId: { watchlistId: list.id, mediaType: data.mediaType, tmdbId: data.tmdbId } },
    update: { ...snapshot(data), ...(data.status ? { status: data.status } : {}), ...(data.notes !== undefined ? { notes: data.notes } : {}) },
    create: {
      userId,
      watchlistId: list.id,
      mediaType: data.mediaType,
      tmdbId: data.tmdbId,
      imdbId: data.imdbId ?? null,
      ...snapshot(data),
      status: data.status || 'PLANNED',
      notes: data.notes ?? null,
    },
  });
  invalidateRecommendations(userId);
  return item;
}

export async function updateWatchlistItem(userId, id, data) {
  const item = await prisma.watchlistItem.findFirst({ where: { id, userId } });
  if (!item) throw notFound('Watchlist item');
  if (data.watchlistId) await ownedWatchlist(userId, data.watchlistId);
  let updated;
  try {
    updated = await prisma.watchlistItem.update({ where: { id }, data });
  } catch (e) {
    if (e.code === 'P2002') throw new AppError('That title is already in the target watchlist', { status: 409, code: 'CONFLICT' });
    throw e;
  }
  if (data.status === 'WATCHED') await markWatched(userId, { ...item, mediaType: item.mediaType });
  invalidateRecommendations(userId);
  return updated;
}

export async function removeWatchlistItem(userId, id) {
  const { count } = await prisma.watchlistItem.deleteMany({ where: { id, userId } });
  if (!count) throw notFound('Watchlist item');
  invalidateRecommendations(userId);
}

export async function removeTitleFromAllWatchlists(userId, mediaType, tmdbId) {
  await prisma.watchlistItem.deleteMany({ where: { userId, mediaType, tmdbId } });
  invalidateRecommendations(userId);
}

// ── Favourites ───────────────────────────────────────────────────────
export async function listFavorites(userId) {
  const [movies, tv] = await Promise.all([
    prisma.favoriteMovie.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } }),
    prisma.favoriteTvShow.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } }),
  ]);
  return { movies: movies.map((m) => ({ ...m, mediaType: 'movie' })), tv: tv.map((t) => ({ ...t, mediaType: 'tv' })) };
}

export async function addFavorite(userId, data) {
  const where = { userId_tmdbId: { userId, tmdbId: data.tmdbId } };
  const fav =
    data.mediaType === 'movie'
      ? await prisma.favoriteMovie.upsert({
          where,
          update: snapshot(data),
          create: { userId, tmdbId: data.tmdbId, imdbId: data.imdbId ?? null, ...snapshot(data) },
        })
      : await prisma.favoriteTvShow.upsert({
          where,
          update: snapshot(data),
          create: { userId, tmdbId: data.tmdbId, ...snapshot(data) },
        });
  invalidateRecommendations(userId);
  return { ...fav, mediaType: data.mediaType };
}

export async function removeFavorite(userId, mediaType, tmdbId) {
  const model = mediaType === 'movie' ? prisma.favoriteMovie : prisma.favoriteTvShow;
  const { count } = await model.deleteMany({ where: { userId, tmdbId } });
  if (!count) throw notFound('Favorite');
  invalidateRecommendations(userId);
}

// ── Watched history ──────────────────────────────────────────────────
export async function markWatched(userId, data) {
  const row = await prisma.watchedContent.upsert({
    where: { userId_mediaType_tmdbId: { userId, mediaType: data.mediaType, tmdbId: data.tmdbId } },
    update: { ...snapshot(data), watchedAt: new Date() },
    create: { userId, mediaType: data.mediaType, tmdbId: data.tmdbId, ...snapshot(data) },
  });
  // keep watchlist status in sync
  await prisma.watchlistItem.updateMany({
    where: { userId, mediaType: data.mediaType, tmdbId: data.tmdbId },
    data: { status: 'WATCHED' },
  });
  invalidateRecommendations(userId);
  return row;
}

export async function unmarkWatched(userId, mediaType, tmdbId) {
  await prisma.watchedContent.deleteMany({ where: { userId, mediaType, tmdbId } });
  await prisma.watchlistItem.updateMany({
    where: { userId, mediaType, tmdbId, status: 'WATCHED' },
    data: { status: 'PLANNED' },
  });
  invalidateRecommendations(userId);
}

export async function listWatched(userId, { page = 1, pageSize = 40 } = {}) {
  const [items, total] = await Promise.all([
    prisma.watchedContent.findMany({
      where: { userId },
      orderBy: { watchedAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.watchedContent.count({ where: { userId } }),
  ]);
  return { items, page, totalPages: Math.max(1, Math.ceil(total / pageSize)), total };
}

// ── Ratings ──────────────────────────────────────────────────────────
export async function setRating(userId, data) {
  const row = await prisma.userRating.upsert({
    where: { userId_mediaType_tmdbId: { userId, mediaType: data.mediaType, tmdbId: data.tmdbId } },
    update: { rating: data.rating, title: data.title, posterPath: data.posterPath ?? null, genreIds: data.genreIds ?? [] },
    create: {
      userId,
      mediaType: data.mediaType,
      tmdbId: data.tmdbId,
      rating: data.rating,
      title: data.title,
      posterPath: data.posterPath ?? null,
      genreIds: data.genreIds ?? [],
    },
  });
  invalidateRecommendations(userId);
  return row;
}

export async function removeRating(userId, mediaType, tmdbId) {
  await prisma.userRating.deleteMany({ where: { userId, mediaType, tmdbId } });
  invalidateRecommendations(userId);
}

export async function listRatings(userId) {
  return prisma.userRating.findMany({ where: { userId }, orderBy: { updatedAt: 'desc' }, take: 500 });
}

// ── Search history ───────────────────────────────────────────────────
export async function addSearch(userId, query) {
  const q = query.trim().slice(0, 120);
  if (!q) return;
  await prisma.searchHistory.deleteMany({ where: { userId, query: q } });
  await prisma.searchHistory.create({ data: { userId, query: q } });
  // keep the 50 most recent
  const old = await prisma.searchHistory.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    skip: 50,
    select: { id: true },
  });
  if (old.length) await prisma.searchHistory.deleteMany({ where: { id: { in: old.map((o) => o.id) } } });
}

export async function listSearches(userId, limit = 15) {
  return prisma.searchHistory.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: limit });
}

export async function clearSearches(userId) {
  await prisma.searchHistory.deleteMany({ where: { userId } });
}

// ── Index for UI state ───────────────────────────────────────────────
export async function getLibraryIndex(userId) {
  const [items, favMovies, favTv, watched, ratings] = await Promise.all([
    prisma.watchlistItem.findMany({ where: { userId }, select: { id: true, mediaType: true, tmdbId: true, watchlistId: true, status: true } }),
    prisma.favoriteMovie.findMany({ where: { userId }, select: { tmdbId: true } }),
    prisma.favoriteTvShow.findMany({ where: { userId }, select: { tmdbId: true } }),
    prisma.watchedContent.findMany({ where: { userId }, select: { mediaType: true, tmdbId: true } }),
    prisma.userRating.findMany({ where: { userId }, select: { mediaType: true, tmdbId: true, rating: true } }),
  ]);
  const watchlist = {};
  for (const i of items) {
    const k = libKey(i.mediaType, i.tmdbId);
    (watchlist[k] ||= []).push({ id: i.id, watchlistId: i.watchlistId, status: i.status });
  }
  return {
    watchlist,
    favorites: [...favMovies.map((f) => libKey('movie', f.tmdbId)), ...favTv.map((f) => libKey('tv', f.tmdbId))],
    watched: watched.map((w) => libKey(w.mediaType, w.tmdbId)),
    ratings: Object.fromEntries(ratings.map((r) => [libKey(r.mediaType, r.tmdbId), r.rating])),
  };
}
