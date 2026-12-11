import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { rateLimit } from '@/lib/rateLimit';
import { isErodePincode } from '@/lib/utils';
import {
  InputError,
  addDays,
  dateText,
  emailText,
  inputErrorResponse,
  oneOf,
  optText,
  phoneText,
  readJsonObject,
  reqText,
  todayInIndia,
} from '@/lib/formInput';

const PUBLIC_BOOKING_TYPES = ['BRIDAL_CONSULTATION', 'ERODE_HOME_TRIAL', 'VIDEO_SHOPPING'] as const;

const TYPE_LABEL: Record<(typeof PUBLIC_BOOKING_TYPES)[number], string> = {
  BRIDAL_CONSULTATION: 'Bridal consultation',
  ERODE_HOME_TRIAL: 'Home trial',
  VIDEO_SHOPPING: 'Video shopping call',
};

/**
 * Public: saves a bridal consultation, Erode home trial or live video shopping
 * request as a Booking row (status CONFIRMED) for the admin bookings page.
 *
 * Body: { type, name, phone, email?, date (YYYY-MM-DD), timeSlot?, notes?,
 *         weddingDate? (bridal), address + pincode (home trial), interest? (video) }
 */
export async function POST(req: NextRequest) {
  // Stops booking spam: 5 requests per hour per IP.
  const limited = await rateLimit(req, 'bookings', { limit: 5, windowSec: 3600, message: 'Too many booking requests. Please try again later or call us.' });
  if (limited) return limited;

  try {
    const body = await readJsonObject(req);
    const type = oneOf(body.type, 'Booking type', PUBLIC_BOOKING_TYPES);
    const today = todayInIndia();

    const name = reqText(body.name, 'Name', { max: 100 });
    const phone = phoneText(body.phone)!;
    const email = emailText(body.email, 'Email', false) ?? '';
    const date = dateText(body.date, 'Preferred date', { notBefore: today, notAfter: addDays(today, 365) })!;

    const noteParts: string[] = [];
    let timeSlot: string;
    let address: string | null = null;

    if (type === 'ERODE_HOME_TRIAL') {
      const street = reqText(body.address, 'Residence address', { min: 5, max: 300 });
      const pincode = reqText(body.pincode, 'PIN code', { max: 6 });
      if (!/^\d{6}$/.test(pincode)) throw new InputError('PIN code must be 6 digits');
      if (!isErodePincode(pincode)) {
        throw new InputError('Home trials are only available in Erode district (PIN codes 638001–638115)');
      }
      address = `${street}, Erode ${pincode}`;
      timeSlot = optText(body.timeSlot, 'Time slot', { max: 60 }) ?? 'To be confirmed on WhatsApp';
    } else {
      timeSlot = reqText(body.timeSlot, 'Time slot', { max: 60 });
    }

    if (type === 'BRIDAL_CONSULTATION') {
      const weddingDate = dateText(body.weddingDate, 'Wedding date', {
        required: false,
        notBefore: today,
        notAfter: addDays(today, 3 * 365),
      });
      if (weddingDate) noteParts.push(`Wedding / muhurtham date: ${weddingDate}`);
    }

    if (type === 'VIDEO_SHOPPING') {
      const interest = optText(body.interest, 'Collection', { max: 100 });
      if (interest) noteParts.push(`Collection to feature: ${interest}`);
    }

    const notes = optText(body.notes, 'Notes', { max: 1000 });
    if (notes) noteParts.push(notes);

    const booking = await prisma.booking.create({
      data: {
        type,
        name,
        phone,
        email,
        date,
        timeSlot,
        address,
        notes: noteParts.length ? noteParts.join('\n') : null,
        status: 'CONFIRMED',
      },
      select: { id: true, type: true, date: true, timeSlot: true },
    });

    return NextResponse.json({
      success: true,
      booking,
      message: `${TYPE_LABEL[type]} request received. Our team will confirm on WhatsApp.`,
    });
  } catch (error) {
    return inputErrorResponse(error, 'save your booking');
  }
}
