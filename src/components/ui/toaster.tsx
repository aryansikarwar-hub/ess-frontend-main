import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useNotificationStore, type ToastVariant } from '@/stores/notificationStore';

const VARIANT_CONFIG: Record<
  ToastVariant,
  { icon: typeof Info; iconClass: string; borderClass: string; role: 'status' | 'alert' }
> = {
  success: { icon: CheckCircle2, iconClass: 'text-healthy', borderClass: 'border-l-healthy', role: 'status' },
  error: { icon: XCircle, iconClass: 'text-critical', borderClass: 'border-l-critical', role: 'alert' },
  warning: { icon: AlertTriangle, iconClass: 'text-warning', borderClass: 'border-l-warning', role: 'alert' },
  info: { icon: Info, iconClass: 'text-info', borderClass: 'border-l-info', role: 'status' },
};

/**
 * Toast host, mounted once by the app shell.
 *
 * The live region is polite for confirmations and assertive for failures, so a
 * screen reader announces an error immediately but does not interrupt the user
 * to say a filter was applied.
 */
export function Toaster() {
  const toasts = useNotificationStore((state) => state.toasts);
  const dismiss = useNotificationStore((state) => state.dismissToast);

  if (toasts.length === 0) return null;

  return (
    <div
      className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2"
      aria-live="polite"
      aria-atomic="false"
    >
      {toasts.map((toast) => {
        const config = VARIANT_CONFIG[toast.variant];
        const Icon = config.icon;

        return (
          <div
            key={toast.id}
            role={config.role}
            className={cn(
              'pointer-events-auto flex animate-fade-in items-start gap-2.5 rounded-md border border-l-[3px]',
              'border-border bg-popover p-3 shadow-popover',
              config.borderClass,
            )}
          >
            <Icon className={cn('mt-px size-4 shrink-0', config.iconClass)} aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium leading-tight">{toast.title}</p>
              {toast.description ? (
                <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{toast.description}</p>
              ) : null}
              {toast.action ? (
                <button
                  type="button"
                  onClick={() => {
                    toast.action?.onClick();
                    dismiss(toast.id);
                  }}
                  className="mt-1.5 text-xs font-semibold text-primary underline-offset-2 hover:underline"
                >
                  {toast.action.label}
                </button>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => dismiss(toast.id)}
              className="-m-1 rounded p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <X className="size-3.5" />
              <span className="sr-only">Dismiss notification</span>
            </button>
          </div>
        );
      })}
    </div>
  );
}
