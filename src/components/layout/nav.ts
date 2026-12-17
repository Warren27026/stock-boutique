import { ChartNoAxesColumn, Package, Receipt, Settings2, type LucideIcon } from "lucide-react";

export interface NavItem {
  to: string;
  label: string;
  short: string;
  icon: LucideIcon;
  key: string;
}

export const NAV_ITEMS: NavItem[] = [
  { to: "/", label: "Tableau de bord", short: "Accueil", icon: ChartNoAxesColumn, key: "1" },
  { to: "/stock", label: "Stock", short: "Stock", icon: Package, key: "2" },
  { to: "/ventes", label: "Ventes", short: "Ventes", icon: Receipt, key: "3" },
  { to: "/reglages", label: "Réglages", short: "Réglages", icon: Settings2, key: "4" },
];

export const SHOP_NAME = (import.meta.env.VITE_SHOP_NAME as string | undefined) || "Réserve";
