import { cn } from "@/lib/cn";

/** The Bellevia monogram: near-black tile with a gold "B". */
export function BrandMark({ size = 36, className }: { size?: number; className?: string }) {
  return (
    <span
      className={cn("grid shrink-0 place-items-center rounded-xl bg-ink font-semibold text-brand", className)}
      style={{ width: size, height: size, fontSize: size * 0.52 }}
      aria-hidden
    >
      <span className="leading-none" style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}>
        B
      </span>
    </span>
  );
}

/** Logo lockup used in the sidebar and the mobile header. */
export function Logo() {
  return (
    <span className="inline-flex items-center gap-2.5">
      <BrandMark size={34} />
      <span className="text-lg font-semibold tracking-tight text-ink" dir="ltr">
        Bellevia
      </span>
    </span>
  );
}
