export type UserRole = 'admin' | 'user';
export type UserStatus = 'active' | 'locked';

export interface StoredUser {
  id: string;
  username: string;
  fullName: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  passwordHash: string;
  analysisCount: number;
  createdAt: string;
  lastLoginAt: string | null;
}

export type PublicUser = Omit<StoredUser, 'passwordHash'>;
