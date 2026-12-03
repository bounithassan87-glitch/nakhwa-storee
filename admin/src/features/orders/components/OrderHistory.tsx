import { useEffect, useState } from "react";
import { MessageSquarePlus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { OrderTimeline } from "@/features/shipping/components/OrderTimeline";
import { addOrderNote, fetchOrderDetail } from "@/features/shipping/api";
import type { TimelineEvent } from "@/features/shipping/types";

/**
 * Who moved the order to which stage and when, plus internal notes. Loaded on
 * demand (the list does not carry the timeline) and reloaded whenever
 * `revision` changes, i.e. after every status change made from the drawer.
 */
export function OrderHistory({
  orderId,
  createdAt,
  revision,
}: {
  orderId: string;
  createdAt: string;
  revision: number;
}) {
  const [events, setEvents] = useState<TimelineEvent[] | null>(null);
  const [error, setError] = useState(false);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const ac = new AbortController();
    setError(false);
    fetchOrderDetail(orderId, ac.signal)
      .then((res) => setEvents(res.data.timeline))
      .catch((e: Error) => {
        if (e.name !== "AbortError") setError(true);
      });
    return () => ac.abort();
  }, [orderId, revision]);

  useEffect(() => {
    setEvents(null);
    setNote("");
  }, [orderId]);

  async function save() {
    const text = note.trim();
    if (!text) return;
    setSaving(true);
    try {
      const res = await addOrderNote(orderId, text);
      setEvents((ev) => [...(ev ?? []), res.data]);
      setNote("");
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section>
      <h3 className="mb-3 text-xs font-medium text-faint">سجل الطلب</h3>
      {error && <p className="mb-2 text-xs text-danger">تعذّر تحميل السجل أو حفظ الملاحظة.</p>}
      {events === null && !error ? (
        <div className="space-y-3">
          <Skeleton className="h-6 w-2/3" />
          <Skeleton className="h-6 w-1/2" />
        </div>
      ) : (
        <OrderTimeline createdAt={createdAt} events={events ?? []} />
      )}

      <div className="mt-1 flex gap-2">
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") void save();
          }}
          maxLength={500}
          placeholder="زيد ملاحظة داخلية…"
          className="h-10 min-w-0 flex-1 rounded-xl border border-line bg-surface px-3 text-sm text-ink outline-none placeholder:text-faint focus:border-brand focus:ring-4 focus:ring-brand/10"
        />
        <Button size="sm" variant="secondary" className="h-10" disabled={saving || !note.trim()} onClick={() => void save()}>
          <MessageSquarePlus className="h-4 w-4" />
          زيد
        </Button>
      </div>
    </section>
  );
}
