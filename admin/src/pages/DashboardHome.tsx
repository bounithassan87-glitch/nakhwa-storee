import { useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  BarChart3,
  Clock,
  MapPin,
  Package,
  RefreshCw,
  ShoppingBag,
  Wallet,
} from "lucide-react";
import { useAuth } from "@/auth/AuthContext";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { AreaChart } from "@/components/ui/charts/AreaChart";
import { BarList } from "@/components/ui/charts/BarList";
import { useAnalytics } from "@/features/analytics/useAnalytics";
import { fetchOrders } from "@/features/orders/api";
import { STATUS_META } from "@/features/orders/status";
import type { Order, OrderStatus } from "@/features/orders/types";
import { formatDate, formatMoney } from "@/lib/format";

const axisMoney = (c: number) =>
  new Intl.NumberFormat("ar-MA", { notation: "compact", maximumFractionDigits: 1 }).format(c / 100);
const shortDay = (iso: string) => iso.slice(8, 10) + "/" + iso.slice(5, 7);
const num = (n: number) => n.toLocaleString("ar-MA");

/** Change vs the previous value, or null when there is nothing to compare with. */
function change(current: number, previous: number): number | null {
  return previous > 0 ? (current - previous) / previous : null;
}

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "صباح الخير";
  if (h < 18) return "مساء الخير";
  return "مساء النور";
}

/** Order pipeline, in the order an order moves through it. */
const PIPELINE: { status: OrderStatus; bar: string }[] = [
  { status: "PENDING", bar: "bg-warning" },
  { status: "NO_ANSWER", bar: "bg-warning/70" },
  { status: "CALL_BACK", bar: "bg-gold/80" },
  { status: "POSTPONED", bar: "bg-gold/60" },
  { status: "CONFIRMED", bar: "bg-brand-light" },
  { status: "PREPARING", bar: "bg-gold" },
  { status: "READY_TO_SHIP", bar: "bg-gold" },
  { status: "SHIPPED", bar: "bg-info" },
  { status: "IN_TRANSIT", bar: "bg-info" },
  { status: "DELIVERED", bar: "bg-success" },
  { status: "RETURNED", bar: "bg-danger" },
  { status: "CANCELLED", bar: "bg-danger/70" },
  { status: "REJECTED", bar: "bg-danger/50" },
  { status: "WRONG_NUMBER", bar: "bg-danger/40" },
  { status: "DUPLICATE", bar: "bg-faint" },
];

function Panel({
  title,
  subtitle,
  action,
  children,
  className,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Card className={className}>
      <div className="flex items-start justify-between gap-3 border-b border-line/70 px-5 py-4">
        <div>
          <h3 className="font-semibold text-ink">{title}</h3>
          {subtitle && <p className="mt-0.5 text-xs text-faint">{subtitle}</p>}
        </div>
        {action}
      </div>
      <div className="p-5">{children}</div>
    </Card>
  );
}

function PanelLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link
      to={to}
      className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-brand transition-colors hover:bg-brand-soft"
    >
      {children}
      <ArrowLeft className="h-3.5 w-3.5" />
    </Link>
  );
}

function useRecentOrders() {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    const ac = new AbortController();
    fetchOrders(
      { page: 1, pageSize: 6, q: "", status: "", city: "", dateFrom: "", dateTo: "", sort: "createdAt", order: "desc" },
      ac.signal,
    )
      .then((res) => setOrders(res.data))
      .catch((e: Error) => {
        if (e.name !== "AbortError") setError(true);
      });
    return () => ac.abort();
  }, []);
  return { orders, error };
}

