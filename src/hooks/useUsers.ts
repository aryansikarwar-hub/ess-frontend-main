import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { QueryParams } from '@/types/common';
import type { UserRole, UserStatus } from '@/types/user';
import { userService } from '@/services/userService';
import { toast } from '@/stores/notificationStore';
import { queryKeys } from './queryKeys';

export function useUsers(params?: QueryParams) {
  return useQuery({
    queryKey: queryKeys.users(params),
    queryFn: () => userService.getUsers(params),
    placeholderData: (previous) => previous,
  });
}

export function useAssignees() {
  return useQuery({
    queryKey: queryKeys.assignees,
    queryFn: () => userService.getAssignees(),
    staleTime: 10 * 60_000,
  });
}

export function useUpdateUserRole() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, role }: { id: string; role: UserRole }) => userService.updateRole(id, role),
    onSuccess: (user) => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success('Role updated', `${user.name} is now a ${user.role.replace('-', ' ')}.`);
    },
    onError: () => toast.error('Role not updated'),
  });
}

export function useUpdateUserStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: UserStatus }) => userService.updateStatus(id, status),
    onSuccess: (user) => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success('Account updated', `${user.name} is now ${user.status}.`);
    },
    onError: () => toast.error('Account not updated'),
  });
}

export function useInviteUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: { name: string; email: string; role: UserRole; department: string }) =>
      userService.invite(payload),
    onSuccess: (user) => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success('Invitation sent', `${user.email} has been invited.`);
    },
    onError: () => toast.error('Invitation not sent'),
  });
}
