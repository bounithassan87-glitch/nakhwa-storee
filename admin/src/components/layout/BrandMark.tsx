import { cn } from "@/lib/cn";

/** The Bellevia mark: the "V" of the wordmark drawn as two leaves (cream + gold) on a dark tile. */
export function BrandMark({ size = 36, className }: { size?: number; className?: string }) {
  return (
    <span
      className={cn("grid shrink-0 place-items-center rounded-xl bg-ink", className)}
      style={{ width: size, height: size }}
      aria-hidden
    >
      <svg viewBox="0 0 100 100" width={size * 0.52} height={size * 0.52}>
        <path d="M49 100 C22 82 4 44 4 0 C34 16 54 56 49 100 Z" fill="#F5F0E7" />
        <path d="M51 100 C78 82 96 44 96 0 C66 16 46 56 51 100 Z" fill="#C9A56E" />
      </svg>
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