export default function DashboardHome() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data, loading, error, refetch } = useAnalytics("last30", "", "");
  const recent = useRecentOrders();

  // New orders plus the ones the call centre is still working on.
  const pending = data
    ? (["PENDING", "NO_ANSWER", "CALL_BACK", "POSTPONED"] as const).reduce((a, k) => a + (data.orders.byStatus[k] ?? 0), 0)
    : 0;
  const pipelineTotal = data ? Object.values(data.orders.byStatus).reduce((a, b) => a + b, 0) : 0;
  const name = user?.name?.trim().split(/\s+/)[0];

  return (
    <>
      <PageHeader
        title={`${greeting()}${name ? `، ${name}` : ""} 👋`}
        subtitle="هذا ملخص المتجر — آخر 30 يوم"
        action={
          <>
            <Button variant="secondary" size="sm" onClick={() => void refetch()} disabled={loading}>
              <RefreshCw className={loading ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
              تحديث
            </Button>
            <Button size="sm" onClick={() => void navigate("/orders")}>
              <ShoppingBag className="h-4 w-4" />
              الطلبات
            </Button>
          </>
        }
      />

      {error && (
        <Card className="mb-6 flex items-center justify-between gap-3 border-danger/20 bg-danger-soft/50 px-5 py-4 text-sm text-danger">
          <span className="font-medium">تعذّر تحميل الأرقام: {error}</span>
          <Button variant="secondary" size="sm" onClick={() => void refetch()}>
            إعادة المحاولة
          </Button>
        </Card>
      )}

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="مداخيل اليوم"
          value={data ? formatMoney(data.revenue.today) : "—"}
          icon={Wallet}
          delta={data ? change(data.revenue.today, data.revenue.yesterday) : null}
          hint="مقارنة بالأمس"
          loading={loading && !data}
        />
        <StatCard
          label="طلبات اليوم"
          value={data ? num(data.orders.today) : "—"}
          icon={ShoppingBag}
          accent="info"
          hint={data ? `${num(data.orders.total)} طلب في 30 يوم` : undefined}
          loading={loading && !data}
        />
        <StatCard
          label="في الانتظار"
          value={data ? num(pending) : "—"}
          icon={Clock}
          accent={pending > 0 ? "gold" : "brand"}
          hint={pending > 0 ? "خاصهم التأكيد" : "كلشي مأكد"}
          loading={loading && !data}
        />
        <StatCard
          label="مداخيل 30 يوم"
          value={data ? formatMoney(data.revenue.last30) : "—"}
          icon={BarChart3}
          hint={data ? `متوسط الطلب ${formatMoney(data.performance.avgOrderValue)}` : undefined}
          loading={loading && !data}
        />
      </div>

      {/* Revenue chart + pipeline */}
      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Panel
          title="المبيعات"
          subtitle="المداخيل اليومية — آخر 30 يوم"
          action={<PanelLink to="/analytics">التفاصيل</PanelLink>}
          className="lg:col-span-2"
        >
          {loading && !data ? (
            <Skeleton className="h-60 w-full" />
          ) : data && data.timeseries.some((d) => d.revenue > 0) ? (
            <AreaChart
              data={data.timeseries.map((d) => ({ label: shortDay(d.date), value: d.revenue }))}
              formatValue={axisMoney}
            />
          ) : (
            <EmptyState icon={BarChart3} title="ما كاين حتى بيع" description="غادي يبان المنحنى هنا ملي تجي أول طلبية." />
          )}
        </Panel>

        <Panel title="حالة الطلبات" subtitle={data ? `${num(pipelineTotal)} طلب في 30 يوم` : undefined}>
          {loading && !data ? (
            <div className="space-y-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-6 w-full" />
              ))}
            </div>
          ) : data && pipelineTotal > 0 ? (
            <ul className="space-y-3">
              {PIPELINE.filter((p) => (data.orders.byStatus[p.status] ?? 0) > 0).map((p) => {
                const n = data.orders.byStatus[p.status] ?? 0;
                return (
                  <li key={p.status}>
                    <div className="mb-1 flex items-center justify-between text-sm">
                      <span className="font-medium text-ink">{STATUS_META[p.status].label}</span>
                      <span className="font-medium text-ink">
                        {num(n)}
                        <span className="ms-1 text-xs font-normal text-faint">
                          {Math.round((n / pipelineTotal) * 100)}٪
                        </span>
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-line/60">
                      <div className={`h-full rounded-full ${p.bar}`} style={{ width: `${(n / pipelineTotal) * 100}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState icon={ShoppingBag} title="ما كاين حتى طلب" />
          )}
        </Panel>
      </div>

      {/* Recent orders + best sellers / cities */}
      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Panel
          title="آخر الطلبات"
          action={<PanelLink to="/orders">كل الطلبات</PanelLink>}
          className="lg:col-span-2 [&>div:last-child]:p-0"
        >
          {recent.orders === null && !recent.error ? (
            <div className="space-y-3 p-5">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : recent.error ? (
            <p className="p-5 text-sm text-danger">تعذّر تحميل الطلبات.</p>
          ) : recent.orders && recent.orders.length > 0 ? (
            <ul className="divide-y divide-line/70">
              {recent.orders.map((o) => (
                <li key={o.id} className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-bg/60">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-bg text-faint">
                    <Package className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">{o.customer.fullName}</p>
                    <p className="truncate text-xs text-faint">
                      {o.product?.name ?? "—"} · {o.customer.city} · {formatDate(o.createdAt)}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <span className="text-sm font-semibold text-ink">{formatMoney(o.totalPrice)}</span>
                    <Badge tone={STATUS_META[o.status].tone}>{STATUS_META[o.status].label}</Badge>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={ShoppingBag} title="ما كاين حتى طلب" description="الطلبات الجديدة غادي تبان هنا." />
          )}
        </Panel>

        <div className="grid gap-4">
          <Panel title="الأكثر مبيعاً">
            {data && data.products.products.length > 0 ? (
              <BarList
                items={data.products.products.slice(0, 5).map((p) => ({ label: p.name, value: p.count }))}
                formatValue={num}
              />
            ) : loading ? (
              <Skeleton className="h-28 w-full" />
            ) : (
              <p className="text-sm text-faint">ما كاين حتى بيع فهاد المدة.</p>
            )}
          </Panel>
          <Panel title="أهم المدن">
            {data && data.geography.top.length > 0 ? (
              <BarList
                items={data.geography.top.slice(0, 5).map((c) => ({ label: c.city, value: c.orders }))}
                color="var(--color-gold)"
                formatValue={num}
              />
            ) : loading ? (
              <Skeleton className="h-28 w-full" />
            ) : (
              <p className="flex items-center gap-2 text-sm text-faint">
                <MapPin className="h-4 w-4" /> ما كاين حتى معطيات.
              </p>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}
