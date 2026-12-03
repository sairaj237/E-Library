import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import prisma from '../../../lib/prisma';
import { requireAuth, requireRole } from '../../../lib/apiHelpers';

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

export async function GET() {
  const { session, error } = await requireAuth();
  if (error) return error;

  const roleError = requireRole(session, 'admin');
  if (roleError) return roleError;

  const users = await prisma.user.findMany({
    select: safeUserFields,
    orderBy: { created_at: 'desc' },
  });

  return NextResponse.json(users);
}

export async function POST(request) {
  const { session, error } = await requireAuth();
  if (error) return error;

  const roleError = requireRole(session, 'admin');
  if (roleError) return roleError;

  const body = await request.json();
  const { username, email, password, role, full_name, student_id } = body;

  if (!username || !email || !password || !role || !full_name) {
    return NextResponse.json({ error: 'All required fields must be provided' }, { status: 400 });
  }

  if (!['admin', 'librarian', 'student'].includes(role)) {
    return NextResponse.json({ error: 'Invalid role' }, { status: 400 });
  }

  const password_hash = await bcrypt.hash(password, 10);

  try {
    const user = await prisma.user.create({
      data: {
        username,
        email,
        password_hash,
        role,
        full_name,
        student_id: student_id || null,
      },
      select: safeUserFields,
    });
    return NextResponse.json({ message: 'User registered successfully', user }, { status: 201 });
  } catch (err) {
    if (err.code === 'P2002') {
      return NextResponse.json({ error: 'Username or email already exists' }, { status: 400 });
    }
    console.error('Create user error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
