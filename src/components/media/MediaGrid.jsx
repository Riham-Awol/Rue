import PosterCard from './PosterCard';

export default function MediaGrid({ items, renderSubtitle }) {
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
      {items.map((item, i) => (
        <li key={`${item.mediaType}-${item.id}-${i}`}>
          <PosterCard item={item} priority={i < 6} subtitle={renderSubtitle?.(item)} />
        </li>
      ))}
    </ul>
  );
}
