import { NextResponse } from 'next/server';
import prisma from '../../../lib/prisma';
import { requireAuth, requireRole } from '../../../lib/apiHelpers';

export async function GET(request) {
  const { session, error } = await requireAuth();
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const search = searchParams.get('search') || '';
  const category = searchParams.get('category') || '';
  const page = parseInt(searchParams.get('page') || '1');
  const limit = parseInt(searchParams.get('limit') || '10');
  const skip = (page - 1) * limit;

  const where = {};

  if (search) {
    where.OR = [
      { title: { contains: search, mode: 'insensitive' } },
      { author: { contains: search, mode: 'insensitive' } },
      { isbn: { contains: search, mode: 'insensitive' } },
    ];
  }

  if (category) {
    where.category = { contains: category, mode: 'insensitive' };
  }

  const [books, totalBooks] = await Promise.all([
    prisma.book.findMany({ where, skip, take: limit, orderBy: { title: 'asc' } }),
    prisma.book.count({ where }),
  ]);

  return NextResponse.json({
    books,
    pagination: {
      currentPage: page,
      totalPages: Math.ceil(totalBooks / limit),
      totalBooks,
      limit,
    },
  });
}

export async function POST(request) {
  const { session, error } = await requireAuth();
  if (error) return error;

  const roleError = requireRole(session, 'admin', 'librarian');
  if (roleError) return roleError;

  const body = await request.json();
  const { isbn, title, author, publisher, publication_year, category, total_copies, description } = body;

  if (!title || !author) {
    return NextResponse.json({ error: 'Title and author are required' }, { status: 400 });
  }

  const copies = parseInt(total_copies) || 1;

  try {
    const book = await prisma.book.create({
      data: {
        isbn: isbn || null,
        title,
        author,
        publisher: publisher || null,
        publication_year: publication_year ? parseInt(publication_year) : null,
        category: category || null,
        total_copies: copies,
        available_copies: copies,
        description: description || null,
      },
    });
    return NextResponse.json({ message: 'Book added successfully', book }, { status: 201 });
  } catch (err) {
    if (err.code === 'P2002') {
      return NextResponse.json({ error: 'ISBN already exists' }, { status: 400 });
    }
    console.error('Create book error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
