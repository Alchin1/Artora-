import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "@/components/account/AuthForm";
import { AuthLayout } from "@/components/account/AuthLayout";

export const metadata: Metadata = {
  title: "Create an account",
  description: "Join Artora to share your artwork in the Community Gallery.",
  robots: { index: false },
};

export default function SignUpPage() {
  return (
    <AuthLayout
      artworkId="the-childs-bath"
      eyebrow="Join Artora"
      title={
        <>
          Hang your work <em>beside the masters.</em>
        </>
      }
      intro="Create a free account to submit your own artwork. Every submission is reviewed by our team before it appears in the Community Gallery."
    >
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-canvas" aria-hidden />}>
        <AuthForm mode="sign-up" />
      </Suspense>
    </AuthLayout>
  );
}
