import { Info } from "lucide-react";
import { cn } from "@/lib/utils";

export function DemoNotice({ className, children }: { className?: string; children?: React.ReactNode }) {
  return (
    <p className={cn("inline-flex items-center gap-2 text-xs text-taupe", className)}>
      <Info className="size-3.5" strokeWidth={1.5} />
      {children ?? "Demo content — all artists and artworks are fictional."}
    </p>
  );
}
