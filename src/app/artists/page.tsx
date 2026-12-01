import type { Metadata } from "next";
import { artists } from "@/lib/data";
import { PageHero } from "@/components/ui/PageHero";
import { ArtistDirectory } from "@/components/artists/ArtistDirectory";
import { Notice } from "@/components/ui/Notice";

export const metadata: Metadata = {
  title: "Artists",
  description: "Meet the painters and printmakers whose public-domain works hang in Artora.",
};

export default function ArtistsPage() {
  return (
    <>
      <PageHero
        eyebrow="Artists"
        title={
          <>
            Sixteen artists, <em>four centuries</em> of looking.
          </>
        }
        intro="From El Greco in Toledo to Kandinsky in Munich, the artists in our collection changed how the world is seen. Browse by discipline, or search by name, nationality or movement."
      >
        <Notice className="mt-6" />
      </PageHero>
      <section className="container-page pb-28">
        <ArtistDirectory artists={artists} />
      </section>
    </>
  );
}
