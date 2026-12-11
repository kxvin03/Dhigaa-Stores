'use client';

import React from 'react';
import { X } from 'lucide-react';
import AssistantAvatar from './AssistantAvatar';

/**
 * Floating "Ask Dhigaa AI" launcher: the avatar inside a rotating zari ring with a
 * soft pulse, a label pill on larger screens, and a once-per-visit greeting bubble.
 * Sits above the WhatsApp button.
 */
export default function AssistantLauncher({
  onOpen,
  greeting,
  showGreeting,
  onDismissGreeting,
  unread,
}: {
  onOpen: (prompt?: string) => void;
  greeting: string;
  showGreeting: boolean;
  onDismissGreeting: () => void;
  unread: boolean;
}) {
  return (
    <div className="fixed z-40 right-[22px] bottom-[5.75rem] flex flex-col items-end">
      {showGreeting && greeting && (
        <div className="dai-pop mb-3 w-[272px] rounded-2xl rounded-br-md bg-white dark:bg-[#281F1A] border border-secondary/40 shadow-[0_16px_40px_-12px_rgba(43,20,24,0.45)] p-3.5">
          <div className="flex items-start gap-2.5">
            <AssistantAvatar size={30} />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-[12px] font-bold text-espresso dark:text-cream">Dhigaa AI</span>
                <span className="px-1 rounded bg-secondary/20 text-[8px] font-extrabold tracking-wider text-[#8A6A2E] dark:text-secondary">AI</span>
              </div>
              <p className="mt-0.5 text-[12px] leading-snug text-primary dark:text-blush">{greeting}</p>
            </div>
            <button
              type="button"
              onClick={onDismissGreeting}
              className="-mt-1 -mr-1 p-1 rounded-full text-rt-muted hover:text-espresso dark:hover:text-cream"
              aria-label="Dismiss greeting"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-1.5 pl-[40px]">
            {['Find a saree', 'Track my order'].map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => onOpen(chip === 'Find a saree' ? 'Help me find a saree' : 'Where is my order?')}
                className="px-2.5 py-1 rounded-full border border-secondary/50 text-[11px] font-semibold text-[#6B4F22] dark:text-secondary hover:bg-secondary hover:text-white transition-colors"
              >
                {chip}
              </button>
            ))}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => onOpen()}
        aria-label="Open Dhigaa AI, your AI shopping assistant"
        className="group flex items-center gap-2.5 rounded-full sm:pl-4 sm:pr-1 sm:py-1 sm:bg-[#2B211C] sm:border sm:border-secondary/50 sm:shadow-[0_12px_30px_-10px_rgba(43,20,24,0.6)] hover:-translate-y-0.5 active:scale-95 transition-all duration-200"
      >
        <span className="hidden sm:flex flex-col items-start leading-tight text-left">
          <span className="text-[13px] font-bold text-cream">Ask Dhigaa AI</span>
          <span className="flex items-center gap-1 text-[10px] text-cream/70">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" /> AI shopping assistant
          </span>
        </span>
        <span className="relative grid place-items-center w-[60px] h-[60px]">
          <span className="dai-halo absolute inset-0 rounded-full bg-[#D4AE62]/50" aria-hidden />
          <span className="dai-ring absolute inset-0 rounded-full shadow-[0_8px_24px_-6px_rgba(107,21,39,0.7)]" aria-hidden />
          <span className="absolute inset-[3px] rounded-full bg-[#2B211C]" aria-hidden />
          <span className="relative transition-transform duration-300 group-hover:scale-105">
            <AssistantAvatar size={52} animated />
          </span>
          {unread && (
            <span className="absolute -top-0.5 -right-0.5 grid place-items-center min-w-[18px] h-[18px] px-1 rounded-full bg-[#D92D20] text-white text-[10px] font-bold border-2 border-white dark:border-[#1B1512]">
              1
            </span>
          )}
        </span>
      </button>
    </div>
  );
}
