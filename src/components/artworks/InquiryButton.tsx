"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/Button";

/** Demo-only: acknowledges an inquiry without sending anything. */
export function InquiryButton({ title, available }: { title: string; available: boolean }) {
  const [sent, setSent] = useState(false);
  return (
    <Button
      onClick={() => setSent(true)}
      disabled={sent}
      variant={sent ? "outline" : "solid"}
      arrow={!sent}
      aria-live="polite"
      aria-label={sent ? `Inquiry noted for ${title}` : undefined}
    >
      {sent ? (
        <>
          <Check className="size-3.5" /> Inquiry noted
        </>
      ) : available ? (
        "Inquire to acquire"
      ) : (
        "Request a viewing"
      )}
    </Button>
  );
}
