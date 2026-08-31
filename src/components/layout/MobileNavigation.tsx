import { NavLink, useLocation } from 'react-router-dom';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Dialog, SheetContent, DialogTitle } from '@/components/ui/dialog';
import { navigation } from '@/config/navigation';
import { useAuthStore } from '@/stores/authStore';
import { useUiStore } from '@/stores/uiStore';
import { useNotificationStore } from '@/stores/notificationStore';
import { ROLE_LABELS } from '@/types/user';
import { initials } from '@/utils/formatting';
import { env } from '@/config/environment';
import * as React from 'react';

/**
 * Navigation drawer for tablet and phone.
 *
 * Shares the navigation model with the sidebar, so the two can never drift.
 * Built on Radix Dialog, which brings the focus trap, scroll lock and Escape
 * handling that a hand-rolled drawer invariably gets wrong.
 */
export function MobileNavigation() {
  const open = useUiStore((state) => state.mobileNavOpen);
  const setOpen = useUiStore((state) => state.setMobileNavOpen);
  const can = useAuthStore((state) => state.can);
  const user = useAuthStore((state) => state.user);
  const unread = useNotificationStore((state) => state.items.filter((item) => !item.read).length);
  const location = useLocation();

  // Any navigation closes the drawer — including a browser Back gesture.
  React.useEffect(() => {
    setOpen(false);
  }, [location.pathname, setOpen]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <SheetContent side="left" width="w-[17rem] sm:max-w-[17rem]" className="bg-sidebar p-0">
        <DialogTitle className="sr-only">Navigation menu</DialogTitle>

        <div className="flex h-header shrink-0 items-center gap-2.5 border-b border-sidebar-border px-3">
          <div
            className="flex size-8 shrink-0 items-center justify-center rounded bg-primary text-primary-foreground"
            aria-hidden="true"
          >
            <svg viewBox="0 0 24 24" className="size-5">
              <path
                d="M3 16.5 L8 16.5 L11 8 L14.5 19 L17.5 13 L21 13"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold leading-tight text-sidebar-foreground">ESS</p>
            <p className="truncate text-2xs leading-tight text-sidebar-muted">Predictive Intelligence</p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="ml-auto rounded p-1 text-sidebar-muted transition-colors hover:bg-sidebar-active hover:text-sidebar-foreground"
          >
            <X className="size-4" />
            <span className="sr-only">Close navigation</span>
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-2 py-3" aria-label="Main navigation">
          {navigation.map((section) => {
            const visible = section.items.filter((item) => can(item.permission));
            if (visible.length === 0) return null;

            return (
              <div key={section.id} className="mb-4 last:mb-0">
                {section.label ? (
                  <h2 className="mb-1.5 px-2 text-2xs font-semibold uppercase tracking-[0.08em] text-sidebar-muted">
                    {section.label}
                  </h2>
                ) : null}
                <ul className="space-y-0.5">
                  {visible.map((item) => {
                    const Icon = item.icon;
                    const active = item.matchPrefix
                      ? location.pathname.startsWith(item.to)
                      : location.pathname === item.to;
                    const badge = item.badgeKey === 'notifications' ? unread : 0;

                    return (
                      <li key={item.id}>
                        <NavLink
                          to={item.to}
                          aria-current={active ? 'page' : undefined}
                          className={cn(
                            // 44px rows: comfortable thumb targets on a phone.
                            'flex h-11 items-center gap-3 rounded-md px-2.5 text-sm font-medium transition-colors',
                            active
                              ? 'bg-sidebar-active text-sidebar-foreground'
                              : 'text-sidebar-muted hover:bg-sidebar-active/60 hover:text-sidebar-foreground',
                          )}
                        >
                          <Icon className="size-4 shrink-0" aria-hidden="true" />
                          <span className="min-w-0 flex-1 truncate">{item.label}</span>
                          {badge > 0 ? (
                            <span className="shrink-0 rounded-full bg-critical px-1.5 py-px text-[0.625rem] font-semibold text-critical-foreground">
                              {badge > 99 ? '99+' : badge}
                            </span>
                          ) : null}
                        </NavLink>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </nav>

        {user ? (
          <div className="flex items-center gap-2.5 border-t border-sidebar-border p-3">
            <span
              className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground"
              aria-hidden="true"
            >
              {initials(user.name)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium text-sidebar-foreground">{user.name}</p>
              <p className="truncate text-2xs text-sidebar-muted">{ROLE_LABELS[user.role]}</p>
            </div>
            <span className="shrink-0 text-[0.625rem] text-sidebar-muted">v{env.appVersion}</span>
          </div>
        ) : null}
      </SheetContent>
    </Dialog>
  );
}
