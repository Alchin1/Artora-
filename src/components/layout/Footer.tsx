import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "./Logo";
import { navLinks } from "./nav-links";
import { SocialLinks } from "@/components/ui/SocialLinks";
import { HomeCredit } from "./HomeCredit";

export function Footer() {
  return (
    <footer className="mt-auto bg-ink text-paper">
      <div className="container-page grid gap-14 py-20 md:grid-cols-12">
        <div className="md:col-span-5">
          <Logo inverted className="text-paper" />
          <p className="display mt-8 max-w-sm text-4xl text-paper/90">
            A gallery without walls, <em className="text-[#c99a62]">open always.</em>
          </p>
        </div>

        <div className="grid grid-cols-2 gap-10 sm:grid-cols-3 md:col-span-7">
          <div>
            <p className="eyebrow !text-paper/50">Explore</p>
            <ul className="mt-5 space-y-3 text-sm text-paper/80">
              {navLinks.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="link-underline hover:text-paper">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="eyebrow !text-paper/50">Visit</p>
            <address className="mt-5 space-y-3 text-sm not-italic text-paper/80">
              <p>Open 24 hours, online</p>
              <p>Studio · 14 Rue des Arts, Paris</p>
              <p>
                <a href="mailto:hello@artora.example" className="link-underline hover:text-paper">
                  hello@artora.example
                </a>
              </p>
            </address>
          </div>
          <div className="col-span-2 sm:col-span-1">
            <p className="eyebrow !text-paper/50">Follow</p>
            <SocialLinks className="mt-5" tone="dark" />
          </div>
        </div>
      </div>

      <div className="border-t border-paper/10">
        <div className="container-page flex flex-col gap-2 py-6 text-xs text-paper/50 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © 2026 Artora, a portfolio project. Artworks: public domain, courtesy of the{" "}
            <a href="https://www.artic.edu/open-access" target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-paper">
              Art Institute of Chicago
            </a>
            .
          </p>
          <p>Designed for slow looking.</p>
        </div>
        <Suspense fallback={null}>
          <HomeCredit />
        </Suspense>
      </div>
    </footer>
  );
}
