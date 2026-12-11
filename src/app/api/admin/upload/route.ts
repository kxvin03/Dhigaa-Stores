import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/adminAuth';

// SVG is intentionally excluded: it can carry scripts.
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']);
const MAX_BYTES = 4 * 1024 * 1024; // stays under Vercel's 4.5 MB request limit

/** Upload product photos (multipart field "files"). Returns a URL for each one. */
export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if ('error' in auth) return auth.error;

  try {
    const form = await req.formData();
    const files = form.getAll('files').filter((f): f is File => typeof f === 'object' && 'arrayBuffer' in f);
    if (files.length === 0) {
      return NextResponse.json({ error: 'No image was attached' }, { status: 400 });
    }

    for (const file of files) {
      if (!ALLOWED_TYPES.has(file.type)) {
        return NextResponse.json(
          { error: `"${file.name}" is not a supported image. Use JPG, PNG, WEBP, GIF or AVIF.` },
          { status: 400 }
        );
      }
      if (file.size > MAX_BYTES) {
        return NextResponse.json({ error: `"${file.name}" is larger than 4 MB.` }, { status: 400 });
      }
    }

    const uploaded = [];
    for (const file of files) {
      const record = await prisma.uploadedFile.create({
        data: {
          filename: file.name.slice(0, 200),
          mimeType: file.type,
          size: file.size,
          data: Buffer.from(await file.arrayBuffer()),
        },
        select: { id: true },
      });
      uploaded.push({ url: `/api/uploads/${record.id}`, name: file.name });
    }

    return NextResponse.json({ files: uploaded });
  } catch (error) {
    console.error('Error uploading image:', error);
    return NextResponse.json({ error: 'Upload failed. Please try again.' }, { status: 500 });
  }
}
