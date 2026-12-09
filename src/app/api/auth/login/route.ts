import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { attachSessionCookie } from '@/lib/auth/session';
import { verifyCredentials } from '@/lib/auth/userStore';

export const dynamic = 'force-dynamic';

const LoginSchema = z.object({
  username: z.string().min(1, 'Vui lòng nhập tên đăng nhập.'),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu.'),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = LoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Thông tin đăng nhập không hợp lệ.' },
        { status: 400 },
      );
    }

    const user = await verifyCredentials(
      parsed.data.username,
      parsed.data.password,
    );

    const res = NextResponse.json({ user });
    attachSessionCookie(res, user, req);
    return res;
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Đăng nhập thất bại.';
    return NextResponse.json({ error: message }, { status: 401 });
  }
}
