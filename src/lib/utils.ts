import { clsx, type ClassValue } from "clsx";

export const cn = (...inputs: ClassValue[]) => clsx(inputs);

export const lifespan = (a: { born: number; died: number }) => `${a.born}–${a.died}`;

const dateFmt = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

export const formatDate = (iso: string) => dateFmt.format(new Date(iso));

export const formatRange = (start: string, end: string) =>
  `${formatDate(start)} — ${formatDate(end)}`;
