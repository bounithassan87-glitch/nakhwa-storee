import { useEffect, useState } from "react";
import {
  AlarmClock,
  CalendarClock,
  CheckCircle2,
  Copy,
  PhoneMissed,
  PhoneOff,
  XCircle,
  Ban,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/format";
import { FOLLOW_UP_STATUSES, STATUS_META } from "../status";
import type { Order, OrderStatus } from "../types";
import type { StatusChangeOptions } from "../api";

interface Action {
  status: OrderStatus;
  label: string;
  icon: LucideIcon;
  style: string;
}

const PRIMARY: Action[] = [
  { status: "CONFIRMED", label: "تأكيد الطلب", icon: CheckCircle2, style: "border-success/30 bg-success-soft text-success hover:border-success" },
  { status: "NO_ANSWER", label: "ما جاوبش", icon: PhoneMissed, style: "border-warning/30 bg-warning-soft text-warning hover:border-warning" },
  { status: "CALL_BACK", label: "عاود الاتصال", icon: AlarmClock, style: "border-gold/40 bg-gold-soft text-[#8a5a00] hover:border-gold" },
  { status: "POSTPONED", label: "مؤجل", icon: CalendarClock, style: "border-gold/40 bg-gold-soft text-[#8a5a00] hover:border-gold" },
];

const SECONDARY: Action[] = [
  { status: "WRONG_NUMBER", label: "رقم غالط", icon: PhoneOff, style: "text-danger hover:bg-danger-soft" },
  { status: "DUPLICATE", label: "مكرر", icon: Copy, style: "text-muted hover:bg-bg" },
  { status: "CANCELLED", label: "ألغى الطلب", icon: XCircle, style: "text-danger hover:bg-danger-soft" },
  { status: "REJECTED", label: "رفض", icon: Ban, style: "text-danger hover:bg-danger-soft" },
];

/** Local "YYYY-MM-DDTHH:mm" for a datetime-local input. */
function toLocalInput(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function preset(kind: "1h" | "3h" | "tomorrow" | "2d"): string {
  const d = new Date();
  if (kind === "1h") d.setHours(d.getHours() + 1);
  else if (kind === "3h") d.setHours(d.getHours() + 3);
  else {
    d.setDate(d.getDate() + (kind === "tomorrow" ? 1 : 2));
    d.setHours(10, 0, 0, 0);
  }
  return toLocalInput(d);
}

const PRESETS: { key: "1h" | "3h" | "tomorrow" | "2d"; label: string }[] = [
  { key: "1h", label: "من بعد ساعة" },
  { key: "3h", label: "من بعد 3 سوايع" },
  { key: "tomorrow", label: "غدا 10:00" },
  { key: "2d", label: "من بعد يومين" },
];

/**
 * The call-centre panel: everything that can happen when the shop calls a
 * customer to confirm. Each choice opens a short confirm step with an optional
 * note (and a date for call-backs), so nothing changes on a stray click.
 */
export function ConfirmationPanel({
  order,
  busy,
  onChange,
}: {
  order: Order;
  busy: boolean;
  onChange: (status: OrderStatus, opts: StatusChangeOptions) => Promise<void> | void;
}) {
  const [picked, setPicked] = useState<OrderStatus | null>(null);
  const [note, setNote] = useState("");
  const [when, setWhen] = useState(preset("1h"));

  // A different order → start clean.
  useEffect(() => {
    setPicked(null);
    setNote("");
  }, [order.id]);

  const needsDate = picked != null && FOLLOW_UP_STATUSES.includes(picked);
  const attempts = order.callAttempts ?? 0;
  const due = order.followUpAt && new Date(order.followUpAt).getTime() <= Date.now();

  async function submit() {
    if (!picked) return;
    await onChange(picked, {
      note: note.trim() || undefined,
      followUpAt: needsDate && when ? new Date(when).toISOString() : undefined,
    });
    setPicked(null);
    setNote("");
  }

  return (
    <section className="rounded-2xl border border-line bg-bg/60 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-ink">نتيجة الاتصال</h3>
        <div className="flex flex-wrap gap-1.5 text-xs">
          {attempts > 0 && (
            <span className="rounded-full bg-warning-soft px-2 py-0.5 font-medium text-warning">
              {attempts} {attempts === 1 ? "محاولة" : "محاولات"} بلا جواب
            </span>
          )}
          {order.followUpAt && (
            <span
              className={cn(
                "rounded-full px-2 py-0.5 font-medium",
                due ? "bg-danger-soft text-danger" : "bg-gold-soft text-[#8a5a00]",
              )}
            >
              {due ? "وقت الاتصال: دابا" : "اتصال: " + formatDate(order.followUpAt)}
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {PRIMARY.map((a) => (
          <button
            key={a.status}
            type="button"
            disabled={busy}
            onClick={() => setPicked(a.status)}
            className={cn(
              "flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors disabled:opacity-50",
              a.style,
              picked === a.status && "ring-2 ring-offset-1 ring-current",
            )}
          >
            <a.icon className="h-4 w-4" />
            {a.status === "NO_ANSWER" && attempts > 0 ? `ما جاوبش (${attempts + 1})` : a.label}
          </button>
        ))}
      </div>

      <div className="mt-2 flex flex-wrap gap-1">
        {SECONDARY.map((a) => (
          <button
            key={a.status}
            type="button"
            disabled={busy}
            onClick={() => setPicked(a.status)}
            className={cn(
              "flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors disabled:opacity-50",
              a.style,
              picked === a.status && "bg-surface ring-1 ring-line",
            )}
          >
            <a.icon className="h-3.5 w-3.5" />
            {a.label}
          </button>
        ))}
      </div>

      {picked && (
        <div className="mt-3 space-y-3 rounded-xl border border-line bg-surface p-3 animate-fade-in">
          <p className="text-sm text-ink">
            غادي تولي المرحلة: <span className="font-semibold">{STATUS_META[picked].label}</span>
            {picked === "CONFIRMED" && (
              <span className="mt-0.5 block text-xs text-muted">كيتصيفط واتساب التأكيد للزبون أوتوماتيكيا.</span>
            )}
          </p>

          {needsDate && (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted" htmlFor="follow-up-at">
                إمتى نعاودو نتاصلو؟
              </label>
              <div className="mb-2 flex flex-wrap gap-1">
                {PRESETS.map((p) => (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => setWhen(preset(p.key))}
                    className="rounded-lg border border-line px-2 py-1 text-xs font-medium text-muted hover:border-brand/40 hover:text-ink"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <input
                id="follow-up-at"
                type="datetime-local"
                value={when}
                onChange={(e) => setWhen(e.target.value)}
                className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink outline-none focus:border-brand focus:ring-4 focus:ring-brand/10"
              />
            </div>
          )}

          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={500}
            rows={2}
            placeholder="ملاحظة داخلية (اختيارية)…"
            className="w-full resize-none rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink outline-none placeholder:text-faint focus:border-brand focus:ring-4 focus:ring-brand/10"
          />

          <div className="flex gap-2">
            <Button size="sm" className="flex-1" disabled={busy || (needsDate && !when)} onClick={() => void submit()}>
              {busy ? "كيتسجل…" : "تسجيل"}
            </Button>
            <Button size="sm" variant="secondary" disabled={busy} onClick={() => setPicked(null)}>
              رجوع
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
