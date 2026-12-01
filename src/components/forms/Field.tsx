import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

interface Base {
  name: string;
  label: string;
  error?: string;
  hint?: ReactNode;
  className?: string;
}

const control = (error?: string) =>
  cn(
    "w-full border-b bg-transparent pb-3 pt-2 text-base transition-colors focus:outline-none disabled:opacity-60",
    error ? "border-accent" : "border-ink/20 focus:border-ink",
  );

function Wrapper({ name, label, error, hint, className, children }: Base & { children: ReactNode }) {
  const id = `field-${name}`;
  return (
    <div className={className}>
      <label htmlFor={id} className="eyebrow">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="mt-2 text-xs text-accent">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-2 text-xs text-taupe">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

const describedBy = (name: string, error?: string, hint?: ReactNode) =>
  error ? `field-${name}-error` : hint ? `field-${name}-hint` : undefined;

/** Text input in the editorial underline style used across Artora's forms. */
export function TextField({ name, label, error, hint, className, ...props }: Base & Omit<ComponentProps<"input">, "name">) {
  return (
    <Wrapper name={name} label={label} error={error} hint={hint} className={className}>
      <input
        id={`field-${name}`}
        name={name}
        aria-invalid={!!error}
        aria-describedby={describedBy(name, error, hint)}
        className={control(error)}
        {...props}
      />
    </Wrapper>
  );
}

export function TextArea({ name, label, error, hint, className, ...props }: Base & Omit<ComponentProps<"textarea">, "name">) {
  return (
    <Wrapper name={name} label={label} error={error} hint={hint} className={className}>
      <textarea
        id={`field-${name}`}
        name={name}
        aria-invalid={!!error}
        aria-describedby={describedBy(name, error, hint)}
        className={cn(control(error), "resize-y")}
        {...props}
      />
    </Wrapper>
  );
}

export function SelectField({
  name,
  label,
  error,
  hint,
  className,
  options,
  ...props
}: Base & Omit<ComponentProps<"select">, "name"> & { options: readonly string[] }) {
  return (
    <Wrapper name={name} label={label} error={error} hint={hint} className={className}>
      <select
        id={`field-${name}`}
        name={name}
        aria-invalid={!!error}
        aria-describedby={describedBy(name, error, hint)}
        className={cn(control(error), "cursor-pointer")}
        {...props}
      >
        <option value="" disabled>
          Choose…
        </option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </Wrapper>
  );
}

/** A form-level success or error message. */
export function FormMessage({ kind, children }: { kind: "error" | "success"; children: ReactNode }) {
  return (
    <p
      role={kind === "error" ? "alert" : "status"}
      className={cn(
        "rounded-xl px-4 py-3 text-sm",
        kind === "error" ? "bg-accent/10 text-accent" : "bg-[#e7efe4] text-[#2f5a2a]",
      )}
    >
      {children}
    </p>
  );
}
