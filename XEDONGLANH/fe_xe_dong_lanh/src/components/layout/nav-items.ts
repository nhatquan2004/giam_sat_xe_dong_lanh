import {
  BellRing,
  MapPinned,
  Settings,
  Truck,
  UserRoundCog,
  Waves,
  ScrollText,
  FileSpreadsheet,
} from "lucide-react";
import { User } from "@/types";

export interface NavItem {
  href: string;
  label: string;
  icon: typeof Waves;
}

export function navItems(user: User): NavItem[] {
  const common: NavItem[] = [
    { href: "/alerts", label: "Cảnh báo", icon: BellRing },
    { href: "/events", label: "Sự kiện", icon: ScrollText },
    { href: "/reports", label: "Báo cáo", icon: FileSpreadsheet },
    { href: "/settings", label: "Cài đặt", icon: Settings },
  ];
  if (user.role === "DRIVER") {
    return [
      {
        href: "/driver",
        label: "Trang chính",
        icon: Truck,
      },
      ...common,
    ];
  }
  return [
    { href: "/overview", label: "Tổng quan", icon: Waves },
    { href: "/overview#map", label: "Bản đồ", icon: MapPinned },
    { href: "/vehicles", label: "Xe", icon: Truck },
    ...common.slice(0, 2),
    { href: "/users", label: "Người dùng", icon: UserRoundCog },
    common[2],
    common[3],
  ];
}
