'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { MessageCircle } from 'lucide-react';
import { useStoreSettings } from '@/context/StoreConfigContext';
import { whatsappUrl as storeWhatsappUrl } from '@/lib/storeConfigShared';

export default function WhatsAppFloatingButton() {
  const storeSettings = useStoreSettings();
  const pathname = usePathname();

  if (pathname.startsWith('/admin')) {
    return null;
  }

  const whatsappUrl =
    storeWhatsappUrl(storeSettings) + '?text=' +
    encodeURIComponent('Vanakkam Dhigaa Fashions! I would like to enquire about your handloom silk sarees and bespoke collections.');

  return (
    <div className="fixed bottom-6 right-6 z-40 flex flex-col items-end">
      {/* Floating Pill Button */}
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Enquire on WhatsApp"
        className="group relative flex items-center justify-center w-14 h-14 rounded-full bg-[#25D366] text-white shadow-luxury hover:scale-105 active:scale-95 transition-all duration-300 hover:shadow-gold-glow"
      >
        <span className="absolute -inset-1 rounded-full bg-[#25D366]/40 animate-ping pointer-events-none" />
        <MessageCircle className="w-7 h-7 fill-white" />
      </a>
    </div>
  );
}

