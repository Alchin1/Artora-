import { Info } from "lucide-react";
import { cn } from "@/lib/utils";

/** Small inline note, by default crediting the source of the collection. */
export function Notice({ className, children }: { className?: string; children?: React.ReactNode }) {
  return (
    <p className={cn("inline-flex items-start gap-2 text-xs leading-relaxed text-taupe", className)}>
      <Info className="mt-0.5 size-3.5 shrink-0" strokeWidth={1.5} />
      <span>
        {children ?? (
          <>
            Public-domain works from the{" "}
            <a href="https://www.artic.edu/open-access" target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-ink">
              Art Institute of Chicago
            </a>{" "}
            (CC0).
          </>
        )}
      </span>
    </p>
  );
}
