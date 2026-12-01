"use client";

import { usePathname } from "next/navigation";

/** The creator credit, shown at the foot of the homepage only. */
export function HomeCredit() {
  if (usePathname() !== "/") return null;
  return (
    <div className="container-page pb-8">
      <p className="font-serif text-sm italic tracking-wide text-paper/60">Created by Alchin Daryabarijavad</p>
    </div>
  );
}
