import { CheckCircle2, Clock, XCircle } from "lucide-react";
import type { ArtworkStatus } from "@/lib/accounts";
import { statusLabel } from "@/lib/community-shared";
import { cn } from "@/lib/utils";

const styles: Record<ArtworkStatus, { icon: typeof Clock; cls: string }> = {
  pending: { icon: Clock, cls: "bg-[#f3ead8] text-[#7a5a1f]" },
  approved: { icon: CheckCircle2, cls: "bg-[#e3eedf] text-[#2f5a2a]" },
  rejected: { icon: XCircle, cls: "bg-accent/10 text-accent" },
};

export function StatusBadge({ status, className }: { status: ArtworkStatus; className?: string }) {
  const { icon: Icon, cls } = styles[status];
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium tracking-wide", cls, className)}>
      <Icon className="size-3.5" strokeWidth={1.75} /> {statusLabel[status]}
    </span>
  );
}
