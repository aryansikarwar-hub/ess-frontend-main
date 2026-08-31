import { get, patch, post } from '@/api/apiClient';
import { endpoints } from '@/api/endpoints';
import { notFound, resolve } from '@/api/mockTransport';
import type { Paginated, QueryParams } from '@/types/common';
import type { User, UserRole, UserStatus } from '@/types/user';
import { mockUsers } from '@/data/mockUsers';
import { queryCollection } from '@/utils/collections';

// Mutations in mock mode write to this in-memory copy so the UI reflects the
// change immediately — exactly as it will once the API is wired up.
let users: User[] = [...mockUsers];

export const userService = {
  async getUsers(params?: QueryParams): Promise<Paginated<User>> {
    return resolve(
      () => queryCollection(users, params, ['name', 'email', 'department', 'employeeId']),
      () => get<Paginated<User>>(endpoints.users.list, { params }),
    );
  },

  async getUserById(id: string): Promise<User> {
    return resolve(
      () => users.find((user) => user.id === id) ?? notFound('User', id),
      () => get<User>(endpoints.users.detail(id)),
    );
  },

  async updateRole(id: string, role: UserRole): Promise<User> {
    return resolve(
      () => {
        users = users.map((user) => (user.id === id ? { ...user, role } : user));
        return users.find((user) => user.id === id) ?? notFound('User', id);
      },
      () => patch<User, { role: UserRole }>(endpoints.users.role(id), { role }),
    );
  },

  async updateStatus(id: string, status: UserStatus): Promise<User> {
    return resolve(
      () => {
        users = users.map((user) => (user.id === id ? { ...user, status } : user));
        return users.find((user) => user.id === id) ?? notFound('User', id);
      },
      () => patch<User, { status: UserStatus }>(endpoints.users.status(id), { status }),
    );
  },

  async invite(payload: { name: string; email: string; role: UserRole; department: string }): Promise<User> {
    return resolve(
      () => {
        const created: User = {
          id: `usr-${crypto.randomUUID().slice(0, 8)}`,
          name: payload.name,
          email: payload.email,
          role: payload.role,
          status: 'invited',
          department: payload.department,
          employeeId: `EMP-${Math.floor(40_000 + Math.random() * 900)}`,
          lastLoginAt: null,
          createdAt: new Date().toISOString(),
          mfaEnabled: false,
        };
        users = [created, ...users];
        return created;
      },
      () => post<User, typeof payload>(endpoints.users.invite, payload),
    );
  },

  /** Everyone eligible to own an alert or an investigation. */
  async getAssignees(): Promise<User[]> {
    return resolve(
      () => users.filter((user) => user.status === 'active' && user.role !== 'viewer'),
      () => get<User[]>(endpoints.users.list, { params: { assignable: true } }),
    );
  },
};
