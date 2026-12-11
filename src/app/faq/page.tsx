'use client';

import React, { useState } from 'react';
import { HelpCircle, ChevronDown } from 'lucide-react';
import { FAQS } from '@/data/faqs';

export default function FAQPage() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const faqs = FAQS;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-10">
      <div className="text-center max-w-xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary/20 border border-secondary/40 text-xs font-semibold text-secondary">
          <HelpCircle className="w-3.5 h-3.5" />
          <span>Atelier Guidance</span>
        </div>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-espresso dark:text-cream">
          Frequently Asked Questions
        </h1>
        <p className="text-xs md:text-sm text-primary dark:text-blush">
          Everything you need to know about our handloom silks, custom stitching, and boutique services.
        </p>
      </div>

      <div className="space-y-3">
        {faqs.map((f, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div
              key={idx}
              className="p-5 rounded-2xl glass-card border border-secondary/25 cursor-pointer transition-all"
              onClick={() => setOpenIdx(isOpen ? null : idx)}
            >
              <div className="flex items-center justify-between gap-4">
                <h3 className="font-serif text-base font-bold text-espresso dark:text-cream">
                  {f.q}
                </h3>
                <ChevronDown className={`w-4 h-4 text-secondary transition-transform duration-200 shrink-0 ${isOpen ? 'rotate-180' : ''}`} />
              </div>
              {isOpen && (
                <p className="text-xs sm:text-sm text-primary dark:text-blush mt-3 leading-relaxed border-t border-secondary/15 pt-3">
                  {f.a}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

