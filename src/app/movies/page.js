import DiscoverPage from '@/components/discover/DiscoverPage';

export const metadata = { title: 'Discover Movies' };

export default function MoviesPage({ searchParams }) {
  return <DiscoverPage mediaType="movie" searchParams={searchParams} title="Movies" description="Filter by genre, year, rating and language" />;
}
