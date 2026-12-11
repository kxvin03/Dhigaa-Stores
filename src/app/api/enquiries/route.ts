import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { rateLimit } from '@/lib/rateLimit';
import {
  emailText,
  inputErrorResponse,
  optText,
  phoneText,
  readJsonObject,
  reqText,
} from '@/lib/formInput';

/** Public: saves a contact-form message as an Enquiry (status NEW) for the admin. */
export async function POST(req: NextRequest) {
  // Stops contact-form spam: 5 enquiries per hour per IP.
  const limited = await rateLimit(req, 'enquiries', { limit: 5, windowSec: 3600, message: 'Too many messages from this network. Please try again later or WhatsApp us.' });
  if (limited) return limited;

  try {
    const body = await readJsonObject(req);

    const enquiry = await prisma.enquiry.create({
      data: {
        name: reqText(body.name, 'Name', { max: 100 }),
        email: emailText(body.email)!,
        phone: phoneText(body.phone, 'Phone number', false),
        subject: optText(body.subject, 'Subject', { max: 150 }),
        message: reqText(body.message, 'Message', { min: 5, max: 2000 }),
        status: 'NEW',
      },
      select: { id: true },
    });

    return NextResponse.json({ success: true, enquiry });
  } catch (error) {
    return inputErrorResponse(error, 'send your message');
  }
}
