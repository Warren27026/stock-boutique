import { NavLink } from "react-router";
import { motion } from "framer-motion";
import { Plus } from "lucide-react";
import { useUI } from "@/context/UIContext";
import { cn } from "@/lib/utils";
import { NAV_ITEMS, type NavItem } from "./nav";

export function BottomTabBar() {
  const { openCreate } = useUI();
  const [first, second, third, fourth] = NAV_ITEMS as [NavItem, NavItem, NavItem, NavItem];

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/90 pb-[calc(5rem+env(safe-area-inset-bottom))] backdrop-blur-xl md:hidden">
      <div className="mx-auto grid h-16 max-w-md grid-cols-5 items-center px-2">
        <Tab item={first} />
        <Tab item={second} />
        <div className="flex justify-center">
          <motion.button
            type="button"
            whileTap={{ scale: 0.88, rotate: 90 }}
            initial={{ scale: 0, rotate: -90 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 400, damping: 18, delay: 0.15 }}
            onClick={() => openCreate()}
            aria-label="Ajouter un article"
            className="grid size-12 place-items-center rounded-2xl bg-accent text-accent-foreground shadow-[0_10px_24px_-8px_var(--accent)]"
          >
            <Plus className="size-6" strokeWidth={2.4} />
          </motion.button>
        </div>
        <Tab item={third} />
        <Tab item={fourth} />
      </div>
    </nav>
  );
}

function Tab({ item }: { item: NavItem }) {
  return (
    <NavLink
      to={item.to}
      end={item.to === "/"}
      className={({ isActive }) =>
        cn(
          "relative flex h-full flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors",
          isActive ? "text-foreground" : "text-subtle-foreground",
        )
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <motion.span
              layoutId="tab-active"
              className="absolute top-0 h-[3px] w-8 rounded-full bg-accent"
              transition={{ type: "spring", stiffness: 500, damping: 40 }}
            />
          )}
          <motion.span
            animate={isActive ? { y: [0, -4, 0], scale: [1, 1.12, 1] } : { y: 0, scale: 1 }}
            transition={{ duration: 0.35 }}
          >
            <item.icon className={cn("size-[22px]", isActive && "text-accent")} strokeWidth={isActive ? 2.1 : 1.7} />
          </motion.span>
          {item.short}
        </>
      )}
    </NavLink>
  );
}
