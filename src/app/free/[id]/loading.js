export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading film">
      <section className="bg-black pb-6 pt-20 lg:pt-24">
        <div className="container-vault">
          <div className="skeleton h-9 w-24 rounded-full" />
          <div className="mx-auto mt-4 w-full max-w-[calc((100svh-11rem)*16/9)]">
            <div className="skeleton aspect-video rounded-lg" />
          </div>
        </div>
      </section>
      <div className="container-vault mt-6 space-y-3">
        <div className="skeleton h-10 w-80" />
        <div className="skeleton h-4 w-48" />
        <div className="skeleton h-20 w-full max-w-3xl" />
      </div>
    </div>
  );
}
