import type { ReactNode } from "react";
import { motion } from "framer-motion";

export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <motion.main
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6, transition: { duration: 0.12 } }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="mx-auto w-full max-w-[1280px] px-4 pb-[calc(11rem+env(safe-area-inset-bottom))] pt-6 md:px-8 md:pb-12 md:pt-10"
    >
      {children}
    </motion.main>
  );
}
