import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    status: 'ok',
    service: 'aralsync-web',
    timestamp: new Date().toISOString(),
  });
}
