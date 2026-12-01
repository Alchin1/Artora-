import type { Metadata } from "next";
import { Suspense } from "react";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { ContactForm } from "@/components/contact/ContactForm";
import { PageHero } from "@/components/ui/PageHero";
import { Reveal } from "@/components/ui/Reveal";
import { SocialLinks } from "@/components/ui/SocialLinks";

export const metadata: Metadata = {
  title: "Contact",
  description: "Get in touch with the Artora team about acquisitions, artist submissions, press or partnerships.",
};

// Demo contact details — Artora is fictional.
const details = [
  { icon: Mail, label: "Email", value: "hello@artora.example", href: "mailto:hello@artora.example" },
  { icon: Phone, label: "Phone", value: "+33 1 00 00 00 00", href: "tel:+33100000000" },
  { icon: MapPin, label: "Studio", value: "14 Rue des Arts, 75003 Paris" },
  { icon: Clock, label: "Studio hours", value: "Mon – Fri, 10:00 – 18:00 CET" },
];

export default function ContactPage() {
  return (
    <>
      <PageHero
        eyebrow="Contact"
        title={
          <>
            Let&apos;s talk <em>about art.</em>
          </>
        }
        intro="Questions about a work, an exhibition, a school visit or a partnership? Send us a note and the right person will reply."
      />

      <section className="container-page grid gap-16 pb-24 lg:grid-cols-12">
        <Reveal className="lg:col-span-7">
          {/* The form reads ?artwork= from the URL, so it renders in the browser. */}
          <Suspense fallback={<div className="h-[520px] animate-pulse bg-canvas" aria-hidden />}>
            <ContactForm />
          </Suspense>
        </Reveal>

        <Reveal delay={0.1} className="lg:col-span-4 lg:col-start-9">
          <ul className="divide-y divide-ink/10 border-y border-ink/10">
            {details.map(({ icon: Icon, label, value, href }) => (
              <li key={label} className="flex gap-4 py-5">
                <Icon className="mt-0.5 size-4 shrink-0 text-taupe" strokeWidth={1.5} />
                <div>
                  <p className="eyebrow">{label}</p>
                  {href ? (
                    <a href={href} className="link-underline mt-1.5 inline-block pb-0.5 text-sm">
                      {value}
                    </a>
                  ) : (
                    <p className="mt-1.5 text-sm">{value}</p>
                  )}
                </div>
              </li>
            ))}
          </ul>
          <p className="eyebrow mt-10">Follow</p>
          <SocialLinks className="mt-4" />
          <p className="mt-10 text-xs text-taupe">Demo details — this studio and its contact information are fictional.</p>
        </Reveal>
      </section>

      {/* Map placeholder */}
      <section className="container-page pb-28">
        <Reveal>
          <div className="relative h-[380px] overflow-hidden bg-canvas" role="img" aria-label="Map placeholder showing the Artora studio in Paris">
            <svg className="absolute inset-0 size-full" preserveAspectRatio="xMidYMid slice" viewBox="0 0 1200 380" aria-hidden>
              <rect width="1200" height="380" fill="#ebe6dc" />
              <path d="M-20 250 C 200 200, 380 300, 600 240 S 1000 160, 1220 210" fill="none" stroke="#cfd6d6" strokeWidth="38" />
              {[...Array(14)].map((_, i) => (
                <line key={`v${i}`} x1={i * 92} y1="0" x2={i * 92 + 60} y2="380" stroke="#ddd6ca" strokeWidth={i % 4 === 0 ? 7 : 2} />
              ))}
              {[...Array(6)].map((_, i) => (
                <line key={`h${i}`} x1="0" y1={i * 70 + 20} x2="1200" y2={i * 70 - 10} stroke="#ddd6ca" strokeWidth={i % 3 === 0 ? 6 : 2} />
              ))}
              <rect x="430" y="60" width="140" height="90" fill="#dfe3d6" />
              <rect x="820" y="270" width="180" height="80" fill="#dfe3d6" />
            </svg>
            <div className="absolute left-1/2 top-[42%] -translate-x-1/2 -translate-y-full">
              <div className="relative flex flex-col items-center">
                <div className="whitespace-nowrap bg-ink px-4 py-2.5 text-xs text-paper shadow-lg">Artora Studio · Le Marais</div>
                <div className="h-6 w-px bg-ink" />
                <span className="size-3 rounded-full bg-accent ring-4 ring-accent/20" />
              </div>
            </div>
            <p className="absolute bottom-4 right-4 bg-paper/80 px-3 py-1.5 text-[11px] text-taupe backdrop-blur">Map placeholder</p>
          </div>
        </Reveal>
      </section>
    </>
  );
}
