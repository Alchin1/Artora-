import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  className?: string;
}

/** A native select, styled to match the editorial UI. */
export function FilterSelect({ label, value, onChange, options, className }: Props) {
  return (
    <label className={cn("relative block", className)}>
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          "h-11 w-full cursor-pointer appearance-none rounded-full border bg-transparent pl-5 pr-10 text-[13px] transition-colors focus:border-ink focus:outline-none",
          value ? "border-ink text-ink" : "border-ink/15 text-graphite hover:border-ink/40",
        )}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-4 top-1/2 size-3.5 -translate-y-1/2 text-taupe" />
    </label>
  );
}
