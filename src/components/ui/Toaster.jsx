'use client';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Info, TriangleAlert, X } from 'lucide-react';
import { useToasts } from '@/stores/toast';

const ICONS = { success: CheckCircle2, error: TriangleAlert, info: Info };
const COLORS = { success: 'text-emerald-400', error: 'text-vault-accent', info: 'text-vault-gold' };

export default function Toaster() {
  const { toasts, dismiss } = useToasts();
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-20 z-[100] flex flex-col items-center gap-2 px-4 md:bottom-6 md:items-end md:pr-6">
      <AnimatePresence>
        {toasts.map((t) => {
          const Icon = ICONS[t.type] || Info;
          return (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 20, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.96 }}
              className="pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-lg border border-white/10 bg-vault-card/95 px-4 py-3 text-sm shadow-card backdrop-blur"
              role={t.type === 'error' ? 'alert' : 'status'}
            >
              <Icon className={`h-5 w-5 shrink-0 ${COLORS[t.type]}`} />
              <span className="flex-1">{t.message}</span>
              <button type="button" onClick={() => dismiss(t.id)} aria-label="Dismiss" className="text-vault-muted hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
