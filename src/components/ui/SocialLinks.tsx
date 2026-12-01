import { AtSign, Globe, Mail, Rss } from "lucide-react";
import { cn } from "@/lib/utils";

// Demo links only — Artora is a fictional gallery.
const socials = [
  { label: "Instagram", href: "https://instagram.com", icon: AtSign },
  { label: "Journal", href: "#", icon: Rss },
  { label: "Website", href: "#", icon: Globe },
  { label: "Email", href: "mailto:hello@artora.example", icon: Mail },
];

export function SocialLinks({ className, tone = "light" }: { className?: string; tone?: "light" | "dark" }) {
  return (
    <ul className={cn("flex gap-2.5", className)}>
      {socials.map(({ label, href, icon: Icon }) => (
        <li key={label}>
          <a
            href={href}
            aria-label={label}
            target={href.startsWith("http") ? "_blank" : undefined}
            rel={href.startsWith("http") ? "noreferrer" : undefined}
            className={cn(
              "grid size-10 place-items-center rounded-full border transition-colors duration-300",
              tone === "dark"
                ? "border-paper/15 text-paper/80 hover:bg-paper hover:text-ink"
                : "border-ink/10 text-graphite hover:bg-ink hover:text-paper",
            )}
          >
            <Icon className="size-4" strokeWidth={1.5} />
          </a>
        </li>
      ))}
    </ul>
  );
}
