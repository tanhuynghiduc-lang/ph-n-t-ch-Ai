'use client';

import React, { useState } from 'react';
import { Lock, LogIn, Swords, UserPlus } from 'lucide-react';
import type { PublicUser } from '@/types/auth';

interface AuthScreenProps {
  onAuthenticated: (user: PublicUser) => void;
  notice?: string;
}

export function AuthScreen({ onAuthenticated, notice }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const endpoint =
        mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload =
        mode === 'login'
          ? { username, password }
          : { username, fullName, email, password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Xác thực thất bại.');
      }

      onAuthenticated(data.user as PublicUser);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Có lỗi xảy ra.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-red-950/25 via-arena-bg to-arena-bg px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-arena-border bg-arena-surface/95 p-6 shadow-2xl">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-red-600 to-amber-500 text-white shadow-lg shadow-red-600/25">
            <Swords className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold text-white">
            Võ Thuật AI Analytics
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Đăng nhập để phân tích video võ thuật với Gemini 3.5 Flash
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="mb-5 grid grid-cols-2 gap-1.5 rounded-xl border border-arena-border bg-arena-bg p-1">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
              mode === 'login'
                ? 'bg-arena-crimson text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <LogIn className="h-3.5 w-3.5" />
            Đăng nhập
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
              mode === 'register'
                ? 'bg-arena-crimson text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <UserPlus className="h-3.5 w-3.5" />
            Đăng ký User
          </button>
        </div>

        {notice && !error && (
          <div className="mb-4 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-200">
            {notice}
          </div>
        )}

        {error && (
          <div className="mb-4 rounded-xl border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Tên đăng nhập
            </label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Ví dụ: admin hoặc hlv_minh"
              className="w-full rounded-xl border border-arena-border bg-arena-card px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-arena-crimson focus:outline-none"
            />
          </div>

          {mode === 'register' && (
            <>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Họ và tên
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nguyễn Văn A"
                  className="w-full rounded-xl border border-arena-border bg-arena-card px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-arena-crimson focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Email (tùy chọn)
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="email@example.com"
                  className="w-full rounded-xl border border-arena-border bg-arena-card px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-arena-crimson focus:outline-none"
                />
              </div>
            </>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Mật khẩu
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••"
              className="w-full rounded-xl border border-arena-border bg-arena-card px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-arena-crimson focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-600 to-orange-500 py-2.5 text-sm font-semibold text-white shadow-lg shadow-red-600/20 transition hover:from-red-500 hover:to-orange-400 disabled:opacity-50"
          >
            <Lock className="h-4 w-4" />
            {isLoading
              ? 'Đang xử lý...'
              : mode === 'login'
                ? 'Đăng nhập'
                : 'Tạo tài khoản'}
          </button>
        </form>

        <div className="mt-5 rounded-xl border border-arena-border/80 bg-arena-bg/70 p-3 text-[11px] text-slate-400">
          <p className="font-medium text-slate-300">Tài khoản Admin mặc định:</p>
          <p className="mt-0.5">
            Tên đăng nhập: <code className="text-amber-300">admin</code> • Mật
            khẩu: <code className="text-amber-300">admin123</code> (nên đổi sau
            khi đăng nhập trong mục Quản lý User).
          </p>
        </div>
      </div>
    </div>
  );
}
