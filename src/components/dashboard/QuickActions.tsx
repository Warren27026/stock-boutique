import { useNavigate } from "react-router";
import { motion } from "framer-motion";
import { MessageCircle, Plus, ScanSearch, Send } from "lucide-react";
import { useUI } from "@/context/UIContext";
import type { Period } from "@/lib/stats";
import { catalogueMessage, openWhatsApp, reportMessage } from "@/lib/whatsapp";
import type { Article } from "@/types/article";

export function QuickActions({ articles, period }: { articles: Article[]; period: Period }) {
  const { openCreate } = useUI();
  const navigate = useNavigate();

  const actions = [
    {
      key: "add",
      label: "Ajouter",
      hint: "un article",
      icon: Plus,
      color: "var(--accent)",
      onClick: () => openCreate(),
    },
    {
      key: "sell",
      label: "Vendre",
      hint: "depuis le stock",
      icon: ScanSearch,
      color: "var(--cat-bleu)",
      onClick: () => navigate("/stock"),
    },
    {
      key: "report",
      label: "Rapport",
      hint: "sur WhatsApp",
      icon: Send,
      color: "#25D366",
      onClick: () => openWhatsApp(reportMessage(articles, period)),
    },
    {
      key: "catalogue",
      label: "Catalogue",
      hint: "aux clients",
      icon: MessageCircle,
      color: "var(--cat-framboise)",
      onClick: () =>
        openWhatsApp(catalogueMessage([...articles].sort((a, b) => b.created_at.localeCompare(a.created_at)))),
    },
  ];

  return (
    <div className="grid grid-cols-4 gap-2 sm:gap-3">
      {actions.map((a, i) => (
        <motion.button
          key={a.key}
          type="button"
          onClick={a.onClick}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 + i * 0.06, type: "spring", stiffness: 380, damping: 28 }}
          whileHover={{ y: -3 }}
          whileTap={{ scale: 0.95 }}
          className="group flex flex-col items-center gap-2 rounded-2xl border border-border bg-surface px-1 py-3.5 text-center transition-shadow hover:shadow-[0_14px_28px_-18px_rgb(0_0_0/0.35)] sm:flex-row sm:gap-3 sm:px-4 sm:text-left"
        >
          <span
            className="grid size-11 shrink-0 place-items-center rounded-xl transition-transform group-hover:rotate-[-6deg] group-hover:scale-105"
            style={{ background: `color-mix(in oklab, ${a.color} 15%, var(--surface))`, color: a.color }}
          >
            <a.icon className="size-5" strokeWidth={2} />
          </span>
          <span className="min-w-0">
            <span className="block text-[13px] font-semibold leading-tight sm:text-sm">{a.label}</span>
            <span className="hidden text-xs text-muted-foreground sm:block">{a.hint}</span>
          </span>
        </motion.button>
      ))}
    </div>
  );
}
