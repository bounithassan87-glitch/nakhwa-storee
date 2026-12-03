import type { LucideIcon } from "lucide-react";
import { TrendingDown, TrendingUp } from "lucide-react";
import { Card } from "./Card";
import { cn } from "@/lib/cn";

type Accent = "brand" | "gold" | "info" | "danger";

const accents: Record<Accent, string> = {
  brand: "bg-brand-soft text-brand",
  gold: "bg-gold-soft text-[#8a5a00]",
  info: "bg-info-soft text-info",
  danger: "bg-danger-soft text-danger",
};

/**
 * One KPI tile. `delta` is a fraction (0.12 = +12%) against the previous
 * period; null/undefined hides the chip rather than showing a made-up 0%.
 */
export function StatCard({
  label,
  value,
  icon: Icon,
  hint,
  delta,
  accent = "brand",
  loading = false,
}: {
  label: string;
  value: string;
  icon: LucideIcon;
  hint?: string;
  delta?: number | null;
  accent?: Accent;
  loading?: boolean;
}) {
  const hasDelta = delta != null && Number.isFinite(delta);
  const up = hasDelta && delta >= 0;
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-muted">{label}</p>
        <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-xl", accents[accent])}>
          <Icon className="h-[18px] w-[18px]" />
        </span>
      </div>
      {loading ? (
        <div className="mt-3 h-8 w-28 animate-pulse rounded-lg bg-line/70" />
      ) : (
        <p className="mt-2 text-[1.65rem] font-semibold leading-tight tracking-tight text-ink">{value}</p>
      )}
      {(hint || (hasDelta && !loading)) && (
        <div className="mt-2 flex items-center gap-2 text-xs">
          {hasDelta && !loading && (
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium",
                up ? "bg-success-soft text-success" : "bg-danger-soft text-danger",
              )}
              dir="ltr"
            >
              {up ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
              {(up ? "+" : "") + Math.round(delta * 100) + "%"}
            </span>
          )}
          {hint && <span className="text-faint">{hint}</span>}
        </div>
      )}
    </Card>
  );
}
