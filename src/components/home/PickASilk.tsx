'use client';
import Image from 'next/image';
import { useState } from 'react';
import { CatalogProduct } from '@/lib/catalog';
import { CatalogStatus } from '@/hooks/useCatalog';
import ArcStage, { CarouselControls } from './primitives/ArcStage';
import { AddButton, WishlistButton } from './primitives/ProductActions';
import { useProductOverlay } from './ProductOverlayContext';
import { formatINR } from '@/lib/currency';

export default function PickASilk({ products, status }: { products: CatalogProduct[]; status: CatalogStatus }) {
  const pieces = products.filter((p) => p.category.slug.includes('saree')).slice(0, 8);
  const [index, setIndex] = useState(0); const overlay = useProductOverlay();
  return <section id="silks" className="overflow-x-clip bg-[#241A15] py-[var(--section-y)] text-white"><div className="section-shell">
    <p className="text-eyebrow uppercase text-gold">A sweep of colour</p><h2 className="mt-4 font-serif text-h2">Pick a silk.</h2>
    <p className="mt-4 max-w-lg text-sm text-white/65">Bring a card forward, then open it for available colours and options.</p>
    {status === 'loading' ? <div className="mt-12 h-[560px] animate-pulse rounded-3xl bg-white/5" /> : pieces.length ? <>
      <ArcStage items={pieces} index={index} onIndexChange={setIndex} getKey={(p) => p.id} label="Silk collection" itemLabel={(p,i)=>`${p.name}, ${i+1} of ${pieces.length}`} stepPx={()=>260} window={3} mobileWindow={1} loop className="mt-10 h-[520px] md:h-[590px]" itemClassName="w-[250px] md:w-[310px]" layout={(d,c)=>({x:d*(c.isMobile?220:280),y:Math.abs(d)*28,rotate:d*4,scale:1-Math.min(Math.abs(d)*.08,.22),opacity:1-Math.min(Math.abs(d)*.14,.5)})} onActivate={(p,i)=>overlay.open(pieces,i)} renderItem={(p,{active})=><article className="relative h-[470px] overflow-hidden rounded-[2rem] border border-white/15 shadow-float md:h-[540px]" style={{background:p.colorHex}}>
        <span className="absolute left-5 top-8 max-w-[85%] break-words font-serif text-5xl leading-none text-white/25">{p.shortName}</span><Image src={p.image} alt={p.name} fill sizes="310px" draggable={false} className="object-cover object-top mix-blend-luminosity opacity-90"/><div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/10"/><div className="absolute inset-x-5 bottom-5"><p className="pr-16 text-lg font-semibold">{p.name}</p><p className="mt-1 text-sm text-white/75">{formatINR(p.price)}</p></div><WishlistButton product={p} tabIndex={active?0:-1} className="absolute right-4 top-4"/><AddButton product={p} list={pieces} tabIndex={active?0:-1} className="absolute bottom-4 right-4"/>
      </article>} />
      <CarouselControls index={index} count={pieces.length} label={pieces[index]?.name} onPrev={()=>setIndex((index-1+pieces.length)%pieces.length)} onNext={()=>setIndex((index+1)%pieces.length)} dark className="mx-auto max-w-xl" />
    </> : <p className="mt-12 text-white/60">The silk collection is being prepared.</p>}
  </div></section>;
}
