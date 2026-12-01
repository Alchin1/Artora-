import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

type Variant = "solid" | "outline" | "ghost" | "light";

const variants: Record<Variant, string> = {
  solid: "bg-ink text-paper hover:bg-graphite",
  outline: "border border-ink/20 text-ink hover:border-ink hover:bg-ink hover:text-paper",
  ghost: "text-ink px-0! hover:text-graphite",
  light: "bg-paper text-ink hover:bg-white",
};

const base =
  "group inline-flex items-center justify-center gap-2 rounded-full px-6 py-3.5 text-[13px] tracking-wide transition-all duration-500 ease-gallery disabled:pointer-events-none disabled:opacity-50";

interface Common {
  variant?: Variant;
  arrow?: boolean;
  className?: string;
  children: ReactNode;
}

const Arrow = () => (
  <ArrowRight className="size-3.5 transition-transform duration-500 ease-gallery group-hover:translate-x-1" />
);

export function ButtonLink({
  variant = "solid",
  arrow,
  className,
  children,
  ...props
}: Common & ComponentProps<typeof Link>) {
  return (
    <Link className={cn(base, variants[variant], className)} {...props}>
      {children}
      {arrow && <Arrow />}
    </Link>
  );
}

export function Button({
  variant = "solid",
  arrow,
  className,
  children,
  ...props
}: Common & ComponentProps<"button">) {
  return (
    <button className={cn(base, variants[variant], className)} {...props}>
      {children}
      {arrow && <Arrow />}
    </button>
  );
}
