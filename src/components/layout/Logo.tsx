import Link from "next/link";
import { cn } from "@/lib/utils";

/** The Artora mark: an "A" that doubles as a gallery archway. */
export function LogoMark({ className, inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={cn("size-8", className)}>
      <rect width="64" height="64" rx="14" fill="currentColor" />
      <path
        d="M18 48 L32 14 L46 48"
        fill="none"
        stroke={inverted ? "var(--color-ink)" : "var(--color-paper)"}
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M24.5 36 A9 9 0 0 1 39.5 36" fill="none" stroke="#c99a62" strokeWidth="3.2" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ className, inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    <Link href="/" className={cn("group flex items-center gap-2.5", className)} aria-label="Artora home">
      <LogoMark inverted={inverted} className="size-7 transition-transform duration-700 ease-gallery group-hover:rotate-[8deg]" />
      <span className="font-serif text-2xl tracking-tight">Artora</span>
    </Link>
  );
}
