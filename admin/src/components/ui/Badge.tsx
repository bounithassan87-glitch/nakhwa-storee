import { type ReactNode } from "react";
import { cn } from "@/lib/cn";

type Tone = "neutral" | "success" | "warning" | "danger" | "brand" | "gold";

const tones: Record<Tone, string> = {
  neutral: "bg-bg text-muted ring-1 ring-inset ring-line",
  success: "bg-success-soft text-success ring-1 ring-inset ring-success/15",
  warning: "bg-warning-soft text-warning ring-1 ring-inset ring-warning/15",
  danger: "bg-danger-soft text-danger ring-1 ring-inset ring-danger/15",
  brand: "bg-brand-soft text-brand-dark ring-1 ring-inset ring-brand/15",
  gold: "bg-gold-soft text-[#8a5a00] ring-1 ring-inset ring-gold/25",
};

export function Badge({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold leading-5", tones[tone])}>
      {children}
    </span>
  );
}
