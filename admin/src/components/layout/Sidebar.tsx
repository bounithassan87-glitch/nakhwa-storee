import { NavLink } from "react-router-dom";
import { NAV_ITEMS } from "@/lib/nav";
import { useNotifications } from "@/features/notifications/NotificationsContext";
import { cn } from "@/lib/cn";
import { Logo } from "./BrandMark";

/** Desktop sidebar (and the mobile "more" sheet): logo + one flat list, BOUNIX style. */
export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { newCount } = useNotifications();
  return (
    <aside className="flex h-full w-60 flex-col border-e border-line bg-surface px-3 py-5">
      <NavLink to="/dashboard" onClick={onNavigate} className="mb-6 px-3">
        <Logo />
      </NavLink>

      <nav className="flex flex-1 flex-col gap-1 overflow-y-auto">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted transition-colors hover:bg-hover hover:text-ink",
                isActive && "bg-hover text-ink",
              )
            }
          >
            {({ isActive }) => (
              <>
                <Icon className={cn("size-4 shrink-0", isActive && "text-brand-dark")} />
                <span className="flex-1">{label}</span>
                {to === "/orders" && newCount > 0 && (
                  <span className="grid min-w-5 place-items-center rounded-full bg-brand px-1.5 text-[11px] font-semibold leading-5 text-ink">
                    {newCount > 99 ? "99+" : newCount}
                  </span>
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
