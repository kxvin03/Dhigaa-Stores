import React from 'react';
import Image from 'next/image';
import { hero, ticker } from '@/data/home';
import PillButton from './primitives/PillButton';
import Marquee from './primitives/Marquee';

/** 1 · Immersive image-led hero with gold ticker band. */
export default function HeroShowroom() {
  return (
    <section aria-labelledby="hero-title" className="relative isolate overflow-hidden bg-[#1B1512]">
      <div className="relative min-h-[640px] h-[100svh] max-h-[1000px]">
        <Image
          src={hero.image}
          alt={hero.imageAlt}
          fill
          priority
          sizes="100vw"
          className="object-cover object-[70%_30%] md:object-center"
        />
        {/* contrast scrims: left-to-right + bottom */}
        <div
          aria-hidden
          className="absolute inset-0 bg-gradient-to-r from-[#140E0B]/85 via-[#140E0B]/45 to-transparent"
        />
        <div
          aria-hidden
          className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-[#140E0B]/90 via-[#140E0B]/40 to-transparent"
        />

        <div className="section-shell relative z-10 flex h-full flex-col justify-end pb-28 md:pb-32">
          <p className="mb-5 inline-flex max-w-full w-fit items-center gap-2 rounded-full border border-white/25 bg-black/30 px-3 py-2 text-[9px] font-semibold uppercase tracking-[0.14em] text-cream backdrop-blur-md sm:px-4 sm:text-[11px] sm:tracking-[0.2em]">
            <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-[#E6C687]" />
            {hero.eyebrow}
          </p>
          <h1
            id="hero-title"
            className="max-w-4xl font-serif text-[clamp(2.2rem,11vw,5.9rem)] leading-[1] tracking-[-0.025em] font-bold text-white [text-shadow:0_2px_30px_rgba(0,0,0,0.35)]"
          >
            {hero.headlineLead}{' '}
            <span className="italic font-semibold text-[#E6C687]">{hero.headlineAccent}</span>
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-cream/90 md:text-lg">
            {hero.body}
          </p>
          <div className="mt-8 flex flex-col items-stretch gap-3 min-[480px]:flex-row min-[480px]:flex-wrap min-[480px]:items-center md:gap-4">
            <PillButton href={hero.primaryCta.href} variant="dark">
              {hero.primaryCta.label}
            </PillButton>
            <PillButton href={hero.secondaryCta.href} variant="light">
              {hero.secondaryCta.label}
            </PillButton>
          </div>
        </div>

        {/* gold ticker — decorative; every destination is reachable via the header & CTAs */}
        <div
          aria-hidden
          className="absolute inset-x-0 bottom-0 z-10 border-t border-[#E6C687]/30 bg-espresso/95 py-3 backdrop-blur"
        >
          <Marquee duration={70}>
            {ticker.map((t) => (
              <span key={t.title} className="flex items-center whitespace-nowrap px-4 text-sm md:text-base">
                <span className="mr-3 font-semibold uppercase tracking-[0.18em] text-[#E6C687]">
                  {t.title}
                </span>
                <span className="text-cream/85">{t.text}</span>
                <span className="ml-8 text-secondary">◆</span>
              </span>
            ))}
          </Marquee>
        </div>
      </div>
    </section>
  );
}
