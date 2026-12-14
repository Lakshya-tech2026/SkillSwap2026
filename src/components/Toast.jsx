import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useSkillSwap } from '../context/SkillSwapContext';

const STYLES = {
  success: {
    wrap: 'border-emerald-200 bg-emerald-50 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/90 dark:text-emerald-100',
    icon: <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />,
  },
  error: {
    wrap: 'border-rose-200 bg-rose-50 text-rose-950 dark:border-rose-800 dark:bg-rose-950/90 dark:text-rose-100',
    icon: <XCircle className="h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />,
  },
  warning: {
    wrap: 'border-amber-200 bg-amber-50 text-amber-950 dark:border-amber-800 dark:bg-amber-950/90 dark:text-amber-100',
    icon: <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />,
  },
  info: {
    wrap: 'border-blue-200 bg-blue-50 text-blue-950 dark:border-blue-800 dark:bg-blue-950/90 dark:text-blue-100',
    icon: <Info className="h-5 w-5 shrink-0 text-blue-600 dark:text-blue-400" />,
  },
};

export default function Toast() {
  const { toast, clearToast } = useSkillSwap();
  if (!toast) return null;

  const style = STYLES[toast.type] || STYLES.info;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed right-3 top-2 z-50 w-[calc(100vw-1.5rem)] max-w-md transition-all duration-200 sm:right-4 sm:top-20"
    >
      <div className={`flex items-start gap-3 rounded-2xl border p-4 shadow-xl backdrop-blur-md ${style.wrap}`}>
        <div className="mt-0.5">{style.icon}</div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">{toast.title}</p>
          <p className="mt-0.5 text-xs leading-relaxed opacity-90">{toast.message}</p>
        </div>
        <button
          type="button"
          onClick={clearToast}
          aria-label="Dismiss notification"
          className="rounded-lg p-1 opacity-70 transition hover:bg-black/5 hover:opacity-100 dark:hover:bg-white/10"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
