import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    status: 'OK',
    message: 'Library Management System API is running',
    timestamp: new Date().toISOString(),
  });
}
