import { AlarmClock } from "lucide-react";
import { cn } from "@/lib/cn";
import { STAGE_TABS } from "../status";
import type { OrderStatus } from "../types";

/**
 * One tab per stage of the order journey, each with how many orders are in it.
 * Counts cover every order (they ignore the search and date filters), so the
 * tabs always answer "how much work is waiting where".
 */
export function StageTabs({
  active,
  onChange,
  counts,
  dueFollowUps,
  dueOnly,
  onDueOnly,
}: {
  active: string;
  onChange: (key: string) => void;
  counts: Partial<Record<OrderStatus, number>>;
  dueFollowUps: number;
  dueOnly: boolean;
  onDueOnly: (v: boolean) => void;
}) {
  const total = Object.values(counts).reduce((a, b) => a + (b ?? 0), 0);
  const countFor = (statuses: OrderStatus[]) =>
    statuses.length === 0 ? total : statuses.reduce((a, s) => a + (counts[s] ?? 0), 0);

  return (
    <div className="mb-4 flex flex-wrap items-center gap-2">
      <div className="-mx-1 flex max-w-full gap-1 overflow-x-auto rounded-2xl border border-line bg-surface p-1 shadow-card">
        {STAGE_TABS.map((t) => {
          const n = countFor(t.statuses);
          const isActive = active === t.key && !dueOnly;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => {
                onDueOnly(false);
                onChange(t.key);
              }}
              className={cn(
                "flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                isActive ? "bg-brand text-ink shadow-sm" : "text-muted hover:bg-bg hover:text-ink",
              )}
              aria-pressed={isActive}
            >
              {t.label}
              <span
                className={cn(
                  "min-w-6 rounded-full px-1.5 text-center text-xs leading-5",
                  isActive
                    ? "bg-white/20 text-white"
                    : t.key === "new" && n > 0
                      ? "bg-warning-soft text-warning"
                      : "bg-bg text-faint",
                )}
              >
                {n.toLocaleString("ar-MA")}
              </span>
            </button>
          );
        })}
      </div>

      {dueFollowUps > 0 && (
        <button
          type="button"
          onClick={() => onDueOnly(!dueOnly)}
          className={cn(
            "flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium transition-colors",
            dueOnly
              ? "border-gold bg-gold text-sidebar"
              : "border-gold/40 bg-gold-soft text-[#8a5a00] hover:border-gold",
          )}
          aria-pressed={dueOnly}
          title="طلبات وصل وقت الاتصال بهم من جديد"
        >
          <AlarmClock className="h-4 w-4" />
          خاصهم اتصال دابا
          <span className="rounded-full bg-white/60 px-1.5 text-xs leading-5">{dueFollowUps}</span>
        </button>
      )}
    </div>
  );
}
