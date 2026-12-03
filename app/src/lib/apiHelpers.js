import { getServerSession } from 'next-auth';
import { authOptions } from './auth';
import { NextResponse } from 'next/server';

export async function getSession() {
  return await getServerSession(authOptions);
}

export async function requireAuth() {
  const session = await getSession();
  if (!session) {
    return {
      error: NextResponse.json({ error: 'Authentication required' }, { status: 401 }),
      session: null,
    };
  }
  return { session, error: null };
}

export function requireRole(session, ...roles) {
  const allowed = roles.flat();
  if (!allowed.includes(session.user.role)) {
    return NextResponse.json(
      { error: `Access denied. Required role: ${allowed.join(' or ')}` },
      { status: 403 }
    );
  }
  return null;
}
