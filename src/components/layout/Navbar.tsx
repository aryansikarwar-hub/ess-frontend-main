import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  Check,
  ChevronDown,
  LogOut,
  Menu,
  Monitor,
  Moon,
  Search,
  Settings,
  Sun,
  UserCircle2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Tooltip } from '@/components/ui/tooltip';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuthStore } from '@/stores/authStore';
import { useUiStore, type ThemeMode } from '@/stores/uiStore';
import { useNotificationStore } from '@/stores/notificationStore';
import { useSystemHealth } from '@/hooks/useSystemHealth';
import { ROLE_LABELS } from '@/types/user';
import { SERVICE_TOKENS } from '@/utils/riskUtils';
import { formatRelative } from '@/utils/dateUtils';
import { initials } from '@/utils/formatting';
import { Breadcrumbs } from './Breadcrumbs';

export function Navbar() {
  const setMobileNavOpen = useUiStore((state) => state.setMobileNavOpen);
  const setPaletteOpen = useUiStore((state) => state.setCommandPaletteOpen);

  return (
    <header className="sticky top-0 z-20 flex h-header shrink-0 items-center gap-2 border-b border-border bg-card/95 px-3 backdrop-blur supports-[backdrop-filter]:bg-card/80 sm:px-4">
      <Button
        variant="ghost"
        size="icon-sm"
        className="lg:hidden"
        onClick={() => setMobileNavOpen(true)}
        aria-label="Open navigation menu"
      >
        <Menu aria-hidden="true" />
      </Button>

      <Breadcrumbs className="hidden min-w-0 flex-1 sm:block" />
      <div className="flex-1 sm:hidden" />

      {/* Global search — a button, not an input: the palette owns the field. */}
      <button
        type="button"
        onClick={() => setPaletteOpen(true)}
        className={cn(
          'hidden h-8 items-center gap-2 rounded-md border border-input bg-surface-sunken px-2.5',
          'text-xs text-muted-foreground transition-colors hover:bg-accent md:flex',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        )}
      >
        <Search className="size-3.5" aria-hidden="true" />
        <span className="w-40 text-left lg:w-56">Search…</span>
        <kbd className="flex h-4 items-center rounded border border-border bg-card px-1 font-sans text-[0.625rem] font-medium">
          ⌘K
        </kbd>
      </button>

      <Button
        variant="ghost"
        size="icon-sm"
        className="md:hidden"
        onClick={() => setPaletteOpen(true)}
        aria-label="Search"
      >
        <Search aria-hidden="true" />
      </Button>

      <SystemHealthIndicator />
      <NotificationBell />

      <Separator orientation="vertical" className="mx-0.5 h-6" />

      <ThemeToggle />
      <UserMenu />
    </header>
  );
}

/* -------------------------------------------------------------------------- */

function SystemHealthIndicator() {
  const { data } = useSystemHealth();
  if (!data) return null;

  const tokens = SERVICE_TOKENS[data.status];
  const degraded = data.services.filter((service) => service.status !== 'operational');

  return (
    <Tooltip
      content={
        <div className="space-y-1">
          <p className="font-semibold">
            Platform {data.status === 'operational' ? 'operational' : data.status}
          </p>
          {degraded.length === 0 ? (
            <p className="text-muted-foreground">All {data.services.length} services healthy.</p>
          ) : (
            <ul className="space-y-0.5 text-muted-foreground">
              {degraded.map((service) => (
                <li key={service.id}>
                  {service.name} — {service.status}
                </li>
              ))}
            </ul>
          )}
          <p className="text-muted-foreground">Checked {formatRelative(data.checkedAt)}</p>
        </div>
      }
    >
      <Link
        to="/admin/system-health"
        className={cn(
          'hidden h-8 items-center gap-1.5 rounded-md border px-2 text-2xs font-semibold transition-colors sm:flex',
          tokens.soft,
        )}
      >
        <span
          className={cn(
            'size-1.5 rounded-full',
            data.status === 'operational' ? 'bg-healthy' : data.status === 'warning' ? 'bg-warning' : 'bg-critical',
            data.status !== 'operational' && 'animate-pulse-ring',
          )}
          aria-hidden="true"
        />
        <span className="hidden lg:inline">
          {data.status === 'operational' ? 'All systems operational' : `${degraded.length} degraded`}
        </span>
        <span className="lg:hidden">System</span>
      </Link>
    </Tooltip>
  );
}

