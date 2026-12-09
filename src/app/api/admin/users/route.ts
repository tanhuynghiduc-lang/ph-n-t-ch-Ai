import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { AuthHttpError, requireAdminUser } from '@/lib/auth/session';
import { createUser, listUsers } from '@/lib/auth/userStore';

export const dynamic = 'force-dynamic';

const CreateUserSchema = z.object({
  username: z.string().min(3, 'Tên đăng nhập tối thiểu 3 ký tự.'),
  fullName: z.string().min(2, 'Họ tên tối thiểu 2 ký tự.'),
  email: z.string().email('Email không hợp lệ.').optional().or(z.literal('')),
  password: z.string().min(6, 'Mật khẩu tối thiểu 6 ký tự.'),
  role: z.enum(['admin', 'user']).default('user'),
});

export async function GET() {
  try {
    await requireAdminUser();
    const users = await listUsers();
    return NextResponse.json({ users });
  } catch (err) {
    if (err instanceof AuthHttpError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: 'Không thể tải danh sách người dùng.' },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireAdminUser();
    const body = await req.json();
    const parsed = CreateUserSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Dữ liệu người dùng không hợp lệ.' },
        { status: 400 },
      );
    }

    const user = await createUser(parsed.data);
    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthHttpError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    const message =
      err instanceof Error ? err.message : 'Không thể tạo người dùng.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
