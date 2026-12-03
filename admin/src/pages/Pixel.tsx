import { useEffect, useMemo, useState, type ReactNode } from "react";
import { AlertCircle, CheckCircle2, CircleSlash, Radar, Save, Server, XCircle } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { AreaChart } from "@/components/ui/charts/AreaChart";
import { useAuth } from "@/auth/AuthContext";
import { roleCan } from "@/features/settings/permissions";
import { fetchTracking, META_PIXEL_RE, saveTracking, TIKTOK_PIXEL_RE } from "@/features/tracking/api";
import type { CapiResultSnapshot, TrackingConfig, TrackingData } from "@/features/tracking/types";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/cn";

const EVENTS: { key: string; label: string }[] = [
  { key: "PageView", label: "زيارات (PageView)" },
  { key: "ViewContent", label: "شافو المنتج (ViewContent)" },
  { key: "InitiateCheckout", label: "بداو الطلب (InitiateCheckout)" },
  { key: "Lead", label: "Lead" },
  { key: "Purchase", label: "Purchase" },
];

const inputCls =
  "h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink outline-none transition placeholder:text-faint focus:border-brand focus:ring-4 focus:ring-brand/10";
const invalidCls = "border-danger focus:border-danger focus:ring-danger/10";

function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors",
        checked ? "bg-brand" : "bg-line",
      )}
    >
      <span
        className={cn(
          "absolute h-5 w-5 rounded-full bg-white shadow transition-all",
          checked ? "start-[22px]" : "start-0.5",
        )}
      />
    </button>
  );
}

function Section({
  title,
  subtitle,
  action,
  children,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Card>
      <div className="flex items-start justify-between gap-3 border-b border-line/70 px-5 py-4">
        <div>
          <h3 className="font-semibold text-ink">{title}</h3>
          {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
        </div>
        {action}
      </div>
      <div className="p-5">{children}</div>
    </Card>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-ink">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-faint">{hint}</span>}
    </label>
  );
}

function LastResult({ title, r }: { title: string; r: CapiResultSnapshot | null }) {
  if (!r) {
    return (
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted">{title}</span>
        <span className="text-faint">ما تصيفط حتى واحد</span>
      </div>
    );
  }
  return (
    <div className="text-sm">
      <div className="flex items-center justify-between gap-2">
        <span className="text-muted">{title}</span>
        <Badge tone={r.ok ? "success" : r.skipped ? "neutral" : "danger"}>
          {r.ok ? "✓ وصل لـ Meta" : r.skipped ? "ما تصيفطش" : "⚠ رفضو Meta"}
        </Badge>
      </div>
      <p className="mt-0.5 text-xs text-faint">{formatDate(r.at)}</p>
      {!r.ok && r.detail && <p className="mt-1 break-words text-xs text-danger" dir="ltr">{r.detail}</p>}
    </div>
  );
}

