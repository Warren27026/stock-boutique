import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import type { Article } from "@/types/article";

type EditorState = { open: false } | { open: true; article: Article | null; template?: Article };

interface UIState {
  editor: EditorState;
  sellTarget: Article | null;
  detailId: string | null;
  openCreate: (template?: Article) => void;
  openEdit: (article: Article) => void;
  closeEditor: () => void;
  openSell: (article: Article) => void;
  closeSell: () => void;
  openDetail: (article: Article) => void;
  closeDetail: () => void;
}

const UIContext = createContext<UIState | null>(null);

export function UIProvider({ children }: { children: ReactNode }) {
  const [editor, setEditor] = useState<EditorState>({ open: false });
  const [sellTarget, setSellTarget] = useState<Article | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);

  const openCreate = useCallback((template?: Article) => setEditor({ open: true, article: null, template }), []);
  const openEdit = useCallback((article: Article) => setEditor({ open: true, article }), []);
  const closeEditor = useCallback(() => setEditor({ open: false }), []);
  const openSell = useCallback((article: Article) => setSellTarget(article), []);
  const closeSell = useCallback(() => setSellTarget(null), []);
  const openDetail = useCallback((article: Article) => setDetailId(article.id), []);
  const closeDetail = useCallback(() => setDetailId(null), []);

  const value = useMemo(
    () => ({
      editor,
      sellTarget,
      detailId,
      openCreate,
      openEdit,
      closeEditor,
      openSell,
      closeSell,
      openDetail,
      closeDetail,
    }),
    [editor, sellTarget, detailId, openCreate, openEdit, closeEditor, openSell, closeSell, openDetail, closeDetail],
  );

  return <UIContext.Provider value={value}>{children}</UIContext.Provider>;
}

export function useUI(): UIState {
  const ctx = useContext(UIContext);
  if (!ctx) throw new Error("useUI doit être utilisé dans <UIProvider>");
  return ctx;
}
