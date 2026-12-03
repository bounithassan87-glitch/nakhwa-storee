import { type SelectHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

interface Props extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
}

export function Select({ label, className, children, ...rest }: Props) {
  return (
    <label className="block">
      {label && <span className="mb-1.5 block text-sm font-medium text-ink">{label}</span>}
      <select
        className={cn(
          "h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink outline-none transition hover:border-faint/60 focus:border-brand focus:ring-4 focus:ring-brand/10",
          className,
        )}
        {...rest}
      >
        {children}
      </select>
    </label>
  );
}
