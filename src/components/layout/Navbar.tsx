"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { Logo } from "./Logo";
import { navLinks } from "./nav-links";
import { AccountMenu, MobileAccountLinks } from "./AccountMenu";
import { cn } from "@/lib/utils";

/** Reads the current path; rendered inside Suspense because dynamic routes resolve it at request time. */
export function NavbarWithPath() {
  return <Navbar pathname={usePathname()} />;
}

export function Navbar({ pathname }: { pathname: string }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close the mobile menu after navigating.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-all duration-500 ease-gallery",
        scrolled || open
          ? "border-b border-ink/5 bg-paper/85 backdrop-blur-xl"
          : "border-b border-transparent bg-transparent",
      )}
    >
      <nav className="container-page flex h-16 items-center justify-between md:h-20" aria-label="Main">
        <Logo />

        <ul className="hidden items-center gap-6 lg:flex xl:gap-9">
          {navLinks.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                aria-current={isActive(l.href) ? "page" : undefined}
                className="link-underline pb-1 text-[13px] tracking-wide text-graphite transition-colors hover:text-ink aria-[current=page]:text-ink"
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-3">
          <AccountMenu />
          <Link
            href="/gallery"
            className="group hidden items-center gap-1.5 rounded-full bg-ink px-5 py-2.5 text-[13px] text-paper transition-colors hover:bg-graphite sm:inline-flex lg:hidden xl:inline-flex"
          >
            Enter Gallery
            <ArrowUpRight className="size-3.5 transition-transform duration-500 ease-gallery group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </Link>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            className="grid size-10 place-items-center rounded-full border border-ink/10 lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
          >
            {open ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "100dvh" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-y-auto bg-paper pb-24 lg:hidden"
          >
            <ul className="container-page flex flex-col gap-1 pt-8">
              {[{ href: "/", label: "Home" }, ...navLinks].map((l, i) => (
                <motion.li
                  key={l.href}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 + i * 0.05, duration: 0.5 }}
                >
                  <Link
                    href={l.href}
                    className={cn(
                      "display block border-b border-ink/5 py-4 text-4xl",
                      isActive(l.href) && l.href !== "/" ? "italic" : "",
                    )}
                  >
                    {l.label}
                  </Link>
                </motion.li>
              ))}
            </ul>
            <div className="container-page">
              <MobileAccountLinks />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
