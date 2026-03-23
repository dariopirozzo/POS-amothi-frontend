import {
  Cog,
  HandCoins,
  LayoutDashboard,
  Package,
  ReceiptText,
  ShoppingCart,
} from "lucide-react";

export const NAV_ITEMS = [
  { label: "Inicio", href: "/dashboard", icon: LayoutDashboard },
  { label: "POS", href: "/pos", icon: ShoppingCart },
  { label: "Productos", href: "/products", icon: Package },
  { label: "Ventas", href: "/purchases", icon: ReceiptText },
  { label: "Caja", href: "/cash-register", icon: HandCoins },
  { label: "Configuración", href: "/settings", icon: Cog },
] as const;
