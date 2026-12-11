import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

/** Serves a photo uploaded through the admin panel. Uploads never change, so cache forever. */
export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  if (!/^[0-9a-f-]{36}$/i.test(params.id)) {
    return new NextResponse('Not found', { status: 404 });
  }

  const file = await prisma.uploadedFile.findUnique({ where: { id: params.id } });
  if (!file) return new NextResponse('Not found', { status: 404 });

  return new NextResponse(new Uint8Array(file.data), {
    headers: {
      'Content-Type': file.mimeType,
      'Content-Length': String(file.data.length),
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
