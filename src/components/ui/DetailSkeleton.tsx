/** Placeholder shown while an artwork or artist page streams in. */
export function DetailSkeleton({ label }: { label: string }) {
  return (
    <div className="container-page animate-pulse pb-24 pt-24 md:pt-28" role="status" aria-label={label}>
      <div className="h-4 w-28 rounded bg-stone" />
      <div className="mt-8 grid gap-12 lg:grid-cols-12 lg:gap-16">
        <div className="min-h-[60vh] bg-canvas lg:col-span-7" />
        <div className="space-y-5 lg:col-span-5 lg:pt-8">
          <div className="h-3 w-32 rounded bg-stone" />
          <div className="h-14 w-4/5 rounded bg-stone" />
          <div className="h-5 w-1/2 rounded bg-stone" />
          <div className="mt-10 h-40 rounded bg-canvas" />
        </div>
      </div>
    </div>
  );
}
