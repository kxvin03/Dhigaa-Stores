import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { rateLimit } from '@/lib/rateLimit';
import {
  emailText,
  inputErrorResponse,
  numberValue,
  optText,
  phoneText,
  readJsonObject,
  reqText,
} from '@/lib/formInput';

/** Body measurement in inches: optional, 0-100. */
const inches = (value: unknown, label: string) =>
  numberValue(value, label, { min: 0, max: 100, optional: true });

export async function POST(req: NextRequest) {
  // 5 requests per hour per IP is far more than a real customer needs.
  const limited = await rateLimit(req, 'stitching', { limit: 5, windowSec: 3600 });
  if (limited) return limited;

  try {
    const body = await readJsonObject(req);

    const stitchingRequest = await prisma.stitchingRequest.create({
      data: {
        customerName: reqText(body.customerName, 'Customer name', { max: 100 }),
        phone: phoneText(body.phone) as string,
        email: emailText(body.email, 'Email', false) || '',
        garmentType: optText(body.garmentType, 'Garment type', { max: 40 }) || 'BLOUSE',
        neckDesign: optText(body.neckDesign, 'Neck design', { max: 100 }),
        sleeveType: optText(body.sleeveType, 'Sleeve type', { max: 100 }),
        bust: inches(body.bust, 'Bust'),
        waist: inches(body.waist, 'Waist'),
        blouseLength: inches(body.blouseLength, 'Blouse length'),
        shoulder: inches(body.shoulder, 'Shoulder'),
        frontNeck: inches(body.frontNeck, 'Front neck'),
        backNeck: inches(body.backNeck, 'Back neck'),
        sleeveLength: inches(body.sleeveLength, 'Sleeve length'),
        notes: optText(body.notes, 'Notes', { max: 1000 }),
        status: 'PENDING',
        priceEstimate: 999.0,
      },
    });

    return NextResponse.json({
      success: true,
      requestId: stitchingRequest.id,
      message: 'Measurements recorded! Our master tailor will review and confirm.',
    });
  } catch (error) {
    return inputErrorResponse(error, 'save your measurements');
  }
}

