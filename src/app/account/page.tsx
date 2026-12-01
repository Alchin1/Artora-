import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DeleteAccountForm, PasswordForm, ProfileForm } from "@/components/account/AccountForms";
import { listForUser } from "@/lib/server/community";
import { requirePageUser } from "@/lib/server/page-auth";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Profile & settings", robots: { index: false } };

export default function AccountPage() {
  return (
    <section className="container-page pb-28 pt-28 md:pt-36">
      <Suspense fallback={<div className="h-[600px] animate-pulse rounded-2xl bg-canvas" role="status" aria-label="Loading your profile" />}>
        <Account />
      </Suspense>
    </section>
  );
}

async function Account() {
  const user = await requirePageUser("/account");
  const works = await listForUser(user.id);
  return (
    <>
      <p className="eyebrow">Your account</p>
      <h1 className="display mt-4 text-6xl md:text-7xl">
        Profile &amp; <em>settings.</em>
      </h1>
      <p className="mt-5 text-[15px] text-graphite">
        Member since {formatDate(user.createdAt)} ·{" "}
        <Link href="/my-artworks" className="link-underline pb-0.5 text-ink">
          {works.length} {works.length === 1 ? "artwork" : "artworks"}
        </Link>
        {user.isAdmin && (
          <>
            {" "}
            ·{" "}
            <Link href="/admin/moderation" className="link-underline pb-0.5 text-ink">
              Administrator
            </Link>
          </>
        )}
      </p>
      <div className="mt-12">
        <ProfileForm initial={{ displayName: user.displayName, bio: user.bio, location: user.location, website: user.website, email: user.email }} />
        <PasswordForm />
        <DeleteAccountForm artworkCount={works.length} />
      </div>
    </>
  );
}
