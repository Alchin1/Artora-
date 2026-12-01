import type { ReactNode } from "react";
import { Reveal } from "./Reveal";

interface Props {
  eyebrow: string;
  title: ReactNode;
  intro?: ReactNode;
  children?: ReactNode;
}

/** Editorial page header used at the top of every inner page. */
export function PageHero({ eyebrow, title, intro, children }: Props) {
  return (
    <section className="container-page pb-14 pt-32 md:pb-20 md:pt-44">
      <Reveal>
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="display mt-5 max-w-5xl text-6xl md:text-8xl">{title}</h1>
      </Reveal>
      {intro && (
        <Reveal delay={0.1}>
          <p className="mt-8 max-w-2xl text-base leading-relaxed text-graphite md:text-lg">{intro}</p>
        </Reveal>
      )}
      {children}
    </section>
  );
}
