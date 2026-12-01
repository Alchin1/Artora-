import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "@/components/account/AuthForm";
import { AuthLayout } from "@/components/account/AuthLayout";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to Artora to manage your artworks and profile.",
  robots: { index: false },
};

export default function SignInPage() {
  return (
    <AuthLayout
      artworkId="interior-the-music-room"
      eyebrow="Members"
      title={
        <>
          Welcome <em>back.</em>
        </>
      }
      intro="Sign in to share artwork in the Community Gallery and manage your works and profile."
    >
      <Suspense fallback={<div className="h-80 animate-pulse rounded-2xl bg-canvas" aria-hidden />}>
        <AuthForm mode="sign-in" />
      </Suspense>
    </AuthLayout>
  );
}
