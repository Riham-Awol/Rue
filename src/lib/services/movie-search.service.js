// Unified search across movies, TV shows, actors and directors.
import 'server-only';
import * as tmdb from './tmdb.service';

export async function searchCatalog({ q, type = 'multi', page = 1, year, limit }) {
  let result;
  if (type === 'director') {
    const people = await tmdb.search('person', { q, page });
    result = { ...people, results: people.results.filter((p) => p.knownForDepartment === 'Directing') };
  } else if (type === 'person') {
    const people = await tmdb.search('person', { q, page });
    result = { ...people, results: people.results.filter((p) => p.knownForDepartment !== 'Directing') };
    // keep directors in actor results only when nothing else matched
    if (!result.results.length) result = people;
  } else {
    result = await tmdb.search(type, { q, page, year });
  }
  // Year filter for multi search is applied locally (TMDB multi has no year param)
  if (year && type === 'multi') {
    result = { ...result, results: result.results.filter((r) => r.mediaType === 'person' || r.year === year) };
  }
  if (limit) result = { ...result, results: result.results.slice(0, limit) };
  return result;
}

/** Lightweight typeahead suggestions. */
export async function getSuggestions(q, limit = 8) {
  const res = await tmdb.search('multi', { q, page: 1 });
  return res.results
    .sort((a, b) => (b.popularity || 0) - (a.popularity || 0))
    .slice(0, limit)
    .map((r) =>
      r.mediaType === 'person'
        ? { id: r.id, mediaType: 'person', title: r.name, subtitle: r.knownForDepartment || 'Person', image: r.profilePath }
        : {
            id: r.id,
            mediaType: r.mediaType,
            title: r.title,
            subtitle: [r.mediaType === 'tv' ? 'TV Series' : 'Movie', r.year].filter(Boolean).join(' · '),
            image: r.posterPath,
          },
    );
}
