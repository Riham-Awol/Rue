// Converts raw provider payloads into CineVault's stable shapes, so UI and
// API consumers never depend on a specific provider's field names.

const round1 = (n) => (typeof n === 'number' && Number.isFinite(n) ? Math.round(n * 10) / 10 : null);
const yearOf = (date) => (date && /^\d{4}/.test(date) ? Number(date.slice(0, 4)) : null);

export function normalizeMedia(raw, fallbackType) {
  if (!raw) return null;
  const mediaType = raw.media_type || fallbackType || (raw.first_air_date !== undefined || raw.name ? 'tv' : 'movie');
  if (mediaType === 'person') return normalizePerson(raw);
  const isTv = mediaType === 'tv';
  const releaseDate = (isTv ? raw.first_air_date : raw.release_date) || null;
  return {
    id: raw.id,
    mediaType,
    title: (isTv ? raw.name : raw.title) || raw.original_title || raw.original_name || 'Untitled',
    originalTitle: (isTv ? raw.original_name : raw.original_title) || null,
    overview: raw.overview || '',
    posterPath: raw.poster_path || null,
    backdropPath: raw.backdrop_path || null,
    releaseDate,
    year: yearOf(releaseDate),
    rating: round1(raw.vote_average),
    voteCount: raw.vote_count ?? 0,
    popularity: raw.popularity ?? 0,
    genreIds: raw.genre_ids || (raw.genres ? raw.genres.map((g) => g.id) : []),
    originalLanguage: raw.original_language || null,
    adult: Boolean(raw.adult),
  };
}

export function normalizePerson(raw) {
  return {
    id: raw.id,
    mediaType: 'person',
    name: raw.name,
    profilePath: raw.profile_path || null,
    knownForDepartment: raw.known_for_department || null,
    popularity: raw.popularity ?? 0,
    knownFor: (raw.known_for || []).map((k) => normalizeMedia(k)).filter(Boolean),
  };
}

export function normalizeList(payload, fallbackType) {
  const results = (payload?.results || [])
    .map((r) => normalizeMedia(r, fallbackType))
    .filter((r) => r && !(r.mediaType !== 'person' && r.adult));
  return {
    results,
    page: payload?.page ?? 1,
    totalPages: Math.min(payload?.total_pages ?? 1, 500),
    totalResults: payload?.total_results ?? results.length,
  };
}

export function normalizeCredits(credits, { castLimit = 30 } = {}) {
  const cast = (credits?.cast || [])
    .slice()
    .sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
    .slice(0, castLimit)
    .map((c) => ({
      id: c.id,
      name: c.name,
      character: c.character || c.roles?.[0]?.character || '',
      profilePath: c.profile_path || null,
    }));
  const crew = credits?.crew || [];
  const byJob = (jobs) => {
    const seen = new Set();
    return crew
      .filter((c) => jobs.includes(c.job) || c.jobs?.some((j) => jobs.includes(j.job)))
      .filter((c) => (seen.has(c.id) ? false : seen.add(c.id)))
      .map((c) => ({ id: c.id, name: c.name, job: c.job || c.jobs?.[0]?.job, profilePath: c.profile_path || null }));
  };
  return {
    cast,
    directors: byJob(['Director']),
    writers: byJob(['Screenplay', 'Writer', 'Story', 'Novel']).slice(0, 6),
    producers: byJob(['Producer', 'Executive Producer']).slice(0, 6),
  };
}

const TYPE_ORDER = { Trailer: 0, Teaser: 1, Clip: 2, Featurette: 3 };

export function normalizeVideos(videos) {
  return (videos?.results || [])
    .filter((v) => v.site === 'YouTube' && v.key && ['Trailer', 'Teaser'].includes(v.type))
    .sort(
      (a, b) =>
        Number(b.official) - Number(a.official) ||
        (TYPE_ORDER[a.type] ?? 9) - (TYPE_ORDER[b.type] ?? 9) ||
        String(b.published_at || '').localeCompare(String(a.published_at || '')),
    )
    .map((v) => ({
      key: v.key,
      name: v.name,
      type: v.type,
      official: Boolean(v.official),
      publishedAt: v.published_at || null,
      channelTitle: null,
      source: 'tmdb',
    }));
}

