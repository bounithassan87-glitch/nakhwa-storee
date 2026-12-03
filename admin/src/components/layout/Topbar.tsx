import { Menu, LogOut, Bell, BellRing, Volume2, VolumeX } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/auth/AuthContext";
import { useNotifications } from "@/features/notifications/NotificationsContext";
import { Avatar } from "@/components/ui/Avatar";
import { NAV_ITEMS } from "@/lib/nav";

const ROLE_LABEL: Record<string, string> = { owner: "المالك", admin: "مدير", staff: "موظف" };

export function Topbar({ onMenu }: { onMenu: () => void }) {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const current = NAV_ITEMS.find((it) => pathname === it.to || pathname.startsWith(it.to + "/"));
  const today = new Intl.DateTimeFormat("ar-MA", { weekday: "long", day: "numeric", month: "long" }).format(
    new Date(),
  );
  const {
    newCount,
    soundEnabled,
    setSoundEnabled,
    markAllSeen,
    notificationPermission,
    requestNotificationPermission,
  } = useNotifications();
  const navigate = useNavigate();
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-surface/85 px-4 backdrop-blur-md md:px-6">
      <button
        onClick={onMenu}
        className="grid h-10 w-10 place-items-center rounded-xl text-muted transition-colors hover:bg-bg hover:text-ink lg:hidden"
        aria-label="القائمة"
      >
        <Menu className="h-5 w-5" />
      </button>

      {/* Where you are + today's date (replaces a search box that did nothing). */}
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-black text-ink">{current?.label ?? "Bellevia"}</p>
        <p className="hidden truncate text-xs text-faint sm:block">{today}</p>
      </div>

      <div className="ms-auto flex items-center gap-2 sm:gap-3">
        {/* Desktop-notification opt-in. Shown only while the browser has not
            been asked, so the admin sees the prompt once and never again. */}
        {notificationPermission === "default" && (
          <button
            onClick={requestNotificationPermission}
            className="grid h-10 w-10 place-items-center rounded-xl text-brand transition-colors hover:bg-brand-soft"
            aria-label="تفعيل إشعارات المتصفح"
            title="تفعيل إشعارات المتصفح للطلبات الجديدة"
          >
            <BellRing className="h-5 w-5" />
          </button>
        )}

        {/* Sound toggle */}
        <button
          onClick={() => setSoundEnabled(!soundEnabled)}
          className="grid h-10 w-10 place-items-center rounded-xl text-muted transition-colors hover:bg-bg hover:text-ink"
          aria-label={soundEnabled ? "كتم صوت التنبيهات" : "تفعيل صوت التنبيهات"}
          title={soundEnabled ? "صوت التنبيهات مفعّل" : "صوت التنبيهات مكتوم"}
        >
          {soundEnabled ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
        </button>

        {/* New-orders bell */}
        <button
          onClick={() => {
            markAllSeen();
            void navigate("/orders");
          }}
          className="relative grid h-10 w-10 place-items-center rounded-xl text-muted transition-colors hover:bg-bg hover:text-ink"
          aria-label={newCount > 0 ? `${newCount} طلبات جديدة` : "التنبيهات"}
          title="الطلبات الجديدة"
        >
          <Bell className="h-5 w-5" />
          {newCount > 0 && (
            <span className="absolute -top-1 end-0 grid min-w-4 place-items-center rounded-full bg-danger px-1 text-[10px] font-black leading-4 text-white">
              {newCount > 99 ? "99+" : newCount}
            </span>
          )}
        </button>

        <span className="mx-1 hidden h-8 w-px bg-line sm:block" />
        <div className="hidden text-start leading-tight sm:block">
          <p className="text-sm font-bold text-ink">{user?.email}</p>
          <p className="text-xs text-muted">{ROLE_LABEL[(user?.role ?? "").toLowerCase()] ?? user?.role}</p>
        </div>
        <Avatar name={user?.name || user?.email || "؟"} size={36} />
        <button
          onClick={logout}
          className="grid h-10 w-10 place-items-center rounded-xl text-muted hover:bg-danger-soft hover:text-danger"
          aria-label="تسجيل الخروج"
          title="تسجيل الخروج"
        >
          <LogOut className="h-5 w-5" />
        </button>
      </div>
    </header>
  );
}
