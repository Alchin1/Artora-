"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Frame, LogOut, Plus, ShieldCheck, UserRound } from "lucide-react";
import { signOut, useSession } from "@/lib/session-client";
import { cn } from "@/lib/utils";

export const accountLinks = (isAdmin: boolean) => [
  { href: "/my-artworks", label: "My artworks", icon: Frame },
  { href: "/my-artworks/new", label: "Submit artwork", icon: Plus },
  { href: "/account", label: "Profile & settings", icon: UserRound },
  ...(isAdmin ? [{ href: "/admin/moderation", label: "Moderation", icon: ShieldCheck }] : []),
];

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");

function useSignOut() {
  const router = useRouter();
  return async () => {
    await signOut();
    router.push("/");
  };
}

/** Sign in and Sign up links, or the signed-in member menu (desktop navigation). */
export function AccountMenu() {
  const session = useSession();
  const doSignOut = useSignOut();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (session.status === "loading") return <span className="hidden h-10 w-24 lg:block" aria-hidden />;

  if (!session.user) {
    return (
      <div className="hidden items-center gap-4 lg:flex">
        <Link href="/sign-in" className="link-underline pb-1 text-[13px] tracking-wide text-graphite hover:text-ink">
          Sign in
        </Link>
        <Link
          href="/sign-up"
          className="rounded-full border border-ink/20 px-4 py-2.5 text-[13px] transition-colors hover:border-ink hover:bg-ink hover:text-paper"
        >
          Sign up
        </Link>
      </div>
    );
  }

  const user = session.user;
  return (
    <div ref={ref} className="relative hidden lg:block">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex items-center gap-2 rounded-full border border-ink/10 py-1 pl-1 pr-3 text-[13px] transition-colors hover:border-ink/30"
      >
        <span className="grid size-8 place-items-center rounded-full bg-ink text-[11px] font-medium text-paper">{initials(user.displayName)}</span>
        <span className="max-w-28 truncate">{user.displayName}</span>
        <ChevronDown className={cn("size-3.5 transition-transform", open && "rotate-180")} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="absolute right-0 top-full mt-2 w-60 overflow-hidden rounded-2xl border border-ink/10 bg-paper p-2 shadow-xl"
          >
            {accountLinks(user.isAdmin).map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                role="menuitem"
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm hover:bg-canvas"
              >
                <Icon className="size-4 text-taupe" strokeWidth={1.5} /> {label}
              </Link>
            ))}
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                void doSignOut();
              }}
              className="flex w-full items-center gap-3 rounded-xl border-t border-ink/5 px-3 py-2.5 text-left text-sm hover:bg-canvas"
            >
              <LogOut className="size-4 text-taupe" strokeWidth={1.5} /> Sign out
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Account links for the mobile menu. */
export function MobileAccountLinks() {
  const session = useSession();
  const doSignOut = useSignOut();
  if (session.status === "loading") return null;
  if (!session.user) {
    return (
      <div className="flex gap-3 pt-6">
        <Link href="/sign-in" className="flex-1 rounded-full border border-ink/20 py-3.5 text-center text-sm">
          Sign in
        </Link>
        <Link href="/sign-up" className="flex-1 rounded-full bg-ink py-3.5 text-center text-sm text-paper">
          Sign up
        </Link>
      </div>
    );
  }
  return (
    <div className="pt-6">
      <p className="eyebrow">Signed in as {session.user.displayName}</p>
      <ul className="mt-3 grid grid-cols-2 gap-2">
        {accountLinks(session.user.isAdmin).map(({ href, label }) => (
          <li key={href}>
            <Link href={href} className="block rounded-2xl border border-ink/10 px-4 py-3 text-sm">
              {label}
            </Link>
          </li>
        ))}
        <li>
          <button
            type="button"
            onClick={() => void doSignOut()}
            className="block w-full rounded-2xl border border-ink/10 px-4 py-3 text-left text-sm"
          >
            Sign out
          </button>
        </li>
      </ul>
    </div>
  );
}