export function normalizeMovieDetails(raw) {
  const base = normalizeMedia(raw, 'movie');
  const credits = normalizeCredits(raw.credits);
  const releases = raw.release_dates?.results || [];
  const usCert = releases.find((r) => r.iso_3166_1 === 'US')?.release_dates?.find((d) => d.certification)?.certification;
  return {
    ...base,
    tagline: raw.tagline || '',
    runtime: raw.runtime || null,
    status: raw.status || null,
    genres: raw.genres || [],
    imdbId: raw.imdb_id || raw.external_ids?.imdb_id || null,
    homepage: raw.homepage || null,
    budget: raw.budget || null,
    revenue: raw.revenue || null,
    certification: usCert || null,
    spokenLanguages: (raw.spoken_languages || []).map((l) => l.english_name || l.name),
    productionCompanies: (raw.production_companies || []).map((c) => ({
      id: c.id,
      name: c.name,
      logoPath: c.logo_path || null,
      originCountry: c.origin_country || null,
    })),
    productionCountries: (raw.production_countries || []).map((c) => c.name),
    collection: raw.belongs_to_collection
      ? { id: raw.belongs_to_collection.id, name: raw.belongs_to_collection.name }
      : null,
    ...credits,
    videos: normalizeVideos(raw.videos),
    recommendations: raw.recommendations ? normalizeList(raw.recommendations, 'movie').results : [],
    similar: raw.similar ? normalizeList(raw.similar, 'movie').results : [],
  };
}

export function normalizeTvDetails(raw) {
  const base = normalizeMedia(raw, 'tv');
  const credits = normalizeCredits(raw.aggregate_credits || raw.credits);
  const usRating = raw.content_ratings?.results?.find((r) => r.iso_3166_1 === 'US')?.rating;
  return {
    ...base,
    tagline: raw.tagline || '',
    status: raw.status || null,
    type: raw.type || null,
    genres: raw.genres || [],
    imdbId: raw.external_ids?.imdb_id || null,
    homepage: raw.homepage || null,
    certification: usRating || null,
    episodeRuntime: raw.episode_run_time?.[0] || raw.last_episode_to_air?.runtime || null,
    numberOfSeasons: raw.number_of_seasons ?? null,
    numberOfEpisodes: raw.number_of_episodes ?? null,
    lastAirDate: raw.last_air_date || null,
    inProduction: Boolean(raw.in_production),
    createdBy: (raw.created_by || []).map((c) => ({ id: c.id, name: c.name, profilePath: c.profile_path || null })),
    networks: (raw.networks || []).map((n) => ({ id: n.id, name: n.name, logoPath: n.logo_path || null })),
    productionCompanies: (raw.production_companies || []).map((c) => ({
      id: c.id,
      name: c.name,
      logoPath: c.logo_path || null,
      originCountry: c.origin_country || null,
    })),
    spokenLanguages: (raw.spoken_languages || []).map((l) => l.english_name || l.name),
    seasons: (raw.seasons || [])
      .filter((s) => s.season_number > 0 || (raw.seasons || []).length === 1)
      .map((s) => ({
        id: s.id,
        seasonNumber: s.season_number,
        name: s.name,
        overview: s.overview || '',
        posterPath: s.poster_path || null,
        airDate: s.air_date || null,
        episodeCount: s.episode_count ?? 0,
        rating: round1(s.vote_average),
      })),
    nextEpisode: raw.next_episode_to_air
      ? {
          name: raw.next_episode_to_air.name,
          airDate: raw.next_episode_to_air.air_date,
          seasonNumber: raw.next_episode_to_air.season_number,
          episodeNumber: raw.next_episode_to_air.episode_number,
        }
      : null,
    ...credits,
    videos: normalizeVideos(raw.videos),
    recommendations: raw.recommendations ? normalizeList(raw.recommendations, 'tv').results : [],
    similar: raw.similar ? normalizeList(raw.similar, 'tv').results : [],
  };
}

export function normalizeSeason(raw, tvId) {
  return {
    tvId,
    id: raw.id,
    seasonNumber: raw.season_number,
    name: raw.name,
    overview: raw.overview || '',
    posterPath: raw.poster_path || null,
    airDate: raw.air_date || null,
    episodes: (raw.episodes || []).map((e) => ({
      id: e.id,
      episodeNumber: e.episode_number,
      name: e.name,
      overview: e.overview || '',
      airDate: e.air_date || null,
      runtime: e.runtime || null,
      stillPath: e.still_path || null,
      rating: round1(e.vote_average),
      voteCount: e.vote_count ?? 0,
    })),
  };
}

export function normalizePersonDetails(raw) {
  const credits = raw.combined_credits || {};
  const seen = new Set();
  const all = [...(credits.cast || []), ...(credits.crew || [])]
    .filter((c) => c.media_type === 'movie' || c.media_type === 'tv')
    .filter((c) => {
      const k = `${c.media_type}-${c.id}`;
      return seen.has(k) ? false : seen.add(k);
    });
  return {
    id: raw.id,
    name: raw.name,
    biography: raw.biography || '',
    birthday: raw.birthday || null,
    deathday: raw.deathday || null,
    placeOfBirth: raw.place_of_birth || null,
    profilePath: raw.profile_path || null,
    knownForDepartment: raw.known_for_department || null,
    imdbId: raw.imdb_id || null,
    credits: all
      .map((c) => ({ ...normalizeMedia(c), role: c.character || c.job || '' }))
      .filter((c) => !c.adult)
      .sort((a, b) => b.popularity - a.popularity)
      .slice(0, 60),
  };
}
