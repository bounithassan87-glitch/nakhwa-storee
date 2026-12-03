import { AlarmClock, PhoneMissed } from "lucide-react";
import { cn } from "@/lib/cn";
import type { Order } from "../types";

const timeFmt = new Intl.DateTimeFormat("ar-MA", { weekday: "short", hour: "2-digit", minute: "2-digit" });

/** One line under the stage badge: unanswered calls and when to call again. */
export function StageHint({ order }: { order: Order }) {
  const attempts = order.callAttempts ?? 0;
  const follow = order.followUpAt ? new Date(order.followUpAt) : null;
  if (!attempts && !follow) return null;
  const due = follow != null && follow.getTime() <= Date.now();

  return (
    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-medium">
      {attempts > 0 && (
        <span className="inline-flex items-center gap-1 text-warning">
          <PhoneMissed className="h-3 w-3" />
          {attempts}
        </span>
      )}
      {follow && (
        <span className={cn("inline-flex items-center gap-1", due ? "text-danger" : "text-[#8a5a00]")}>
          <AlarmClock className="h-3 w-3" />
          {due ? "دابا" : timeFmt.format(follow)}
        </span>
      )}
    </div>
  );
}
