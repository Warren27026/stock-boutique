import { useLocation, useNavigate, useOutlet } from "react-router";
import { AnimatePresence } from "framer-motion";
import { ArticleDetailSheet } from "@/components/articles/ArticleDetail";
import { ArticleFormSheet } from "@/components/articles/ArticleForm";
import { SellDialog } from "@/components/articles/SellDialog";
import { useUI } from "@/context/UIContext";
import { useHotkeys } from "@/hooks/useHotkeys";
import { BottomTabBar } from "./BottomTabBar";
import { NAV_ITEMS } from "./nav";
import { Sidebar } from "./Sidebar";

export function AppShell() {
  const location = useLocation();
  const outlet = useOutlet();
  const navigate = useNavigate();
  const { openCreate, editor, sellTarget } = useUI();

  const overlayOpen = editor.open || !!sellTarget;
  useHotkeys(
    {
      n: () => openCreate(),
      ...Object.fromEntries(NAV_ITEMS.map((item) => [item.key, () => navigate(item.to)])),
    },
    !overlayOpen,
  );

  return (
    <div className="flex min-h-dvh">
      <Sidebar />
      <div className="min-w-0 flex-1">
        <AnimatePresence mode="wait" initial={false}>
          <div key={location.pathname}>{outlet}</div>
        </AnimatePresence>
      </div>
      <BottomTabBar />
      <ArticleFormSheet />
      <SellDialog />
      <ArticleDetailSheet />
    </div>
  );
}
