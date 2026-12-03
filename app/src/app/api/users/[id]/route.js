import { NextResponse } from 'next/server';
import prisma from '../../../../lib/prisma';
import { requireAuth, requireRole } from '../../../../lib/apiHelpers';

const safeUserFields = {
  id: true,
  username: true,
  email: true,
  role: true,
  full_name: true,
  student_id: true,
  created_at: true,
  updated_at: true,
};

export async function GET(request, { params }) {
  const { session, error } = await requireAuth();
  if (error) return error;

  const id = parseInt(params.id);

  if (session.user.role !== 'admin' && parseInt(session.user.id) !== id) {
    return NextResponse.json({ error: 'Not authorized' }, { status: 403 });
  }

  const user = await prisma.user.findUnique({ where: { id }, select: safeUserFields });
  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

  return NextResponse.json(user);
}

export async function PUT(request, { params }) {
  const { session, error } = await requireAuth();
  if (error) return error;

  const id = parseInt(params.id);

  if (session.user.role !== 'admin' && parseInt(session.user.id) !== id) {
    return NextResponse.json({ error: 'Not authorized' }, { status: 403 });
  }

  const body = await request.json();
  const { email, full_name, role, student_id } = body;

  if (role && session.user.role !== 'admin') {
    return NextResponse.json({ error: 'Only admin can update roles' }, { status: 403 });
  }

  const current = await prisma.user.findUnique({ where: { id } });
  if (!current) return NextResponse.json({ error: 'User not found' }, { status: 404 });

  try {
    const user = await prisma.user.update({
      where: { id },
      data: {
        email: email ?? current.email,
        full_name: full_name ?? current.full_name,
        role: role ?? current.role,
        student_id: student_id ?? current.student_id,
      },
      select: safeUserFields,
    });
    return NextResponse.json(user);
  } catch (err) {
    if (err.code === 'P2002') {
      return NextResponse.json({ error: 'Email already in use' }, { status: 400 });
    }
    console.error('Update user error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  const { session, error } = await requireAuth();
  if (error) return error;

  const roleError = requireRole(session, 'admin');
  if (roleError) return roleError;

  const id = parseInt(params.id);

  if (parseInt(session.user.id) === id) {
    return NextResponse.json({ error: 'Cannot delete your own account' }, { status: 400 });
  }

  try {
    await prisma.user.delete({ where: { id } });
    return NextResponse.json({ message: 'User deleted successfully' });
  } catch (err) {
    if (err.code === 'P2025') {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }
    console.error('Delete user error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
