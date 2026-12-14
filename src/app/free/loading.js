export default function Loading() {
  return (
    <div className="container-vault pt-24 sm:pt-28" aria-busy="true" aria-label="Loading free movies">
      <div className="skeleton mb-3 h-5 w-36" />
      <div className="skeleton mb-2 h-12 w-72" />
      <div className="skeleton mb-8 h-4 w-full max-w-xl" />
      <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {Array.from({ length: 15 }, (_, i) => (
          <div key={i}>
            <div className="skeleton aspect-video rounded-lg" />
            <div className="skeleton mt-2 h-4 w-3/4" />
          </div>
        ))}
      </div>
    </div>
  );
}
