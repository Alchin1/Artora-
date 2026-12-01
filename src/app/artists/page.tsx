import type { Metadata } from "next";
import { artists } from "@/lib/data";
import { PageHero } from "@/components/ui/PageHero";
import { ArtistDirectory } from "@/components/artists/ArtistDirectory";
import { DemoNotice } from "@/components/ui/DemoNotice";

export const metadata: Metadata = {
  title: "Artists",
  description: "Meet the painters, sculptors, photographers and draughtspeople exhibited at Artora.",
};

export default function ArtistsPage() {
  return (
    <>
      <PageHero
        eyebrow="Artists"
        title={
          <>
            Eight practices, <em>one devotion</em> to looking.
          </>
        }
        intro="From Kyoto ink to London bronze, our artists work slowly and with intent. Browse by discipline or search for a name, a city or a style."
      >
        <DemoNotice className="mt-6" />
      </PageHero>
      <section className="container-page pb-28">
        <ArtistDirectory artists={artists} />
      </section>
    </>
  );
}
