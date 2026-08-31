import * as React from 'react';
import { Link } from 'react-router-dom';
import { AlertOctagon, AlertTriangle, BellOff, CheckCheck, Info, Server } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { PageHeader } from '@/components/common/PageHeader';
import { SearchInput } from '@/components/common/SearchInput';
import { EmptyState } from '@/components/common/EmptyState';
import { ListSkeleton } from '@/components/common/SkeletonLoader';
import { ErrorState } from '@/components/common/ErrorState';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabCount } from '@/components/ui/tabs';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
} from '@/hooks/useNotifications';
import type { AppNotification, NotificationCategory } from '@/types/notification';
import { formatDateTime, formatRelative } from '@/utils/dateUtils';

const CATEGORY_META: Record<
  NotificationCategory,
  { label: string; icon: LucideIcon; dot: string; badge: 'critical' | 'warning' | 'info' | 'muted' }
> = {
  critical: { label: 'Critical', icon: AlertOctagon, dot: 'bg-critical', badge: 'critical' },
  warning: { label: 'Warning', icon: AlertTriangle, dot: 'bg-warning', badge: 'warning' },
  information: { label: 'Information', icon: Info, dot: 'bg-info', badge: 'info' },
  system: { label: 'System', icon: Server, dot: 'bg-muted-foreground', badge: 'muted' },
};

export default function Notifications() {
  const [search, setSearch] = React.useState('');
  const [category, setCategory] = React.useState<'all' | 'unread' | NotificationCategory>('all');
  const [detail, setDetail] = React.useState<AppNotification | null>(null);

  const { data, isLoading, isError, error, refetch } = useNotifications();
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();

  const all = data ?? [];
  const counts = {
    all: all.length,
    unread: all.filter((item) => !item.read).length,
    critical: all.filter((item) => item.category === 'critical').length,
    warning: all.filter((item) => item.category === 'warning').length,
    information: all.filter((item) => item.category === 'information').length,
    system: all.filter((item) => item.category === 'system').length,
  };

  const rows = React.useMemo(() => {
    const needle = search.trim().toLowerCase();
    return all.filter((item) => {
      if (category === 'unread' && item.read) return false;
      if (category !== 'all' && category !== 'unread' && item.category !== category) return false;
      if (!needle) return true;
      return (
        item.title.toLowerCase().includes(needle) ||
        item.message.toLowerCase().includes(needle) ||
        item.source.toLowerCase().includes(needle)
      );
    });
  }, [all, category, search]);

  const open = (notification: AppNotification) => {
    setDetail(notification);
    if (!notification.read) markRead.mutate(notification.id);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Notifications"
        subtitle="Everything the platform has raised — model findings, threshold breaches, ingestion outcomes and system events."
        actions={
          counts.unread > 0 ? (
            <Button size="sm" variant="outline" onClick={() => markAllRead.mutate()} loading={markAllRead.isPending}>
              <CheckCheck aria-hidden="true" />
              Mark all read
            </Button>
          ) : null
        }
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search notifications…"
            label="Search notifications"
            className="sm:max-w-xs"
          />

          <Tabs value={category} onValueChange={(value) => setCategory(value as typeof category)}>
            <TabsList variant="pill" className="h-9">
              <TabsTrigger value="all">
                All<TabCount>{counts.all}</TabCount>
              </TabsTrigger>
              <TabsTrigger value="unread">
                Unread<TabCount>{counts.unread}</TabCount>
              </TabsTrigger>
              <TabsTrigger value="critical">
                Critical<TabCount>{counts.critical}</TabCount>
              </TabsTrigger>
              <TabsTrigger value="warning">
                Warning<TabCount>{counts.warning}</TabCount>
              </TabsTrigger>
              <TabsTrigger value="information">
                Information<TabCount>{counts.information}</TabCount>
              </TabsTrigger>
              <TabsTrigger value="system">
                System<TabCount>{counts.system}</TabCount>
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </PageHeader>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="px-4">
              <ListSkeleton rows={6} />
            </div>
          ) : isError ? (
            <ErrorState error={error} onRetry={() => void refetch()} />
          ) : rows.length === 0 ? (
            <EmptyState
              icon={BellOff}
              title={category === 'unread' ? 'Nothing unread' : 'No notifications'}
              description={
                search
                  ? `No notification matches “${search}”.`
                  : category === 'unread'
                    ? 'You have read everything. New findings will appear here as they are raised.'
                    : 'The platform has not raised anything in this category.'
              }
            />
          ) : (
            <ul className="divide-y divide-border">
              {rows.map((item) => {
                const meta = CATEGORY_META[item.category];
                const Icon = meta.icon;

                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => open(item)}
                      className={cn(
                        'flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-accent/50',
                        'focus-visible:outline-none focus-visible:bg-accent/60',
                        !item.read && 'bg-primary-soft/30',
                      )}
                    >
                      <span
                        className={cn(
                          'mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full',
                          item.category === 'critical' && 'bg-critical-soft text-critical',
                          item.category === 'warning' && 'bg-warning-soft text-warning',
                          item.category === 'information' && 'bg-info-soft text-info',
                          item.category === 'system' && 'bg-muted text-muted-foreground',
                        )}
                        aria-hidden="true"
                      >
                        <Icon className="size-3.5" />
                      </span>

                      <span className="min-w-0 flex-1">
                        <span className="flex items-start justify-between gap-3">
                          <span
                            className={cn(
                              'min-w-0 truncate text-sm',
                              item.read ? 'font-medium' : 'font-semibold',
                            )}
                          >
                            {item.title}
                          </span>
                          <span className="shrink-0 text-2xs text-muted-foreground">
                            {formatRelative(item.createdAt)}
                          </span>
                        </span>

                        <span className="mt-0.5 block line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                          {item.message}
                        </span>

                        <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <Badge variant={meta.badge} size="sm">
                            {meta.label}
                          </Badge>
                          <span className="text-2xs text-muted-foreground">{item.source}</span>
                          {item.actor ? (
                            <span className="text-2xs text-muted-foreground">· {item.actor}</span>
                          ) : null}
                        </span>
                      </span>

                      {!item.read ? (
                        <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" aria-label="Unread" />
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* Detail */}
      <Dialog open={Boolean(detail)} onOpenChange={(next) => !next && setDetail(null)}>
        <DialogContent size="default">
          {detail ? (
            <>
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant={CATEGORY_META[detail.category].badge} size="sm">
                    {CATEGORY_META[detail.category].label}
                  </Badge>
                  <span className="text-2xs text-muted-foreground">{detail.source}</span>
                </div>
                <DialogTitle>{detail.title}</DialogTitle>
                <DialogDescription>
                  {formatDateTime(detail.createdAt)}
                  {detail.actor ? ` · raised by ${detail.actor}` : ''}
                </DialogDescription>
              </DialogHeader>

              <DialogBody>
                <p className="text-sm leading-relaxed">{detail.message}</p>
              </DialogBody>

              <DialogFooter>
                <Button variant="ghost" onClick={() => setDetail(null)}>
                  Close
                </Button>
                {detail.href ? (
                  <Button asChild>
                    <Link to={detail.href} onClick={() => setDetail(null)}>
                      Open
                    </Link>
                  </Button>
                ) : null}
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
