import MediaRow from '@/components/media/MediaRow';
import { ErrorState } from '@/components/ui/States';
import { settle } from '@/lib/server-utils';

/** Async server component: loads a list and renders a row, or an inline error. */
export default async function ServerRow({ title, load, href, subtitle, ranked, eyebrow }) {
  const { data, error } = await settle(load());
  if (error) {
    return <ErrorState className="container-vault my-4" title={`${title} is unavailable`} message="The movie service didn't respond. Please refresh in a moment." />;
  }
  return <MediaRow title={title} items={data?.results || data || []} href={href} subtitle={subtitle} ranked={ranked} eyebrow={eyebrow} />;
}
