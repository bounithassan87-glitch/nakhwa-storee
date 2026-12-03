import {
  AlarmClock,
  Check,
  Loader2,
  Megaphone,
  MessageCircle,
  PackageCheck,
  Phone,
  PhoneMissed,
  Undo2,
  X,
  type LucideIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/cn";
import { formatDate, formatMoney, toWhatsApp } from "@/lib/format";
import { AWAITING_CONFIRMATION, STATUS_META, nextStatuses } from "../status";
import { sourceLabel } from "../source";
import type { Order, OrderStatus } from "../types";

interface Quick {
  status: OrderStatus;
  label: string;
  icon: LucideIcon;
  className: string;
}

// Big thumb-sized buttons, no menu to open — the BOUNIX order card recipe.
const CONFIRM: Quick = { status: "CONFIRMED", label: "تأكيد", icon: Check, className: "bg-emerald-600 text-white hover:bg-emerald-700" };
const NO_ANSWER: Quick = { status: "NO_ANSWER", label: "ما جاوبش", icon: PhoneMissed, className: "bg-amber-100 text-amber-900 hover:bg-amber-200" };
const CANCEL: Quick = { status: "CANCELLED", label: "إلغاء", icon: X, className: "bg-rose-50 text-rose-700 hover:bg-rose-100" };
const DELIVER: Quick = { status: "DELIVERED", label: "توصل", icon: PackageCheck, className: "bg-emerald-600 text-white hover:bg-emerald-700" };
const RETURN: Quick = { status: "RETURNED", label: "رجع", icon: Undo2, className: "bg-rose-50 text-rose-700 hover:bg-rose-100" };

function quickActions(status: OrderStatus): Quick[] {
  if (AWAITING_CONFIRMATION.includes(status)) return [CONFIRM, NO_ANSWER, CANCEL];
  const allowed = new Set(nextStatuses(status));
  return [DELIVER, RETURN].filter((q) => allowed.has(q.status));
}

const rtf = new Intl.RelativeTimeFormat("ar-MA", { numeric: "auto" });
function relativeTime(iso: string, now: number): string {
  const diff = (new Date(iso).getTime() - now) / 1000;
  const abs = Math.abs(diff);
  if (abs < 60) return rtf.format(Math.round(diff), "second");
  if (abs < 3600) return rtf.format(Math.round(diff / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), "hour");
  if (abs < 86400 * 30) return rtf.format(Math.round(diff / 86400), "day");
  return formatDate(iso);
}

export function OrderCard({
  order: o,
  now,
  pending,
  highlight,
  onOpen,
  onAction,
}: {
  order: Order;
  now: number;
  pending: boolean;
  highlight?: boolean;
  onOpen: () => void;
  onAction: (status: OrderStatus) => void;
}) {
  const meta = STATUS_META[o.status];
  const actions = quickActions(o.status);
  const attempts = o.callAttempts ?? 0;
  const follow = o.followUpAt ? new Date(o.followUpAt) : null;
  const due = follow != null && follow.getTime() <= now;
  const variants = o.items.map((i) => [i.colorName, i.sizeLabel].filter(Boolean).join(" · ")).filter(Boolean);
  const source = sourceLabel(o.source);
  const wa = `https://wa.me/${toWhatsApp(o.customer.phone)}?text=${encodeURIComponent("بخصوص طلبك رقم " + o.orderNumber)}`;

  return (
    <article
      className={cn(
        "flex flex-col gap-3 rounded-2xl border border-line bg-surface p-3 transition-colors duration-1000",
        highlight && "border-brand bg-brand-soft",
      )}
    >
      <button type="button" onClick={onOpen} className="flex items-start gap-3 text-start" aria-label={`فتح الطلب ${o.orderNumber}`}>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-ink">{o.customer.fullName}</p>
          <p className="truncate text-xs text-muted">
            <bdi dir="ltr">{o.orderNumber}</bdi> · <time dateTime={o.createdAt} title={formatDate(o.createdAt)}>{relativeTime(o.createdAt, now)}</time> · {o.customer.city}
          </p>
          <p className="mt-1 line-clamp-2 text-sm text-ink">
            {o.product?.name ?? "—"}
            {o.quantity > 1 && <span className="text-muted"> × {o.quantity}</span>}
          </p>
          {variants.length > 0 && <p className="truncate text-xs text-muted">{variants.join(" — ")}</p>}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <span className="font-semibold tabular-nums text-ink">{formatMoney(o.totalPrice)}</span>
          <Badge tone={meta.tone}>{meta.label}</Badge>
        </div>
      </button>

      <div className="flex flex-wrap gap-1.5 text-[11px] font-medium">
        <span className="inline-flex items-center gap-1 rounded-full bg-hover px-2 py-0.5 text-muted">
          <Megaphone className="size-3" />
          {source.label}
        </span>
        {attempts > 0 && (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-amber-900">
            <PhoneMissed className="size-3" />
            {attempts} {attempts === 1 ? "محاولة" : "محاولات"}
          </span>
        )}
        {follow && (
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2 py-0.5",
              due ? "bg-rose-100 text-rose-700" : "bg-amber-50 text-amber-900",
            )}
          >
            <AlarmClock className="size-3" />
            {due ? "خاصو اتصال دابا" : relativeTime(follow.toISOString(), now)}
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <a
          href={`tel:${o.customer.phone}`}
          className="flex h-11 items-center justify-center gap-2 rounded-xl border border-line bg-surface text-sm font-semibold text-ink transition-colors hover:bg-hover"
        >
          <Phone className="size-4" />
          اتصال
        </a>
        <a
          href={wa}
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-11 items-center justify-center gap-2 rounded-xl bg-[#25D366] text-sm font-semibold text-white transition-colors hover:bg-[#1ebe5b]"
        >
          <MessageCircle className="size-4" />
          واتساب
        </a>
      </div>

      {actions.length > 0 && (
        <div className={cn("grid gap-2", actions.length === 3 ? "grid-cols-3" : "grid-cols-2")}>
          {actions.map((a) => (
            <button
              key={a.status}
              type="button"
              disabled={pending}
              onClick={() => onAction(a.status)}
              className={cn(
                "flex h-14 flex-col items-center justify-center gap-1 rounded-xl text-xs font-semibold transition-colors active:scale-[0.97] disabled:opacity-50",
                a.className,
              )}
            >
              {pending ? <Loader2 className="size-5 animate-spin" /> : <a.icon className="size-5" />}
              {a.status === "NO_ANSWER" && attempts > 0 ? `${a.label} (${attempts + 1})` : a.label}
            </button>
          ))}
        </div>
      )}
    </article>
  );
}
