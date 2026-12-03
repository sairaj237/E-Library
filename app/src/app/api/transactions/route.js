import { NextResponse } from 'next/server';
import prisma from '../../../lib/prisma';
import { requireAuth } from '../../../lib/apiHelpers';

const include = {
  user: { select: { username: true, full_name: true, student_id: true } },
  book: { select: { title: true, author: true, isbn: true } },
  issuedByUser: { select: { username: true } },
  returnedToUser: { select: { username: true } },
};

function flattenTransaction(t) {
  return {
    ...t,
    username: t.user?.username,
    full_name: t.user?.full_name,
    student_id: t.user?.student_id,
    title: t.book?.title,
    author: t.book?.author,
    isbn: t.book?.isbn,
    issued_by_username: t.issuedByUser?.username,
    returned_to_username: t.returnedToUser?.username,
    fine_amount: t.fine_amount ? parseFloat(t.fine_amount) : 0,
    user: undefined,
    book: undefined,
    issuedByUser: undefined,
    returnedToUser: undefined,
  };
}

export async function GET(request) {
  const { session, error } = await requireAuth();
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const status = searchParams.get('status');
  const book_id = searchParams.get('book_id');
  const page = parseInt(searchParams.get('page') || '1');
  const limit = parseInt(searchParams.get('limit') || '10');
  const skip = (page - 1) * limit;

  const where = {};

  // Students only see their own transactions
  if (session.user.role === 'student') {
    where.user_id = parseInt(session.user.id);
  } else {
    const user_id = searchParams.get('user_id');
    if (user_id) where.user_id = parseInt(user_id);
  }

  if (status) where.status = status;
  if (book_id) where.book_id = parseInt(book_id);

  const [transactions, totalTransactions] = await Promise.all([
    prisma.transaction.findMany({
      where,
      include,
      orderBy: { created_at: 'desc' },
      skip,
      take: limit,
    }),
    prisma.transaction.count({ where }),
  ]);

  return NextResponse.json({
    transactions: transactions.map(flattenTransaction),
    pagination: {
      currentPage: page,
      totalPages: Math.ceil(totalTransactions / limit),
      totalTransactions,
      limit,
    },
  });
}