function NotificationBell() {
  const items = useNotificationStore((state) => state.items);
  const unread = items.filter((item) => !item.read);
  const critical = unread.filter((item) => item.category === 'critical').length;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" className="relative" aria-label={`Notifications, ${unread.length} unread`}>
          <Bell aria-hidden="true" />
          {unread.length > 0 ? (
            <span
              className={cn(
                'absolute -right-0.5 -top-0.5 flex min-w-[1.05rem] items-center justify-center rounded-full px-1',
                'text-[0.625rem] font-semibold leading-[1.05rem]',
                critical > 0 ? 'bg-critical text-critical-foreground' : 'bg-primary text-primary-foreground',
              )}
              aria-hidden="true"
            >
              {unread.length > 9 ? '9+' : unread.length}
            </span>
          ) : null}
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between px-3 py-2">
          <span className="text-xs font-semibold">Notifications</span>
          {unread.length > 0 ? (
            <Badge variant="critical" size="sm">
              {unread.length} unread
            </Badge>
          ) : null}
        </div>
        <Separator />

        <ul className="max-h-80 overflow-y-auto">
          {items.slice(0, 6).map((item) => (
            <li key={item.id}>
              <Link
                to={item.href ?? '/notifications'}
                className={cn(
                  'flex gap-2.5 border-b border-border px-3 py-2.5 transition-colors last:border-0 hover:bg-accent',
                  !item.read && 'bg-primary-soft/40',
                )}
              >
                <span
                  className={cn(
                    'mt-1 size-1.5 shrink-0 rounded-full',
                    item.category === 'critical'
                      ? 'bg-critical'
                      : item.category === 'warning'
                        ? 'bg-warning'
                        : item.category === 'system'
                          ? 'bg-muted-foreground'
                          : 'bg-info',
                  )}
                  aria-hidden="true"
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-medium">{item.title}</span>
                  <span className="mt-0.5 block line-clamp-2 text-2xs leading-relaxed text-muted-foreground">
                    {item.message}
                  </span>
                  <span className="mt-0.5 block text-2xs text-muted-foreground">
                    {formatRelative(item.createdAt)}
                  </span>
                </span>
              </Link>
            </li>
          ))}
          {items.length === 0 ? (
            <li className="px-3 py-8 text-center text-xs text-muted-foreground">
              You are all caught up.
            </li>
          ) : null}
        </ul>

        <Separator />
        <DropdownMenuItem asChild className="justify-center py-2 text-xs font-medium text-primary">
          <Link to="/notifications">View all notifications</Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function ThemeToggle() {
  const mode = useUiStore((state) => state.theme.mode);
  const setTheme = useUiStore((state) => state.setTheme);
  const toggleTheme = useUiStore((state) => state.toggleTheme);

  const options: { value: ThemeMode; label: string; icon: typeof Sun }[] = [
    { value: 'light', label: 'Light', icon: Sun },
    { value: 'dark', label: 'Dark', icon: Moon },
    { value: 'system', label: 'System', icon: Monitor },
  ];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`Theme: ${mode}. Change theme`}
          // A plain click flips light/dark; the menu is there for "system".
          onContextMenu={(event) => {
            event.preventDefault();
            toggleTheme();
          }}
        >
          <Sun className="size-4 dark:hidden" aria-hidden="true" />
          <Moon className="hidden size-4 dark:block" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-36">
        <DropdownMenuLabel>Appearance</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {options.map((option) => {
          const Icon = option.icon;
          return (
            <DropdownMenuItem key={option.value} onSelect={() => setTheme(option.value)}>
              <Icon aria-hidden="true" />
              {option.label}
              {mode === option.value ? <Check className="ml-auto size-3.5 text-primary" /> : null}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function UserMenu() {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const navigate = useNavigate();

  if (!user) return null;

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className={cn(
            'flex h-8 items-center gap-2 rounded-md pl-1 pr-1.5 transition-colors hover:bg-accent',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          )}
        >
          <span
            className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-[0.625rem] font-semibold text-primary-foreground"
            aria-hidden="true"
          >
            {initials(user.name)}
          </span>
          <span className="hidden min-w-0 text-left lg:block">
            <span className="block truncate text-xs font-medium leading-tight">{user.name}</span>
            <span className="block truncate text-[0.625rem] leading-tight text-muted-foreground">
              {ROLE_LABELS[user.role]}
            </span>
          </span>
          <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
          <span className="sr-only">Open user menu</span>
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-60">
        <div className="px-2 py-1.5">
          <p className="truncate text-sm font-medium">{user.name}</p>
          <p className="truncate text-xs text-muted-foreground">{user.email}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-1">
            <Badge variant="secondary" size="sm">
              {ROLE_LABELS[user.role]}
            </Badge>
            {user.mfaEnabled ? (
              <Badge variant="healthy" size="sm">
                MFA on
              </Badge>
            ) : (
              <Badge variant="warning" size="sm">
                MFA off
              </Badge>
            )}
          </div>
        </div>

        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to="/notifications">
            <UserCircle2 aria-hidden="true" />
            My notifications
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/admin/settings">
            <Settings aria-hidden="true" />
            Preferences
          </Link>
        </DropdownMenuItem>

        <DropdownMenuSeparator />
        <DropdownMenuItem destructive onSelect={handleLogout}>
          <LogOut aria-hidden="true" />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
