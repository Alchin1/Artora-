import { ButtonLink } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <section className="container-page flex min-h-[80vh] flex-col items-center justify-center pt-24 text-center">
      <div className="frame-light grid aspect-[4/5] w-40 place-items-center bg-canvas">
        <span className="display text-6xl text-taupe">404</span>
      </div>
      <h1 className="display mt-12 text-6xl md:text-7xl">
        An empty <em>wall.</em>
      </h1>
      <p className="mt-5 max-w-md text-graphite">
        The work you&apos;re looking for has been moved, loaned out, or never existed. Let us walk you back.
      </p>
      <div className="mt-10 flex flex-wrap justify-center gap-3">
        <ButtonLink href="/gallery" arrow>
          Explore Gallery
        </ButtonLink>
        <ButtonLink href="/" variant="outline">
          Return home
        </ButtonLink>
      </div>
    </section>
  );
}
