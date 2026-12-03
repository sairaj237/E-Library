import { NextResponse } from 'next/server';
import prisma from '../../../../lib/prisma';
import { requireAuth } from '../../../../lib/apiHelpers';

export async function GET(request, { params }) {
  const { session, error } = await requireAuth();
  if (error) return error;

  const id = parseInt(params.id);

  const transaction = await prisma.transaction.findUnique({
    where: { id },
    include: {
      user: { select: { username: true, full_name: true, student_id: true } },
      book: { select: { title: true, author: true, isbn: true } },
      issuedByUser: { select: { username: true } },
      returnedToUser: { select: { username: true } },
    },
  });

  if (!transaction) {
    return NextResponse.json({ error: 'Transaction not found' }, { status: 404 });
  }

  // Students can only view their own transactions
  if (session.user.role === 'student' && transaction.user_id !== parseInt(session.user.id)) {
    return NextResponse.json({ error: 'Transaction not found' }, { status: 404 });
  }

  return NextResponse.json({
    transaction: {
      ...transaction,
      username: transaction.user?.username,
      full_name: transaction.user?.full_name,
      student_id: transaction.user?.student_id,
      title: transaction.book?.title,
      author: transaction.book?.author,
      isbn: transaction.book?.isbn,
      issued_by_username: transaction.issuedByUser?.username,
      returned_to_username: transaction.returnedToUser?.username,
      fine_amount: transaction.fine_amount ? parseFloat(transaction.fine_amount) : 0,
      user: undefined,
      book: undefined,
      issuedByUser: undefined,
      returnedToUser: undefined,
    },
  });
}
