import { NextResponse } from 'next/server';
import prisma from '../../../../lib/prisma';
import { requireAuth, requireRole } from '../../../../lib/apiHelpers';

export async function GET(request, { params }) {
  const { error } = await requireAuth();
  if (error) return error;

  const id = parseInt(params.id);
  const book = await prisma.book.findUnique({ where: { id } });

  if (!book) return NextResponse.json({ error: 'Book not found' }, { status: 404 });
  return NextResponse.json({ book });
}

export async function PUT(request, { params }) {
  const { session, error } = await requireAuth();
  if (error) return error;

  const roleError = requireRole(session, 'admin', 'librarian');
  if (roleError) return roleError;

  const id = parseInt(params.id);
  const body = await request.json();
  const { isbn, title, author, publisher, publication_year, category, total_copies, description } = body;

  if (!title || !author) {
    return NextResponse.json({ error: 'Title and author are required' }, { status: 400 });
  }

  const current = await prisma.book.findUnique({ where: { id } });
  if (!current) return NextResponse.json({ error: 'Book not found' }, { status: 404 });

  const newTotal = total_copies ? parseInt(total_copies) : current.total_copies;
  const issuedCopies = current.total_copies - current.available_copies;
  const newAvailable = Math.max(0, newTotal - issuedCopies);

  try {
    const book = await prisma.book.update({
      where: { id },
      data: {
        isbn: isbn ?? current.isbn,
        title,
        author,
        publisher: publisher ?? current.publisher,
        publication_year: publication_year ? parseInt(publication_year) : current.publication_year,
        category: category ?? current.category,
        total_copies: newTotal,
        available_copies: newAvailable,
        description: description ?? current.description,
      },
    });
    return NextResponse.json({ message: 'Book updated successfully', book });
  } catch (err) {
    if (err.code === 'P2002') {
      return NextResponse.json({ error: 'ISBN already exists' }, { status: 400 });
    }
    console.error('Update book error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  const { session, error } = await requireAuth();
  if (error) return error;

  const roleError = requireRole(session, 'admin');
  if (roleError) return roleError;

  const id = parseInt(params.id);

  const activeCount = await prisma.transaction.count({
    where: { book_id: id, status: 'issued' },
  });

  if (activeCount > 0) {
    return NextResponse.json({ error: 'Cannot delete book with active transactions' }, { status: 400 });
  }

  try {
    const book = await prisma.book.delete({ where: { id } });
    return NextResponse.json({ message: 'Book deleted successfully', book });
  } catch (err) {
    if (err.code === 'P2025') {
      return NextResponse.json({ error: 'Book not found' }, { status: 404 });
    }
    console.error('Delete book error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
