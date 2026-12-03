import { NavLink, useLocation } from "react-router-dom";
import { Ellipsis } from "lucide-react";
import { BOTTOM_NAV } from "@/lib/nav";
import { useNotifications } from "@/features/notifications/NotificationsContext";
import { cn } from "@/lib/cn";

/**
 * Mobile bottom tab bar (BOUNIX style): big thumb targets, the iPhone
 * home-indicator safe area, and a "more" tab that opens the full menu.
 */
export function BottomNav({ onMore }: { onMore: () => void }) {
  const { pathname } = useLocation();
  const { newCount } = useNotifications();
  const inMain = BOTTOM_NAV.some((it) => pathname === it.to || pathname.startsWith(it.to + "/"));

  const tab = (active: boolean) =>
    cn(
      "flex h-16 w-full flex-col items-center justify-center gap-1 text-[11px] font-medium text-muted transition-colors",
      active && "text-ink",
    );
  const pill = (active: boolean) =>
    cn("relative grid h-7 w-12 place-items-center rounded-full transition-colors", active && "bg-brand/15");

  return (
    <nav
      aria-label="التنقل"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <ul className="grid" style={{ gridTemplateColumns: `repeat(${BOTTOM_NAV.length + 1}, minmax(0, 1fr))` }}>
        {BOTTOM_NAV.map(({ to, short, icon: Icon }) => (
          <li key={to}>
            <NavLink to={to} className={({ isActive }) => tab(isActive)}>
              {({ isActive }) => (
                <>
                  <span className={pill(isActive)}>
                    <Icon className={cn("size-5", isActive && "text-brand-dark")} />
                    {to === "/orders" && newCount > 0 && (
                      <span className="absolute -top-1 end-1 grid min-w-4 place-items-center rounded-full bg-danger px-1 text-[10px] font-semibold leading-4 text-white">
                        {newCount > 99 ? "99+" : newCount}
                      </span>
                    )}
                  </span>
                  <span className="max-w-full truncate px-1">{short}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
        <li>
          <button type="button" onClick={onMore} className={tab(!inMain)}>
            <span className={pill(!inMain)}>
              <Ellipsis className={cn("size-5", !inMain && "text-brand-dark")} />
            </span>
            <span>المزيد</span>
          </button>
        </li>
      </ul>
    </nav>
  );
}
