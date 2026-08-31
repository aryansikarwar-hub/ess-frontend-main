import * as React from 'react';
import { ShieldCheck, ShieldOff, UserPlus, Users as UsersIcon } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { MetricCard } from '@/components/common/MetricCard';
import { DataTable, type DataTableColumn } from '@/components/common/DataTable';
import { FilterBar, type FilterDefinition } from '@/components/common/FilterBar';
import { ExportMenu } from '@/components/common/ExportMenu';
import { StatusBadge } from '@/components/common/StatusBadge';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Field, Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { AuditTrail } from '@/components/audit/AuditTrail';
import { useInviteUser, useUpdateUserRole, useUpdateUserStatus, useUsers } from '@/hooks/useUsers';
import { useAuditTrail } from '@/hooks/useSystemHealth';
import { useTableState } from '@/hooks/useTableState';
import { useAuthStore } from '@/stores/authStore';
import type { User, UserRole } from '@/types/user';
import { ROLE_DESCRIPTIONS, ROLE_LABELS, ROLE_PERMISSIONS, USER_ROLES, USER_STATUSES } from '@/types/user';
import { formatRelative } from '@/utils/dateUtils';
import { initials, titleCase } from '@/utils/formatting';
import { mockUsers } from '@/data/mockUsers';

export default function Users() {
  const currentUser = useAuthStore((state) => state.user);
  const [inviteOpen, setInviteOpen] = React.useState(false);
  const [roleChange, setRoleChange] = React.useState<{ user: User; role: UserRole } | null>(null);
  const [statusChange, setStatusChange] = React.useState<{ user: User; suspend: boolean } | null>(null);

  const table = useTableState({
    defaultSort: { field: 'name', direction: 'asc' },
    filterKeys: ['role', 'status', 'department'],
  });

  const { data, isLoading, isFetching, error, refetch } = useUsers(table.queryParams);
  const audit = useAuditTrail({ pageSize: 8, filters: { resourceType: ['User'] } });

  const updateRole = useUpdateUserRole();
  const updateStatus = useUpdateUserStatus();
  const invite = useInviteUser();

  const active = mockUsers.filter((user) => user.status === 'active').length;
  const withoutMfa = mockUsers.filter((user) => user.status === 'active' && !user.mfaEnabled).length;
  const pending = mockUsers.filter((user) => user.status === 'invited').length;

  const filters: FilterDefinition[] = [
    {
      key: 'role',
      label: 'Role',
      options: USER_ROLES.map((role) => ({
        label: ROLE_LABELS[role],
        value: role,
        count: mockUsers.filter((user) => user.role === role).length,
      })),
    },
    {
      key: 'status',
      label: 'Status',
      options: USER_STATUSES.map((status) => ({
        label: titleCase(status),
        value: status,
        count: mockUsers.filter((user) => user.status === status).length,
      })),
    },
    {
      key: 'department',
      label: 'Department',
      options: Array.from(new Set(mockUsers.map((user) => user.department))).map((department) => ({
        label: department,
        value: department,
      })),
    },
  ];

  const columns: DataTableColumn<User>[] = [
    {
      id: 'name',
      header: 'Name',
      sortable: true,
      locked: true,
      primary: true,
      cell: (user) => (
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-[0.625rem] font-semibold text-primary-foreground"
            aria-hidden="true"
          >
            {initials(user.name)}
          </span>
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 truncate text-xs font-medium">
              {user.name}
              {user.id === currentUser?.id ? (
                <Badge variant="muted" size="sm">
                  You
                </Badge>
              ) : null}
            </p>
            <p className="truncate text-2xs text-muted-foreground">{user.department}</p>
          </div>
        </div>
      ),
    },
    {
      id: 'email',
      header: 'Email',
      sortable: true,
      cell: (user) => <span className="truncate font-mono text-2xs">{user.email}</span>,
    },
    {
      id: 'employeeId',
      header: 'Employee ID',
      sortable: true,
      width: 'w-32',
      hiddenByDefault: true,
      cell: (user) => <span className="ident-sm">{user.employeeId}</span>,
    },
    {
      id: 'role',
      header: 'Role',
      sortable: true,
      width: 'w-44',
      cell: (user) => (
        <div className="min-w-0">
          <Badge variant="secondary" size="sm">
            {ROLE_LABELS[user.role]}
          </Badge>
          <p className="mt-0.5 truncate text-2xs text-muted-foreground">
            {ROLE_PERMISSIONS[user.role].length} permissions
          </p>
        </div>
      ),
    },
    {
      id: 'mfaEnabled',
      header: 'MFA',
      width: 'w-24',
      cell: (user) =>
        user.mfaEnabled ? (
          <span className="inline-flex items-center gap-1 text-2xs font-medium text-healthy">
            <ShieldCheck className="size-3.5" aria-hidden="true" />
            On
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-2xs font-medium text-warning">
            <ShieldOff className="size-3.5" aria-hidden="true" />
            Off
          </span>
        ),
    },
    {
      id: 'lastLoginAt',
      header: 'Last Login',
      sortable: true,
      width: 'w-32',
      cell: (user) => (
        <span className="text-xs text-muted-foreground">
          {user.lastLoginAt ? formatRelative(user.lastLoginAt) : 'Never'}
        </span>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      sortable: true,
      width: 'w-28',
      cell: (user) => <StatusBadge kind="user" value={user.status} />,
    },
    {
      id: 'actions',
      header: 'Actions',
      width: 'w-20',
      hideOnMobile: true,
      cell: (user) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              size="xs"
              variant="ghost"
              disabled={user.id === currentUser?.id}
              onClick={(event) => event.stopPropagation()}
            >
              Manage
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuLabel>Change role</DropdownMenuLabel>
            {USER_ROLES.map((role) => (
              <DropdownMenuItem
                key={role}
                disabled={role === user.role}
                onSelect={() => setRoleChange({ user, role })}
              >
                {ROLE_LABELS[role]}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            {user.status === 'suspended' ? (
              <DropdownMenuItem onSelect={() => setStatusChange({ user, suspend: false })}>
                Reinstate account
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem destructive onSelect={() => setStatusChange({ user, suspend: true })}>
                Suspend account
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Users"
        subtitle="Accounts, roles and access. Role changes take effect on the user's next request and are recorded in the audit trail."
        actions={
          <>
            <ExportMenu
              rows={(data?.items ?? []) as unknown as Record<string, unknown>[]}
              fileName="ess-users"
              columns={[
                { key: 'name', header: 'Name' },
                { key: 'email', header: 'Email' },
                { key: 'employeeId', header: 'Employee ID' },
                { key: 'role', header: 'Role' },
                { key: 'department', header: 'Department' },
                { key: 'status', header: 'Status' },
                { key: 'mfaEnabled', header: 'MFA Enabled' },
                { key: 'lastLoginAt', header: 'Last Login' },
              ]}
            />
            <Button size="sm" onClick={() => setInviteOpen(true)}>
              <UserPlus aria-hidden="true" />
              Invite user
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard label="Total accounts" value={mockUsers.length} icon={UsersIcon} />
        <MetricCard label="Active" value={active} intent="healthy" context="Signed in within the retention window" />
        <MetricCard
          label="Pending invitations"
          value={pending}
          intent={pending > 0 ? 'warning' : 'neutral'}
          context="Awaiting first sign-in"
        />
        <MetricCard
          label="Without MFA"
          value={withoutMfa}
          intent={withoutMfa > 0 ? 'critical' : 'healthy'}
          context="Active accounts missing a second factor"
          help="Platform policy requires MFA for every role with write access."
        />
      </div>

      <FilterBar
        search={table.search}
        onSearchChange={table.setSearch}
        searchPlaceholder="Search name, email, department or employee ID…"
        filters={filters}
        values={table.filters}
        onFilterChange={table.setFilter}
        onClear={table.clearFilters}
      />

      <DataTable
        columns={columns}
        rows={data?.items}
        rowKey={(user) => user.id}
        isLoading={isLoading}
        isFetching={isFetching}
        error={error}
        onRetry={() => void refetch()}
        pagination={data?.pagination}
        onPageChange={table.setPage}
        onPageSizeChange={table.setPageSize}
        sort={table.sort}
        onSortChange={table.toggleSort}
        caption="Platform accounts with their role, MFA state and last sign-in."
        emptyTitle="No users match these filters"
        emptyAction={{ label: 'Clear filters', onClick: table.clearFilters }}
      />

      {/* Role reference */}
      <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
        {USER_ROLES.map((role) => (
          <div key={role} className="rounded-md border border-border bg-card p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold">{ROLE_LABELS[role]}</p>
              <Badge variant="muted" size="sm">
                {ROLE_PERMISSIONS[role].length} permissions
              </Badge>
            </div>
            <p className="mt-1 text-2xs leading-relaxed text-muted-foreground">{ROLE_DESCRIPTIONS[role]}</p>
          </div>
        ))}
      </div>

      <AuditTrail
        entries={audit.data?.items}
        isLoading={audit.isLoading}
        title="Recent access changes"
        description="Role assignments, invitations and suspensions across all accounts."
      />

      {/* Dialogs */}
      <InviteDialog open={inviteOpen} onOpenChange={setInviteOpen} onInvite={invite.mutateAsync} isPending={invite.isPending} />

      <ConfirmDialog
        open={Boolean(roleChange)}
        onOpenChange={(open) => !open && setRoleChange(null)}
        title="Change this user's role?"
        description={
          roleChange
            ? `${roleChange.user.name} will move from ${ROLE_LABELS[roleChange.user.role]} to ${ROLE_LABELS[roleChange.role]}. ${ROLE_DESCRIPTIONS[roleChange.role]}`
            : ''
        }
        confirmLabel="Change role"
        loading={updateRole.isPending}
        onConfirm={() => {
          if (roleChange) updateRole.mutate({ id: roleChange.user.id, role: roleChange.role });
        }}
      />

      <ConfirmDialog
        open={Boolean(statusChange)}
        onOpenChange={(open) => !open && setStatusChange(null)}
        title={statusChange?.suspend ? 'Suspend this account?' : 'Reinstate this account?'}
        description={
          statusChange
            ? statusChange.suspend
              ? `${statusChange.user.name} will lose access immediately and any active session will be terminated. The account is retained for audit continuity rather than deleted.`
              : `${statusChange.user.name} will regain access with their previous role on their next sign-in.`
            : ''
        }
        confirmLabel={statusChange?.suspend ? 'Suspend' : 'Reinstate'}
        destructive={statusChange?.suspend}
        loading={updateStatus.isPending}
        onConfirm={() => {
          if (statusChange) {
            updateStatus.mutate({
              id: statusChange.user.id,
              status: statusChange.suspend ? 'suspended' : 'active',
            });
          }
        }}
      />
    </div>
  );
}

function InviteDialog({
  open,
  onOpenChange,
  onInvite,
  isPending,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onInvite: (payload: { name: string; email: string; role: UserRole; department: string }) => Promise<User>;
  isPending: boolean;
}) {
  const [name, setName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [role, setRole] = React.useState<UserRole>('qa-engineer');
  const [department, setDepartment] = React.useState('Environmental Test Lab');

  const submit = async () => {
    await onInvite({ name, email, role, department });
    onOpenChange(false);
    setName('');
    setEmail('');
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="default">
        <DialogHeader>
          <DialogTitle>Invite a user</DialogTitle>
          <DialogDescription>
            They receive an email with a single-use link. The account stays inactive until they complete
            enrolment, including multi-factor setup.
          </DialogDescription>
        </DialogHeader>

        <DialogBody className="space-y-4">
          <Field label="Full name" htmlFor="invite-name" required>
            <Input id="invite-name" value={name} onChange={(event) => setName(event.target.value)} />
          </Field>

          <Field label="Work email" htmlFor="invite-email" required>
            <Input
              id="invite-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="name@nexgen-aero.com"
            />
          </Field>

          <Field label="Department" htmlFor="invite-department" required>
            <Input
              id="invite-department"
              value={department}
              onChange={(event) => setDepartment(event.target.value)}
            />
          </Field>

          <div className="space-y-1.5">
            <Label htmlFor="invite-role" required>
              Role
            </Label>
            <Select value={role} onValueChange={(value) => setRole(value as UserRole)}>
              <SelectTrigger id="invite-role">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {USER_ROLES.map((entry) => (
                  <SelectItem key={entry} value={entry}>
                    {ROLE_LABELS[entry]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">{ROLE_DESCRIPTIONS[role]}</p>
          </div>
        </DialogBody>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={submit} loading={isPending} disabled={!name || !email}>
            Send invitation
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