export default function Pixel() {
  const { user } = useAuth();
  const allowed = roleCan(user?.role, "manage_settings");
  const [data, setData] = useState<TrackingData | null>(null);
  const [form, setForm] = useState<TrackingConfig | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!allowed) return;
    const ac = new AbortController();
    fetchTracking(ac.signal)
      .then((res) => {
        setData(res.data);
        setForm(structuredClone(res.data.config));
      })
      .catch((e: Error) => {
        if (e.name !== "AbortError") setError(e.message || "تعذّر التحميل");
      });
    return () => ac.abort();
  }, [allowed]);

  const dirty = useMemo(() => JSON.stringify(form) !== JSON.stringify(data?.config), [form, data]);

  const errors = useMemo(() => {
    const e: Record<string, boolean> = {};
    if (!form) return e;
    if (!META_PIXEL_RE.test(form.meta.pixelId)) e.meta = true;
    if (form.tiktok.pixelId && !TIKTOK_PIXEL_RE.test(form.tiktok.pixelId)) e.tiktok = true;
    if (form.tiktok.enabled && !form.tiktok.pixelId) e.tiktok = true;
    if (form.meta.testEventCode && !/^[A-Za-z0-9_-]{1,40}$/.test(form.meta.testEventCode)) e.test = true;
    for (const [slug, p] of Object.entries(form.products)) {
      if (p.metaPixelId && !META_PIXEL_RE.test(p.metaPixelId)) e[`m:${slug}`] = true;
      if (p.tiktokPixelId && !TIKTOK_PIXEL_RE.test(p.tiktokPixelId)) e[`t:${slug}`] = true;
    }
    return e;
  }, [form]);
  const hasErrors = Object.keys(errors).length > 0;

  // Totals per event over the window, and sent per day for the chart.
  const totals = useMemo(() => {
    const t: Record<string, { sent: number; failed: number }> = {};
    for (const r of data?.stats ?? []) {
      const cur = (t[r.event] ??= { sent: 0, failed: 0 });
      cur.sent += r.sent;
      cur.failed += r.failed;
    }
    return t;
  }, [data]);

  const daily = useMemo(() => {
    if (!data) return [];
    const byDay = new Map<string, number>();
    for (const r of data.stats) byDay.set(r.day, (byDay.get(r.day) ?? 0) + r.sent);
    const out: { label: string; value: number }[] = [];
    const d = new Date();
    d.setUTCDate(d.getUTCDate() - (data.statsDays - 1));
    for (let i = 0; i < data.statsDays; i++) {
      const key = d.toISOString().slice(0, 10);
      out.push({ label: key.slice(8, 10) + "/" + key.slice(5, 7), value: byDay.get(key) ?? 0 });
      d.setUTCDate(d.getUTCDate() + 1);
    }
    return out;
  }, [data]);

  function setProduct(slug: string, field: "metaPixelId" | "tiktokPixelId", value: string) {
    setForm((f) => {
      if (!f) return f;
      const cur = f.products[slug] ?? { metaPixelId: "", tiktokPixelId: "" };
      return { ...f, products: { ...f.products, [slug]: { ...cur, [field]: value } } };
    });
  }

  async function save() {
    if (!form || hasErrors) return;
    setSaving(true);
    try {
      const res = await saveTracking(form);
      setData((d) => (d ? { ...d, config: res.data.config } : d));
      setForm(structuredClone(res.data.config));
      setToast("تسجلات الإعدادات — كتوصل للصفحات فأقل من دقيقتين");
    } catch {
      setToast("ما تسجلاتش الإعدادات");
    } finally {
      setSaving(false);
      setTimeout(() => setToast(null), 3000);
    }
  }

  if (!allowed) {
    return (
      <Card>
        <EmptyState icon={CircleSlash} title="ما عندكش الصلاحية" description="هاد الصفحة غير للمالك والمدراء." />
      </Card>
    );
  }

  return (
    <>
      <PageHeader
        title="البيكسل والتتبع"
        subtitle="Meta Pixel و Conversions API و TikTok — لكل المتجر أو لكل منتج"
        action={
          <Button onClick={() => void save()} disabled={!form || !dirty || hasErrors || saving}>
            <Save className="h-4 w-4" />
            {saving ? "كيتسجل…" : "حفظ التغييرات"}
          </Button>
        }
      />

      {error && (
        <Card className="mb-6 flex items-center gap-2 border-danger/20 bg-danger-soft/50 px-5 py-4 text-sm font-medium text-danger">
          <AlertCircle className="h-4 w-4" /> {error}
        </Card>
      )}

      {!form || !data ? (
        !error && (
          <div className="grid gap-4 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-40 w-full" />
            ))}
          </div>
        )
      ) : (
        <div className="space-y-6">
          {/* Health */}
          <div className="grid gap-4 md:grid-cols-3">
            <Card className="p-5">
              <div className="mb-3 flex items-center justify-between">
                <p className="text-sm font-medium text-muted">Meta Pixel</p>
                <Radar className="h-5 w-5 text-brand" />
              </div>
              <p className="font-semibold text-ink" dir="ltr">{form.meta.enabled ? data.config.meta.pixelId : "—"}</p>
              <div className="mt-2">
                <Badge tone={data.config.meta.enabled ? "success" : "neutral"}>
                  {data.config.meta.enabled ? "خدام" : "موقوف"}
                </Badge>
              </div>
            </Card>
            <Card className="p-5">
              <div className="mb-3 flex items-center justify-between">
                <p className="text-sm font-medium text-muted">Conversions API (السيرفر)</p>
                <Server className="h-5 w-5 text-brand" />
              </div>
              <div className="mb-3 flex items-center gap-2 text-sm font-medium">
                {data.capi.tokenConfigured ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 text-success" /> <span className="text-success">التوكن مضبوط</span>
                  </>
                ) : (
                  <>
                    <XCircle className="h-4 w-4 text-danger" /> <span className="text-danger">التوكن ناقص (META_ACCESS_TOKEN)</span>
                  </>
                )}
              </div>
              <div className="space-y-2">
                <LastResult title="آخر Lead" r={data.capi.lastLead} />
                <LastResult title="آخر Purchase" r={data.capi.lastPurchase} />
              </div>
            </Card>
            <Card className="p-5">
              <div className="mb-3 flex items-center justify-between">
                <p className="text-sm font-medium text-muted">TikTok Pixel</p>
                <Radar className="h-5 w-5 text-faint" />
              </div>
              <p className="font-semibold text-ink" dir="ltr">{data.config.tiktok.pixelId || "—"}</p>
              <div className="mt-2">
                <Badge tone={data.config.tiktok.enabled ? "success" : "neutral"}>
                  {data.config.tiktok.enabled ? "خدام (من المتصفح)" : "موقوف"}
                </Badge>
              </div>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Section
              title="Meta Pixel"
              subtitle="البيكسل ديال المتجر — كيتبعث من المتصفح ومن السيرفر بنفس event_id"
              action={
                <Switch
                  label="تشغيل Meta"
                  checked={form.meta.enabled}
                  onChange={(v) => setForm({ ...form, meta: { ...form.meta, enabled: v } })}
                />
              }
            >
              <div className="space-y-4">
                <Field label="Pixel ID" hint="الرقم من Events Manager (أرقام فقط).">
                  <input
                    dir="ltr"
                    inputMode="numeric"
                    value={form.meta.pixelId}
                    onChange={(e) => setForm({ ...form, meta: { ...form.meta, pixelId: e.target.value.trim() } })}
                    className={cn(inputCls, errors.meta && invalidCls)}
                  />
                </Field>
                <Field
                  label="Test Event Code"
                  hint="غير ملي كتجرب فـ Events Manager → Test events. خليه خاوي فالخدمة العادية."
                >
                  <input
                    dir="ltr"
                    value={form.meta.testEventCode}
                    placeholder="TEST12345"
                    onChange={(e) =>
                      setForm({ ...form, meta: { ...form.meta, testEventCode: e.target.value.trim() } })
                    }
                    className={cn(inputCls, errors.test && invalidCls)}
                  />
                </Field>
                {form.meta.testEventCode && (
                  <p className="rounded-xl bg-warning-soft px-3 py-2 text-xs font-medium text-warning">
                    وضع التجربة مفعّل: أحداث السيرفر كتبان فـ Test events. ما تنساش تمسحو من بعد.
                  </p>
                )}
              </div>
            </Section>

            <Section
              title="TikTok Pixel"
              subtitle="PageView و ViewContent و InitiateCheckout و SubmitForm و CompletePayment"
              action={
                <Switch
                  label="تشغيل TikTok"
                  checked={form.tiktok.enabled}
                  onChange={(v) => setForm({ ...form, tiktok: { ...form.tiktok, enabled: v } })}
                />
              }
            >
              <Field label="Pixel ID" hint="من TikTok Ads Manager → Events → Web events (حروف وأرقام).">
                <input
                  dir="ltr"
                  value={form.tiktok.pixelId}
                  placeholder="C123ABC456DEF789"
                  onChange={(e) =>
                    setForm({ ...form, tiktok: { ...form.tiktok, pixelId: e.target.value.trim().toUpperCase() } })
                  }
                  className={cn(inputCls, errors.tiktok && invalidCls)}
                />
              </Field>
              <p className="mt-4 text-xs text-muted">
                TikTok كيتبعث غير من المتصفح دابا. الأحداث ديالو كتبان فـ TikTok Events Manager ماشي هنا.
              </p>
            </Section>
          </div>

          <Section
            title="بيكسل لكل منتج"
            subtitle="خلي الخانة خاوية باش المنتج يستعمل البيكسل ديال المتجر."
          >
            {data.products.length === 0 ? (
              <p className="text-sm text-faint">ما كاين حتى منتج.</p>
            ) : (
              <div className="-mx-5 overflow-x-auto">
                <table className="w-full min-w-[640px] text-right text-sm">
                  <thead>
                    <tr className="border-y border-line bg-bg/70 text-xs text-muted">
                      <th className="px-5 py-2.5 font-medium">المنتج</th>
                      <th className="px-3 py-2.5 font-medium">Meta Pixel ID</th>
                      <th className="px-5 py-2.5 font-medium">TikTok Pixel ID</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line/70">
                    {data.products.map((p) => {
                      const own = form.products[p.slug];
                      return (
                        <tr key={p.slug}>
                          <td className="px-5 py-3">
                            <p className="font-medium text-ink">{p.name}</p>
                            <p className="text-xs text-faint" dir="ltr">/{p.slug}/</p>
                          </td>
                          <td className="px-3 py-3">
                            <input
                              dir="ltr"
                              inputMode="numeric"
                              value={own?.metaPixelId ?? ""}
                              placeholder={form.meta.pixelId || "—"}
                              onChange={(e) => setProduct(p.slug, "metaPixelId", e.target.value.trim())}
                              className={cn(inputCls, errors[`m:${p.slug}`] && invalidCls)}
                            />
                          </td>
                          <td className="px-5 py-3">
                            <input
                              dir="ltr"
                              value={own?.tiktokPixelId ?? ""}
                              placeholder={form.tiktok.pixelId || "—"}
                              onChange={(e) => setProduct(p.slug, "tiktokPixelId", e.target.value.trim().toUpperCase())}
                              className={cn(inputCls, errors[`t:${p.slug}`] && invalidCls)}
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Section>

          <Section
            title="الأحداث اللي وصلات لـ Meta من السيرفر"
            subtitle={`آخر ${data.statsDays} يوم — Conversions API`}
          >
            <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {EVENTS.map((ev) => {
                const t = totals[ev.key] ?? { sent: 0, failed: 0 };
                const all = t.sent + t.failed;
                const rate = all ? Math.round((t.sent / all) * 100) : null;
                return (
                  <div key={ev.key} className="rounded-xl border border-line bg-bg/50 p-3">
                    <p className="text-xs font-medium text-muted">{ev.label}</p>
                    <p className="mt-1 text-xl font-semibold text-ink">{t.sent.toLocaleString("ar-MA")}</p>
                    <p className={cn("mt-0.5 text-xs", t.failed ? "text-danger" : "text-faint")}>
                      {rate == null ? "—" : `${rate}٪ نجاح`}
                      {t.failed ? ` · ${t.failed} فشلو` : ""}
                    </p>
                  </div>
                );
              })}
            </div>
            {daily.some((d) => d.value > 0) ? (
              <AreaChart data={daily} height={200} formatValue={(v) => String(Math.round(v))} />
            ) : (
              <p className="rounded-xl bg-bg px-4 py-6 text-center text-sm text-faint">
                مازال ما تسجل حتى حدث — الأرقام كتبدا من نهار تفعيل هاد الصفحة.
              </p>
            )}
          </Section>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-5 left-1/2 z-[60] -translate-x-1/2 rounded-xl bg-sidebar px-4 py-2 text-sm font-medium text-white shadow-lg">
          {toast}
        </div>
      )}
    </>
  );
}
