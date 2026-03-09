import {
  Bot,
  Boxes,
  ChartNoAxesColumn,
  Cog,
  HandCoins,
  LayoutDashboard,
  Package,
  ReceiptText,
  ShoppingCart,
} from "lucide-react";

export const NAV_ITEMS = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "POS", href: "/pos", icon: ShoppingCart },
  { label: "Products", href: "/products", icon: Package },
  { label: "Inventory", href: "/inventory", icon: Boxes },
  { label: "Purchases", href: "/purchases", icon: ReceiptText },
  { label: "Reports", href: "/reports", icon: ChartNoAxesColumn },
  { label: "AI Assistant", href: "/ai-assistant", icon: Bot },
  { label: "Cash Register", href: "/cash-register", icon: HandCoins },
  { label: "Settings", href: "/settings", icon: Cog },
] as const;
