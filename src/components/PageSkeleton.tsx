/** Shown the moment a signed-in page is opened, while its data loads, so a click never feels ignored. */
export function PageSkeleton({ label }: { label: string }) {
  return (
    <main className="mx-auto max-w-7xl px-5 pb-24 pt-28 md:px-8 md:pt-36" aria-busy="true">
      <p className="eyebrow">{label}</p>
      <div className="mt-4 h-14 w-2/3 max-w-md animate-pulse rounded-2xl bg-coal md:h-20" />
      <div className="mt-10 grid gap-4 md:grid-cols-3">
        {[0, 1, 2].map((i) => <div key={i} className="h-40 animate-pulse rounded-3xl border border-line bg-coal/60" />)}
      </div>
      <p className="sr-only" role="status">Loading…</p>
    </main>
  );
}
