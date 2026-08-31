import type { ISODateString } from './common';
import type { User } from './user';

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  /** Absolute expiry of the access token — drives the silent-refresh timer. */
  expiresAt: ISODateString;
  tokenType: 'Bearer';
}

export interface AuthSession {
  user: User;
  tokens: AuthTokens;
  /** Set by the backend when the org enforces a re-auth interval. */
  mustChangePassword?: boolean;
}

export interface LoginCredentials {
  email: string;
  password: string;
  rememberMe: boolean;
}

export interface SignupPayload {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  department: string;
  /** Requested role — provisioned only after an administrator approves. */
  requestedRole: string;
  acceptedTerms: boolean;
}

export interface ForgotPasswordPayload {
  email: string;
}

export type AuthStatus = 'idle' | 'authenticating' | 'authenticated' | 'unauthenticated';
