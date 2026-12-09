import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { attachSessionCookie } from '@/lib/auth/session';
import { createUser } from '@/lib/auth/userStore';

export const dynamic = 'force-dynamic';

const RegisterSchema = z.object({
  username: z.string().min(3, 'Tên đăng nhập tối thiểu 3 ký tự.'),
  fullName: z.string().min(2, 'Họ tên tối thiểu 2 ký tự.'),
  email: z.string().email('Email không hợp lệ.').optional().or(z.literal('')),
  password: z.string().min(6, 'Mật khẩu tối thiểu 6 ký tự.'),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = RegisterSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Thông tin đăng ký không hợp lệ.' },
        { status: 400 },
      );
    }

    const user = await createUser({
      username: parsed.data.username,
      fullName: parsed.data.fullName,
      email: parsed.data.email || '',
      password: parsed.data.password,
      role: 'user',
    });

    const res = NextResponse.json({ user }, { status: 201 });
    attachSessionCookie(res, user, req);
    return res;
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Đăng ký tài khoản thất bại.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
