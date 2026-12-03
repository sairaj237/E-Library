import { NextResponse } from 'next/server';
import prisma from '../../../../lib/prisma';
import { requireAuth, requireRole } from '../../../../lib/apiHelpers';

export async function POST(request) {
  const { session, error } = await requireAuth();
  if (error) return error;

  const roleError = requireRole(session, 'admin', 'librarian');
  if (roleError) return roleError;

  const body = await request.json();
  const { user_id, book_id, due_date } = body;

  if (!user_id || !book_id || !due_date) {
    return NextResponse.json({ error: 'User ID, Book ID, and due date are required' }, { status: 400 });
  }

  // Check user exists
  const user = await prisma.user.findUnique({ where: { id: parseInt(user_id) } });
  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

  // Check book exists and has available copies
  const book = await prisma.book.findUnique({ where: { id: parseInt(book_id) } });
  if (!book) return NextResponse.json({ error: 'Book not found' }, { status: 404 });
  if (book.available_copies <= 0) {
    return NextResponse.json({ error: 'Book is not available' }, { status: 400 });
  }

  // Check for duplicate active issue
  const existing = await prisma.transaction.findFirst({
    where: { user_id: parseInt(user_id), book_id: parseInt(book_id), status: 'issued' },
  });
  if (existing) {
    return NextResponse.json({ error: 'User already has this book issued' }, { status: 400 });
  }

  try {
    const [transaction] = await prisma.$transaction([
      prisma.transaction.create({
        data: {
          user_id: parseInt(user_id),
          book_id: parseInt(book_id),
          due_date: new Date(due_date),
          issued_by: parseInt(session.user.id),
          status: 'issued',
        },
        include: {
          user: { select: { username: true, full_name: true } },
          book: { select: { title: true, author: true, isbn: true } },
        },
      }),
      prisma.book.update({
        where: { id: parseInt(book_id) },
        data: { available_copies: { decrement: 1 } },
      }),
    ]);

    return NextResponse.json(
      {
        message: 'Book issued successfully',
        transaction: {
          ...transaction,
          username: transaction.user?.username,
          full_name: transaction.user?.full_name,
          title: transaction.book?.title,
          author: transaction.book?.author,
          isbn: transaction.book?.isbn,
          fine_amount: 0,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('Issue book error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
