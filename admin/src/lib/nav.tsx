import {
  LayoutDashboard,
  ShoppingBag,
  Truck,
  Users,
  Package,
  BarChart3,
  Megaphone,
  Radar,
  Settings,
  UserCircle,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
}

/** Single source of truth for the admin navigation. */
export const NAV_ITEMS: NavItem[] = [
  { to: "/dashboard", label: "لوحة القيادة", icon: LayoutDashboard },
  { to: "/orders", label: "الطلبات", icon: ShoppingBag },
  { to: "/shipping", label: "الشحن والتتبع", icon: Truck },
  { to: "/customers", label: "الزبناء", icon: Users },
  { to: "/products", label: "المنتجات", icon: Package },
  { to: "/analytics", label: "الإحصائيات", icon: BarChart3 },
  { to: "/marketing", label: "التسويق والحملات", icon: Megaphone },
  { to: "/pixel", label: "البيكسل والتتبع", icon: Radar },
  { to: "/settings", label: "الإعدادات", icon: Settings },
  { to: "/profile", label: "الملف الشخصي", icon: UserCircle },
];

/** The four tabs of the mobile bottom bar; everything else is under "المزيد". */
export const BOTTOM_NAV: (NavItem & { short: string })[] = [
  { ...NAV_ITEMS[0], short: "الرئيسية" },
  { ...NAV_ITEMS[1], short: "الطلبات" },
  { ...NAV_ITEMS[2], short: "الشحن" },
  { ...NAV_ITEMS[4], short: "المنتجات" },
];
