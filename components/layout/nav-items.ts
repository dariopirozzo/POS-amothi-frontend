import {
  Cog,
  HandCoins,
  LayoutDashboard,
  Package,
  ReceiptText,
  ShoppingCart,
  Users,
  ClipboardList,
  UserRoundCog,
} from "lucide-react";

export const NAV_ITEMS = [
  { label: "Inicio", href: "/dashboard", icon: LayoutDashboard, admin: true },
  { label: "Punto de venta", href: "/pos", icon: ShoppingCart },
  { label: "Productos", href: "/products", icon: Package },
  { label: "Clientes", href: "/customers", icon: Users },
  { label: "Ventas", href: "/purchases", icon: ReceiptText, admin: true },
  { label: "Caja", href: "/cash-register", icon: HandCoins },
  { label: "Operaciones", href: "/operations", icon: ClipboardList, admin: true },
  { label: "Vendedores", href: "/team", icon: UserRoundCog, admin: true },
  { label: "Configuración", href: "/settings", icon: Cog, admin: true },
] as const;
