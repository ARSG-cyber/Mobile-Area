import { AlertTriangle, Inbox, Loader2, RefreshCw } from 'lucide-react';

export function LoadingState({ message = 'Loading market data...' }: { message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-14 text-center">
      <Loader2 className="h-8 w-8 animate-spin text-brand-600 dark:text-brand-400" />
      <p className="mt-3 text-sm font-medium text-slate-600 dark:text-slate-400">{message}</p>
    </div>
  );
}

export function CardGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="ma-card animate-pulse p-4">
          <div className="h-44 rounded-lg bg-slate-200 dark:bg-navy-800" />
          <div className="mt-4 h-3 w-16 rounded bg-slate-200 dark:bg-navy-800" />
          <div className="mt-2 h-5 w-3/4 rounded bg-slate-200 dark:bg-navy-800" />
          <div className="mt-3 h-4 w-1/2 rounded bg-slate-200 dark:bg-navy-800" />
          <div className="mt-4 h-9 w-full rounded-lg bg-slate-200 dark:bg-navy-800" />
        </div>
      ))}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="ma-card flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500 dark:bg-navy-800 dark:text-slate-400">
        <Inbox className="h-6 w-6" />
      </div>
      <h3 className="mt-4 text-base font-semibold text-slate-900 dark:text-white">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-slate-500 dark:text-slate-400">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({
  message = 'Unable to load requested data.',
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="ma-card flex flex-col items-center justify-center border-rose-200 bg-rose-50/40 px-6 py-10 text-center dark:border-rose-900/50 dark:bg-rose-950/20">
      <AlertTriangle className="h-8 w-8 text-rose-600 dark:text-rose-400" />
      <h3 className="mt-3 text-base font-semibold text-slate-900 dark:text-white">Data Unavailable</h3>
      <p className="mt-1 max-w-md text-sm text-slate-600 dark:text-slate-300">{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="ma-btn-secondary mt-4">
          <RefreshCw className="h-4 w-4" />
          Retry
        </button>
      )}
    </div>
  );
}
