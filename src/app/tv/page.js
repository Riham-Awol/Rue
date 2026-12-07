import DiscoverPage from '@/components/discover/DiscoverPage';

export const metadata = { title: 'Discover TV Shows' };

export default function TvIndexPage({ searchParams }) {
  return <DiscoverPage mediaType="tv" searchParams={searchParams} title="TV Shows" description="Series from around the world" />;
}
