import crypto from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { PublicUser, StoredUser, UserRole, UserStatus } from '@/types/auth';

const DATA_DIR = path.join(process.cwd(), 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');

let writeQueue: Promise<void> = Promise.resolve();

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPasswordHash(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

export function toPublicUser(user: StoredUser): PublicUser {
  const { passwordHash: _ignored, ...rest } = user;
  return rest;
}

async function ensureStoreInitialized(): Promise<StoredUser[]> {
  await fs.mkdir(DATA_DIR, { recursive: true });

  try {
    const raw = await fs.readFile(USERS_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed as StoredUser[];
    }
  } catch {
    // File does not exist yet — seed default admin
  }

  const defaultAdminUsername = (
    process.env.ADMIN_DEFAULT_USERNAME || 'admin'
  ).trim();
  const defaultAdminPassword =
    process.env.ADMIN_DEFAULT_PASSWORD || 'admin123';

  const seeded: StoredUser[] = [
    {
      id: crypto.randomUUID(),
      username: defaultAdminUsername,
      fullName: 'Quản Trị Viên Hệ Thống',
      email: 'admin@vothuat.ai',
      role: 'admin',
      status: 'active',
      passwordHash: hashPassword(defaultAdminPassword),
      analysisCount: 0,
      createdAt: new Date().toISOString(),
      lastLoginAt: null,
    },
  ];

  await fs.writeFile(USERS_FILE, JSON.stringify(seeded, null, 2), 'utf-8');
  return seeded;
}

async function readUsers(): Promise<StoredUser[]> {
  return ensureStoreInitialized();
}

async function saveUsers(users: StoredUser[]): Promise<void> {
  writeQueue = writeQueue.then(async () => {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(USERS_FILE, JSON.stringify(users, null, 2), 'utf-8');
  });
  return writeQueue;
}

export async function listUsers(): Promise<PublicUser[]> {
  const users = await readUsers();
  return users
    .slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map(toPublicUser);
}

export async function findUserById(id: string): Promise<StoredUser | null> {
  const users = await readUsers();
  return users.find((u) => u.id === id) ?? null;
}

export async function findUserByUsername(
  username: string,
): Promise<StoredUser | null> {
  const users = await readUsers();
  const target = username.trim().toLowerCase();
  return users.find((u) => u.username.toLowerCase() === target) ?? null;
}

export async function verifyCredentials(
  username: string,
  password: string,
): Promise<PublicUser> {
  const users = await readUsers();
  const target = username.trim().toLowerCase();
  const user = users.find((u) => u.username.toLowerCase() === target);

  if (!user || !verifyPasswordHash(password, user.passwordHash)) {
    throw new Error('Tên đăng nhập hoặc mật khẩu không đúng.');
  }

  if (user.status === 'locked') {
    throw new Error('Tài khoản này đã bị quản trị viên khóa.');
  }

  user.lastLoginAt = new Date().toISOString();
  await saveUsers(users);

  return toPublicUser(user);
}

export async function createUser(input: {
  username: string;
  fullName: string;
  email?: string;
  password: string;
  role?: UserRole;
}): Promise<PublicUser> {
  const username = input.username.trim();
  if (!/^[a-zA-Z0-9._-]{3,32}$/.test(username)) {
    throw new Error(
      'Tên đăng nhập từ 3–32 ký tự, chỉ gồm chữ cái, số và dấu . _ -',
    );
  }
  if (input.password.length < 6) {
    throw new Error('Mật khẩu phải có ít nhất 6 ký tự.');
  }

  const users = await readUsers();
  const duplicate = users.some(
    (u) => u.username.toLowerCase() === username.toLowerCase(),
  );
  if (duplicate) {
    throw new Error(`Tên đăng nhập "${username}" đã tồn tại.`);
  }

  const newUser: StoredUser = {
    id: crypto.randomUUID(),
    username,
    fullName: input.fullName.trim() || username,
    email: (input.email || '').trim(),
    role: input.role === 'admin' ? 'admin' : 'user',
    status: 'active',
    passwordHash: hashPassword(input.password),
    analysisCount: 0,
    createdAt: new Date().toISOString(),
    lastLoginAt: null,
  };

  users.push(newUser);
  await saveUsers(users);
  return toPublicUser(newUser);
}

export async function updateUser(
  id: string,
  patch: {
    fullName?: string;
    email?: string;
    role?: UserRole;
    status?: UserStatus;
    password?: string;
  },
  actingAdminId: string,
): Promise<PublicUser> {
  const users = await readUsers();
  const idx = users.findIndex((u) => u.id === id);
  if (idx === -1) {
    throw new Error('Không tìm thấy người dùng.');
  }

  const current = users[idx];

  if (id === actingAdminId) {
    if (patch.role && patch.role !== 'admin') {
      throw new Error('Không thể tự hạ quyền Admin của chính mình.');
    }
    if (patch.status && patch.status === 'locked') {
      throw new Error('Không thể tự khóa tài khoản của chính mình.');
    }
  }

  if (patch.role === 'user' && current.role === 'admin') {
    const remainingAdmins = users.filter(
      (u) => u.id !== id && u.role === 'admin' && u.status === 'active',
    );
    if (remainingAdmins.length === 0) {
      throw new Error('Hệ thống phải có ít nhất 1 tài khoản Admin đang hoạt động.');
    }
  }

  if (patch.password !== undefined && patch.password !== '') {
    if (patch.password.length < 6) {
      throw new Error('Mật khẩu mới phải có ít nhất 6 ký tự.');
    }
    current.passwordHash = hashPassword(patch.password);
  }

  if (patch.fullName !== undefined) {
    current.fullName = patch.fullName.trim() || current.fullName;
  }
  if (patch.email !== undefined) {
    current.email = patch.email.trim();
  }
  if (patch.role !== undefined) {
    current.role = patch.role;
  }
  if (patch.status !== undefined) {
    current.status = patch.status;
  }

  users[idx] = current;
  await saveUsers(users);
  return toPublicUser(current);
}

export async function deleteUser(
  id: string,
  actingAdminId: string,
): Promise<void> {
  if (id === actingAdminId) {
    throw new Error('Không thể tự xóa tài khoản Admin đang đăng nhập.');
  }

  const users = await readUsers();
  const target = users.find((u) => u.id === id);
  if (!target) {
    throw new Error('Không tìm thấy người dùng để xóa.');
  }

  if (target.role === 'admin') {
    const remainingAdmins = users.filter(
      (u) => u.id !== id && u.role === 'admin' && u.status === 'active',
    );
    if (remainingAdmins.length === 0) {
      throw new Error('Không thể xóa Admin cuối cùng của hệ thống.');
    }
  }

  const next = users.filter((u) => u.id !== id);
  await saveUsers(next);
}

export async function incrementUserAnalysisCount(userId: string): Promise<void> {
  const users = await readUsers();
  const idx = users.findIndex((u) => u.id === userId);
  if (idx === -1) return;
  users[idx].analysisCount = (users[idx].analysisCount || 0) + 1;
  await saveUsers(users);
}
