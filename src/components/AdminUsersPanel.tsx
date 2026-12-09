'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  KeyRound,
  Lock,
  Plus,
  Search,
  Shield,
  ShieldCheck,
  Trash2,
  Unlock,
  UserCheck,
  Users,
} from 'lucide-react';
import type { PublicUser, UserRole } from '@/types/auth';

interface AdminUsersPanelProps {
  currentUser: PublicUser;
}

export function AdminUsersPanel({ currentUser }: AdminUsersPanelProps) {
  const [users, setUsers] = useState<PublicUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');

  // Create user modal/form state
  const [showCreate, setShowCreate] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [newFullName, setNewFullName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('user');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Password reset state
  const [resetTarget, setResetTarget] = useState<PublicUser | null>(null);
  const [resetPassword, setResetPassword] = useState('');

  const fetchUsers = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/users');
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Không thể tải danh sách người dùng.');
      }
      setUsers(data.users as PublicUser[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi tải danh sách.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const stats = useMemo(() => {
    const total = users.length;
    const active = users.filter((u) => u.status === 'active').length;
    const locked = users.filter((u) => u.status === 'locked').length;
    const admins = users.filter((u) => u.role === 'admin').length;
    const totalAnalyses = users.reduce(
      (sum, u) => sum + (u.analysisCount || 0),
      0,
    );
    return { total, active, locked, admins, totalAnalyses };
  }, [users]);

  const filtered = useMemo(() => {
    return users.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hit =
          u.username.toLowerCase().includes(q) ||
          u.fullName.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [users, roleFilter, search]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setIsSubmitting(true);

    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: newUsername,
          fullName: newFullName,
          email: newEmail,
          password: newPassword,
          role: newRole,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Không thể tạo user.');
      }

      setUsers((prev) => [data.user as PublicUser, ...prev]);
      setNewUsername('');
      setNewFullName('');
      setNewEmail('');
      setNewPassword('');
      setNewRole('user');
      setShowCreate(false);
      setSuccess(`Đã tạo tài khoản "${data.user.username}" thành công.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi tạo tài khoản.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePatchUser = async (
    target: PublicUser,
    patch: { role?: UserRole; status?: 'active' | 'locked'; password?: string },
    successMsg: string,
  ) => {
    setError('');
    setSuccess('');
    try {
      const res = await fetch(`/api/admin/users/${target.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Cập nhật thất bại.');
      }
      setUsers((prev) =>
        prev.map((u) => (u.id === target.id ? (data.user as PublicUser) : u)),
      );
      setSuccess(successMsg);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi cập nhật.');
    }
  };

  const handleDeleteUser = async (target: PublicUser) => {
    if (
      !window.confirm(
        `Bạn có chắc chắn muốn xóa tài khoản "${target.username}"?`,
      )
    ) {
      return;
    }
    setError('');
    setSuccess('');
    try {
      const res = await fetch(`/api/admin/users/${target.id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Không thể xóa user.');
      }
      setUsers((prev) => prev.filter((u) => u.id !== target.id));
      setSuccess(`Đã xóa tài khoản "${target.username}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi xóa tài khoản.');
    }
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    await handlePatchUser(
      resetTarget,
      { password: resetPassword },
      `Đã đặt lại mật khẩu cho "${resetTarget.username}".`,
    );
    setResetTarget(null);
    setResetPassword('');
  };

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">
              Quản Lý Người Dùng (Admin)
            </h2>
            <p className="text-xs text-slate-400">
              Cấp quyền Admin/User, khóa tài khoản, đặt lại mật khẩu và theo dõi lượt phân tích video
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-red-600 to-orange-500 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-red-600/20 transition hover:from-red-500 hover:to-orange-400"
        >
          <Plus className="h-4 w-4" />
          Thêm User mới
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-arena-border bg-arena-card/80 p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Tổng tài khoản</span>
            <Users className="h-4 w-4 text-cyan-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white">{stats.total}</p>
        </div>

        <div className="rounded-xl border border-arena-border bg-arena-card/80 p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Đang hoạt động</span>
            <UserCheck className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-emerald-400">
            {stats.active}
          </p>
        </div>

        <div className="rounded-xl border border-arena-border bg-arena-card/80 p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Quản trị viên (Admin)</span>
            <Shield className="h-4 w-4 text-amber-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-amber-400">
            {stats.admins}
          </p>
        </div>

        <div className="rounded-xl border border-arena-border bg-arena-card/80 p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Tổng lượt phân tích AI</span>
            <Activity className="h-4 w-4 text-arena-crimson" />
          </div>
          <p className="mt-2 text-2xl font-bold text-rose-400">
            {stats.totalAnalyses}
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs text-red-200">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200">
          {success}
        </div>
      )}

      {/* Create User Form */}
      {showCreate && (
        <form
          onSubmit={handleCreateUser}
          className="rounded-2xl border border-amber-500/30 bg-arena-card/90 p-5"
        >
          <h3 className="mb-4 text-sm font-semibold text-white">
            Tạo Tài Khoản Mới
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs text-slate-300">
                Tên đăng nhập *
              </label>
              <input
                type="text"
                required
                value={newUsername}
                onChange={(e) => setNewUsername(e.target.value)}
                placeholder="vd: hlv_tuan"
                className="w-full rounded-lg border border-arena-border bg-arena-bg px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-slate-300">
                Họ và tên *
              </label>
              <input
                type="text"
                required
                value={newFullName}
                onChange={(e) => setNewFullName(e.target.value)}
                placeholder="Trần Anh Tuấn"
                className="w-full rounded-lg border border-arena-border bg-arena-bg px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-slate-300">Email</label>
              <input
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="tuan@vothuat.vn"
                className="w-full rounded-lg border border-arena-border bg-arena-bg px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-slate-300">
                Mật khẩu (≥ 6 ký tự) *
              </label>
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="••••••"
                className="w-full rounded-lg border border-arena-border bg-arena-bg px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-slate-300">
                Phân quyền (Role)
              </label>
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as UserRole)}
                className="w-full rounded-lg border border-arena-border bg-arena-bg px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
              >
                <option value="user">User (Phân tích video)</option>
                <option value="admin">Admin (Quản trị hệ thống)</option>
              </select>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="rounded-lg border border-arena-border px-3.5 py-2 text-xs text-slate-300 hover:text-white"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-amber-400 disabled:opacity-50"
            >
              {isSubmitting ? 'Đang tạo...' : 'Xác nhận tạo User'}
            </button>
          </div>
        </form>
      )}

      {/* Password Reset Inline Box */}
      {resetTarget && (
        <form
          onSubmit={handleResetPasswordSubmit}
          className="flex flex-wrap items-end gap-3 rounded-xl border border-cyan-500/35 bg-cyan-950/20 p-4"
        >
          <div className="min-w-[220px] flex-1">
            <label className="mb-1 block text-xs font-medium text-cyan-200">
              Đặt mật khẩu mới cho <strong>{resetTarget.username}</strong>
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={resetPassword}
              onChange={(e) => setResetPassword(e.target.value)}
              placeholder="Nhập mật khẩu mới (≥ 6 ký tự)"
              className="w-full rounded-lg border border-arena-border bg-arena-bg px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
          >
            Lưu mật khẩu
          </button>
          <button
            type="button"
            onClick={() => {
              setResetTarget(null);
              setResetPassword('');
            }}
            className="rounded-lg border border-arena-border px-3 py-2 text-xs text-slate-300 hover:text-white"
          >
            Hủy
          </button>
        </form>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-arena-border bg-arena-card/70 p-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo tên đăng nhập, họ tên, email..."
            className="w-full rounded-lg border border-arena-border bg-arena-bg py-2 pl-9 pr-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
          />
        </div>

        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value as 'all' | UserRole)}
          className="rounded-lg border border-arena-border bg-arena-bg px-3 py-2 text-xs text-slate-200 focus:outline-none"
        >
          <option value="all">Tất cả vai trò</option>
          <option value="admin">Admin</option>
          <option value="user">User</option>
        </select>
      </div>

      {/* Users Table */}
      <div className="overflow-x-auto rounded-2xl border border-arena-border bg-arena-surface/90">
        {isLoading ? (
          <div className="p-8 text-center text-sm text-slate-400">
            Đang tải danh sách người dùng...
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400">
            Không có người dùng nào phù hợp.
          </div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="border-b border-arena-border bg-arena-card/70 text-[11px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-3">Tài khoản</th>
                <th className="px-4 py-3">Vai trò</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3">Lượt phân tích</th>
                <th className="px-4 py-3">Đăng nhập gần nhất</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-arena-border/60">
              {filtered.map((u) => {
                const isSelf = u.id === currentUser.id;
                return (
                  <tr key={u.id} className="hover:bg-arena-card/40">
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-white">
                        {u.fullName}{' '}
                        {isSelf && (
                          <span className="ml-1 rounded bg-cyan-500/20 px-1.5 py-0.5 text-[10px] text-cyan-300">
                            Bạn
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        @{u.username}
                        {u.email ? ` • ${u.email}` : ''}
                      </div>
                    </td>

                    <td className="px-4 py-3.5">
                      <select
                        disabled={isSelf}
                        value={u.role}
                        onChange={(e) =>
                          handlePatchUser(
                            u,
                            { role: e.target.value as UserRole },
                            `Đã đổi quyền "${u.username}" thành ${e.target.value.toUpperCase()}.`,
                          )
                        }
                        className={`rounded-lg border px-2 py-1 text-xs font-semibold focus:outline-none disabled:opacity-60 ${
                          u.role === 'admin'
                            ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                            : 'border-slate-600 bg-arena-bg text-slate-200'
                        }`}
                      >
                        <option value="user">User</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>

                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                          u.status === 'active'
                            ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                            : 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                        }`}
                      >
                        {u.status === 'active' ? 'Hoạt động' : 'Đã khóa'}
                      </span>
                    </td>

                    <td className="px-4 py-3.5 font-mono text-slate-200">
                      {u.analysisCount}
                    </td>

                    <td className="px-4 py-3.5 text-slate-400">
                      {u.lastLoginAt
                        ? new Date(u.lastLoginAt).toLocaleString('vi-VN')
                        : 'Chưa đăng nhập'}
                    </td>

                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setResetTarget(u);
                            setResetPassword('');
                          }}
                          title="Đặt lại mật khẩu"
                          className="rounded-lg border border-arena-border bg-arena-card p-1.5 text-slate-300 transition hover:border-cyan-500 hover:text-cyan-300"
                        >
                          <KeyRound className="h-3.5 w-3.5" />
                        </button>

                        {!isSelf && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                handlePatchUser(
                                  u,
                                  {
                                    status:
                                      u.status === 'active'
                                        ? 'locked'
                                        : 'active',
                                  },
                                  u.status === 'active'
                                    ? `Đã khóa tài khoản "${u.username}".`
                                    : `Đã mở khóa tài khoản "${u.username}".`,
                                )
                              }
                              title={
                                u.status === 'active'
                                  ? 'Khóa tài khoản'
                                  : 'Mở khóa tài khoản'
                              }
                              className={`rounded-lg border p-1.5 transition ${
                                u.status === 'active'
                                  ? 'border-arena-border bg-arena-card text-amber-300 hover:border-amber-500'
                                  : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                              }`}
                            >
                              {u.status === 'active' ? (
                                <Lock className="h-3.5 w-3.5" />
                              ) : (
                                <Unlock className="h-3.5 w-3.5" />
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDeleteUser(u)}
                              title="Xóa tài khoản"
                              className="rounded-lg border border-arena-border bg-arena-card p-1.5 text-rose-400 transition hover:border-rose-500 hover:bg-rose-500/15"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
