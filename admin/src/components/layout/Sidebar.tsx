import { NavLink } from "react-router-dom";
import { NAV_ITEMS, type NavItem } from "@/lib/nav";
import { useNotifications } from "@/features/notifications/NotificationsContext";
import { cn } from "@/lib/cn";
import { BrandMark } from "./BrandMark";

/** Visual grouping of the navigation. Any route not listed lands in the last group. */
const GROUPS: { title: string; paths: string[] }[] = [
  { title: "المتجر", paths: ["/dashboard", "/orders", "/shipping", "/customers", "/products"] },
  { title: "النمو", paths: ["/analytics", "/marketing", "/pixel", "/ai-ads"] },
  { title: "الحساب", paths: [] },
];

function groupItems(items: NavItem[]) {
  const listed = new Set(GROUPS.flatMap((g) => g.paths));
  return GROUPS.map((g, i) => ({
    title: g.title,
    items:
      i === GROUPS.length - 1
        ? items.filter((it) => !listed.has(it.to))
        : g.paths.flatMap((p) => items.filter((it) => it.to === p)),
  })).filter((g) => g.items.length > 0);
}

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { newCount } = useNotifications();
  return (
    <aside className="flex h-full w-64 flex-col border-e border-line bg-surface">
      <div className="flex h-16 items-center gap-3 border-b border-line px-5">
        <BrandMark />
        <div className="leading-tight">
          <p className="text-[15px] font-black text-ink">Bellevia</p>
          <p className="text-xs text-faint">لوحة التحكم</p>
        </div>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {groupItems(NAV_ITEMS).map((group) => (
          <div key={group.title}>
            <p className="mb-1.5 px-3 text-[11px] font-bold tracking-wide text-faint">{group.title}</p>
            <div className="space-y-0.5">
              {group.items.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    cn(
                      "group relative flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-bold transition-colors",
                      isActive
                        ? "bg-brand-soft text-brand-dark"
                        : "text-muted hover:bg-bg hover:text-ink",
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <span className="absolute inset-y-2 start-0 w-[3px] rounded-full bg-brand" aria-hidden />
                      )}
                      <Icon
                        className={cn(
                          "h-[18px] w-[18px] shrink-0",
                          isActive ? "text-brand" : "text-faint group-hover:text-muted",
                        )}
                      />
                      <span className="flex-1">{label}</span>
                      {to === "/orders" && newCount > 0 && (
                        <span className="grid min-w-5 place-items-center rounded-full bg-danger px-1.5 text-[11px] font-black leading-5 text-white">
                          {newCount > 99 ? "99+" : newCount}
                        </span>
                      )}
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-line px-5 py-3 text-[11px] text-faint">Bellevia · الإصدار 0.1</div>
    </aside>
  );
}
