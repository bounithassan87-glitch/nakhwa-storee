import { cn } from "@/lib/cn";

/** The Bellevia monogram: deep green tile, gold "B" and a small leaf dot. */
export function BrandMark({ size = 36, className }: { size?: number; className?: string }) {
  return (
    <span
      className={cn(
        "relative grid shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand to-sidebar font-black text-gold shadow-sm shadow-brand/30",
        className,
      )}
      style={{ width: size, height: size, fontSize: size * 0.5 }}
      aria-hidden
    >
      <span className="leading-none" style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}>
        B
      </span>
      <span
        className="absolute rounded-full bg-brand-light ring-2 ring-surface"
        style={{ width: size * 0.22, height: size * 0.22, top: -size * 0.06, insetInlineEnd: -size * 0.06 }}
      />
    </span>
  );
}
