import type { ReactNode } from "react";
import { Frame } from "lucide-react";

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center border border-dashed border-ink/15 px-6 py-24 text-center">
      <Frame className="size-8 text-taupe" strokeWidth={1} />
      <p className="display mt-6 text-3xl">{title}</p>
      {children && <div className="mt-3 max-w-sm text-sm text-graphite">{children}</div>}
    </div>
  );
}
