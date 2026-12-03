import { NextResponse } from 'next/server';
import prisma from '../../../../lib/prisma';
import { requireAuth, requireRole } from '../../../../lib/apiHelpers';

export async function GET() {
  const { session, error } = await requireAuth();
  if (error) return error;

  const roleError = requireRole(session, 'admin', 'librarian');
  if (roleError) return roleError;

  const overdueBooks = await prisma.transaction.findMany({
    where: {
      status: 'issued',
      due_date: { lt: new Date() },
    },
    include: {
      user: { select: { username: true, full_name: true, student_id: true, email: true } },
      book: { select: { title: true, author: true, isbn: true } },
    },
    orderBy: { due_date: 'asc' },
  });

  return NextResponse.json({
    overdueBooks: overdueBooks.map((t) => ({
      ...t,
      username: t.user?.username,
      full_name: t.user?.full_name,
      student_id: t.user?.student_id,
      email: t.user?.email,
      title: t.book?.title,
      author: t.book?.author,
      isbn: t.book?.isbn,
      fine_amount: t.fine_amount ? parseFloat(t.fine_amount) : 0,
      user: undefined,
      book: undefined,
    })),
  });
}
