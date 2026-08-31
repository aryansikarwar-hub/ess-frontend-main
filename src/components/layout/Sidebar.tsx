import { NavLink, useLocation } from 'react-router-dom';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { cn } from '@/lib/utils';
import { navigation, type NavItem } from '@/config/navigation';
import { useAuthStore } from '@/stores/authStore';
import { useUiStore } from '@/stores/uiStore';
import { useNotificationStore } from '@/stores/notificationStore';
import { Tooltip } from '@/components/ui/tooltip';
import { env } from '@/config/environment';

/**
 * Primary navigation.
 *
 * Three behaviours worth calling out:
 *
 *  - Items the current role cannot use are removed, not disabled. A greyed-out
 *    "Users" entry tells a QA engineer nothing except that they are not trusted.
 *  - Collapsed mode keeps icons at a fixed 40px hit target and moves the label
 *    into a tooltip; it never becomes a mystery-meat strip of glyphs.
 *  - Active state is decided by route matching, not by click handlers, so a
 *    deep link or a browser Back lands with the correct item highlighted.
 */
export function Sidebar() {
  const collapsed = useUiStore((state) => state.sidebarCollapsed);
  const toggle = useUiStore((state) => state.toggleSidebar);
  const can = useAuthStore((state) => state.can);

  return (
    <aside
      className={cn(
        'fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-sidebar-border bg-sidebar',
        'transition-[width] duration-200 ease-out lg:flex',
        collapsed ? 'w-sidebar-collapsed' : 'w-sidebar',
      )}
      aria-label="Primary"
    >
      <BrandMark collapsed={collapsed} />

      <nav className="no-scrollbar flex-1 overflow-y-auto px-2 py-3" aria-label="Main navigation">
        {navigation.map((section) => {
          const visible = section.items.filter((item) => can(item.permission));
          if (visible.length === 0) return null;

          return (
            <div key={section.id} className="mb-3.5 last:mb-0">
              {section.label ? (
                collapsed ? (
                  <div className="mx-2 mb-2 h-px bg-sidebar-border" role="presentation" />
                ) : (
                  <h2 className="mb-1 px-2.5 text-2xs font-semibold uppercase tracking-[0.08em] text-sidebar-muted">
                    {section.label}
                  </h2>
                )
              ) : null}

              <ul className="space-y-0.5">
                {visible.map((item) => (
                  <li key={item.id}>
                    <SidebarLink item={item} collapsed={collapsed} />
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </nav>

      <div className="border-t border-sidebar-border p-2">
        <button
          type="button"
          onClick={toggle}
          aria-expanded={!collapsed}
          className={cn(
            'flex h-8 w-full items-center gap-2.5 rounded-md px-2.5 text-xs font-medium',
            'text-sidebar-muted transition-colors hover:bg-accent hover:text-sidebar-foreground',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
            collapsed && 'justify-center px-0',
          )}
        >
          {collapsed ? (
            <PanelLeftOpen className="size-4 shrink-0" aria-hidden="true" />
          ) : (
            <>
              <PanelLeftClose className="size-4 shrink-0" aria-hidden="true" />
              Collapse
            </>
          )}
          <span className="sr-only">{collapsed ? 'Expand sidebar' : 'Collapse sidebar'}</span>
        </button>

        {!collapsed ? (
          <p className="px-2.5 pt-2 text-[0.625rem] leading-tight text-sidebar-muted">
            v{env.appVersion} · {env.appEnv}
          </p>
        ) : null}
      </div>
    </aside>
  );
}

function SidebarLink({ item, collapsed }: { item: NavItem; collapsed: boolean }) {
  const location = useLocation();
  const unread = useNotificationStore((state) => state.items.filter((entry) => !entry.read).length);

  const active = item.matchPrefix
    ? location.pathname === item.to || location.pathname.startsWith(`${item.to}/`)
    : location.pathname === item.to;

  const badgeCount = item.badgeKey === 'notifications' ? unread : 0;
  const Icon = item.icon;

  const link = (
    <NavLink
      to={item.to}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'group relative flex h-8 items-center gap-2.5 rounded-md pl-2.5 pr-2 text-sm font-medium transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
        'focus-visible:ring-offset-sidebar',
        active
          ? 'bg-sidebar-active font-semibold text-sidebar-active-foreground'
          : 'text-sidebar-muted hover:bg-accent hover:text-sidebar-foreground',
        collapsed && 'justify-center px-0',
      )}
    >
      {/* Active rail — survives greyscale printing and colour-blind viewing. */}
      {active ? (
        <span
          className="absolute inset-y-1.5 left-0 w-[2px] rounded-r-sm bg-primary"
          aria-hidden="true"
        />
      ) : null}

      <Icon className={cn('size-4 shrink-0', active ? 'text-sidebar-active-foreground' : 'text-sidebar-muted')} aria-hidden="true" />

      {collapsed ? (
        <span className="sr-only">{item.label}</span>
      ) : (
        <span className="min-w-0 flex-1 truncate">{item.label}</span>
      )}

      {badgeCount > 0 ? (
        collapsed ? (
          <span
            className="absolute right-2 top-1.5 size-1.5 rounded-full bg-critical"
            aria-label={`${badgeCount} unread`}
          />
        ) : (
          <span className="shrink-0 rounded-full bg-critical px-1.5 py-px text-[0.625rem] font-semibold leading-tight text-critical-foreground">
            {badgeCount > 99 ? '99+' : badgeCount}
            <span className="sr-only"> unread</span>
          </span>
        )
      ) : null}
    </NavLink>
  );

  if (!collapsed) return link;

  return (
    <Tooltip
      side="right"
      content={
        <div className="space-y-0.5">
          <p className="font-semibold">{item.label}</p>
          <p className="text-muted-foreground">{item.description}</p>
        </div>
      }
    >
      {link}
    </Tooltip>
  );
}

export function BrandMark({ collapsed }: { collapsed: boolean }) {
  return (
    <div
      className={cn(
        'flex h-header shrink-0 items-center gap-2.5 border-b border-sidebar-border px-3',
        collapsed && 'justify-center px-0',
      )}
    >
      <div
        className="flex size-7 shrink-0 items-center justify-center rounded-sm bg-primary text-primary-foreground"
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className="size-4">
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

      {!collapsed ? (
        <div className="min-w-0">
          <p className="truncate font-mono text-sm font-semibold leading-tight tracking-[0.02em] text-sidebar-foreground">
            ESS
          </p>
          <p className="truncate text-2xs leading-tight text-sidebar-muted">Predictive Intelligence</p>
        </div>
      ) : null}
    </div>
  );
}
