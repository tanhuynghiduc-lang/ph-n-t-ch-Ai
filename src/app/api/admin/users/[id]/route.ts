import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { AuthHttpError, requireAdminUser } from '@/lib/auth/session';
import { deleteUser, updateUser } from '@/lib/auth/userStore';

export const dynamic = 'force-dynamic';

const UpdateUserSchema = z.object({
  fullName: z.string().min(2).optional(),
  email: z.string().email('Email không hợp lệ.').optional().or(z.literal('')),
  role: z.enum(['admin', 'user']).optional(),
  status: z.enum(['active', 'locked']).optional(),
  password: z
    .string()
    .min(6, 'Mật khẩu mới tối thiểu 6 ký tự.')
    .optional()
    .or(z.literal('')),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> | { id: string } },
) {
  try {
    const admin = await requireAdminUser();
    const resolvedParams = await Promise.resolve(context.params);
    const body = await req.json();
    const parsed = UpdateUserSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Dữ liệu cập nhật không hợp lệ.' },
        { status: 400 },
      );
    }

    const updated = await updateUser(resolvedParams.id, parsed.data, admin.id);
    return NextResponse.json({ user: updated });
  } catch (err) {
    if (err instanceof AuthHttpError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    const message =
      err instanceof Error ? err.message : 'Không thể cập nhật người dùng.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> | { id: string } },
) {
  try {
    const admin = await requireAdminUser();
    const resolvedParams = await Promise.resolve(context.params);
    await deleteUser(resolvedParams.id, admin.id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AuthHttpError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    const message =
      err instanceof Error ? err.message : 'Không thể xóa người dùng.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
