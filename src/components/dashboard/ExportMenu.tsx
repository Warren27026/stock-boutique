import { Download, FileSpreadsheet, FileText, MessageCircle, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Menu } from "@/components/ui/menu";
import { useToast } from "@/context/ToastContext";
import { exportCsv, exportExcel, shareExcel } from "@/lib/export";
import type { Period } from "@/lib/stats";
import { errorMessage } from "@/lib/utils";
import { catalogueMessage, openWhatsApp, reportMessage } from "@/lib/whatsapp";
import type { Article } from "@/types/article";

export function ExportMenu({
  articles,
  compact,
  period = "30j",
}: {
  articles: Article[];
  compact?: boolean;
  period?: Period;
}) {
  const toast = useToast();
  const run = async (fn: () => void | Promise<void>, label?: string) => {
    try {
      await fn();
      if (label) toast.success("Export prêt", label);
    } catch (e) {
      toast.error("Export impossible", errorMessage(e));
    }
  };

  return (
    <Menu
      align="end"
      label="Exporter"
      items={[
        {
          key: "wa-report",
          label: "Rapport sur WhatsApp",
          icon: <MessageCircle className="text-[#25D366]" />,
          onSelect: () => openWhatsApp(reportMessage(articles, period)),
        },
        {
          key: "wa-excel",
          label: "Excel sur WhatsApp",
          icon: <Send className="text-[#25D366]" />,
          onSelect: () =>
            void run(async () => {
              const r = await shareExcel(articles);
              if (r === "downloaded") toast.toast({ tone: "info", title: "Fichier téléchargé", description: "Joignez-le dans la conversation WhatsApp qui vient de s'ouvrir." });
            }),
        },
        {
          key: "wa-catalogue",
          label: "Catalogue pour les clients",
          icon: <MessageCircle className="text-[#25D366]" />,
          onSelect: () => openWhatsApp(catalogueMessage([...articles].sort((a, b) => b.created_at.localeCompare(a.created_at)))),
        },
        {
          key: "xlsx",
          label: "Télécharger Excel",
          icon: <FileSpreadsheet />,
          onSelect: () => void run(() => exportExcel(articles), "Fichier Excel téléchargé"),
        },
        {
          key: "csv-ventes",
          label: "CSV des ventes",
          icon: <FileText />,
          onSelect: () => void run(() => exportCsv(articles, "ventes"), "ventes.csv téléchargé"),
        },
        {
          key: "csv-stock",
          label: "CSV du stock",
          icon: <FileText />,
          onSelect: () => void run(() => exportCsv(articles, "stock"), "stock.csv téléchargé"),
        },
      ]}
      trigger={(props) => (
        <Button variant="secondary" size={compact ? "icon" : "md"} aria-label="Exporter et partager" {...props}>
          <Download />
          {!compact && "Exporter"}
        </Button>
      )}
    />
  );
}
