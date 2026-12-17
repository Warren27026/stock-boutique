import { NavLink } from "react-router";
import { motion } from "framer-motion";
import { LogOut, Moon, Plus, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { useAuth } from "@/context/AuthContext";
import { useUI } from "@/context/UIContext";
import { useTheme } from "@/hooks/useTheme";
import { cn } from "@/lib/utils";
import { NAV_ITEMS, SHOP_NAME } from "./nav";

export function Sidebar() {
  const { openCreate } = useUI();
  const { user, signOut } = useAuth();
  const { theme, toggle } = useTheme();

  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-border bg-background px-3 py-5 md:flex">
      <div className="flex items-center gap-2.5 px-2">
        <motion.span
          whileHover={{ rotate: -8, scale: 1.05 }}
          className="grid size-8 place-items-center rounded-lg bg-accent font-display text-lg italic leading-none text-accent-foreground"
        >
          {SHOP_NAME.charAt(0)}
        </motion.span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold leading-tight">{SHOP_NAME}</p>
          <p className="text-xs text-muted-foreground">Gestion de stock</p>
        </div>
      </div>

      <Button onClick={() => openCreate()} variant="accent" className="mt-6 justify-between" size="md">
        <span className="flex items-center gap-2">
          <Plus />
          Ajouter un article
        </span>
        <Kbd className="border-current/20 bg-white/15 text-current">N</Kbd>
      </Button>

      <nav className="mt-6 flex flex-col gap-0.5">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/"}
            className={({ isActive }) =>
              cn(
                "relative flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm transition-colors",
                isActive ? "font-medium text-foreground" : "text-muted-foreground hover:text-foreground",
              )
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <motion.span
                    layoutId="sidebar-active"
                    className="absolute inset-0 rounded-lg border border-border bg-surface"
                    transition={{ type: "spring", stiffness: 500, damping: 40 }}
                  />
                )}
                <item.icon className={cn("relative size-4 transition-colors", isActive && "text-accent")} strokeWidth={isActive ? 2.2 : 1.8} />
                <span className="relative flex-1">{item.label}</span>
                <span className="relative text-[11px] text-subtle-foreground">{item.key}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto space-y-1 border-t border-border pt-4">
        <button
          type="button"
          onClick={toggle}
          className="flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-sm text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground"
        >
          {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
          {theme === "dark" ? "Mode clair" : "Mode sombre"}
        </button>
        <button
          type="button"
          onClick={() => void signOut()}
          className="flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-sm text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground"
        >
          <LogOut className="size-4" />
          <span className="min-w-0 flex-1 truncate text-left">{user?.email}</span>
        </button>
      </div>
    </aside>
  );
}
