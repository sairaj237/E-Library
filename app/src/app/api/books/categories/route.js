import { NextResponse } from 'next/server';
import prisma from '../../../../lib/prisma';
import { requireAuth } from '../../../../lib/apiHelpers';

export async function GET() {
  const { error } = await requireAuth();
  if (error) return error;

  const rows = await prisma.book.findMany({
    where: { category: { not: null } },
    select: { category: true },
    distinct: ['category'],
    orderBy: { category: 'asc' },
  });

  const categories = rows.map((r) => r.category).filter(Boolean);
  return NextResponse.json({ categories });
}
