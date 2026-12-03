import { NextResponse } from 'next/server';
import prisma from '../../../../lib/prisma';
import { requireAuth, requireRole } from '../../../../lib/apiHelpers';

export async function POST(request) {
  const { session, error } = await requireAuth();
  if (error) return error;

  const roleError = requireRole(session, 'admin', 'librarian');
  if (roleError) return roleError;

  const body = await request.json();
  const { transaction_id, fine_amount = 0 } = body;

  if (!transaction_id) {
    return NextResponse.json({ error: 'Transaction ID is required' }, { status: 400 });
  }

  const existing = await prisma.transaction.findFirst({
    where: { id: parseInt(transaction_id), status: 'issued' },
  });
  if (!existing) {
    return NextResponse.json({ error: 'Active transaction not found' }, { status: 404 });
  }

  try {
    const [transaction] = await prisma.$transaction([
      prisma.transaction.update({
        where: { id: parseInt(transaction_id) },
        data: {
          return_date: new Date(),
          status: 'returned',
          fine_amount: parseFloat(fine_amount) || 0,
          returned_to: parseInt(session.user.id),
        },
        include: {
          user: { select: { username: true, full_name: true } },
          book: { select: { title: true, author: true, isbn: true } },
        },
      }),
      prisma.book.update({
        where: { id: existing.book_id },
        data: { available_copies: { increment: 1 } },
      }),
    ]);

    return NextResponse.json({
      message: 'Book returned successfully',
      transaction: {
        ...transaction,
        username: transaction.user?.username,
        full_name: transaction.user?.full_name,
        title: transaction.book?.title,
        author: transaction.book?.author,
        isbn: transaction.book?.isbn,
        fine_amount: parseFloat(fine_amount) || 0,
      },
    });
  } catch (err) {
    console.error('Return book error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
