'use client';
import { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { CatalogProduct, RAIL_CATEGORY_ORDER } from '@/lib/catalog';
import { CatalogStatus } from '@/hooks/useCatalog';
import { GarmentOnHanger } from './Hanger';
import { useProductOverlay } from './ProductOverlayContext';
import { formatINR } from '@/lib/currency';

export default function ClothingRail({products,status}:{products:CatalogProduct[];status:CatalogStatus}){
 const categories=useMemo(()=>RAIL_CATEGORY_ORDER.filter(s=>products.some(p=>p.category.slug===s)),[products]); const [filter,setFilter]=useState('all'); const reduced=useReducedMotion(); const overlay=useProductOverlay();
 const all=products.filter(p=>RAIL_CATEGORY_ORDER.includes(p.category.slug)); const shown=(filter==='all'?all:all.filter(p=>p.category.slug===filter)).slice(0,10);
 return <section id="rail" className="bg-surface py-[var(--section-y)] text-ink"><div className="section-shell"><p className="text-eyebrow uppercase text-gold">The collection rail</p><h2 className="mt-4 font-serif text-h2">Every piece, side by side.</h2>
  <div className="mt-8 flex gap-2 overflow-x-auto pb-2 no-scrollbar" role="group" aria-label="Filter clothing rail"><button onClick={()=>setFilter('all')} aria-pressed={filter==='all'} className={`shrink-0 rounded-full border px-4 py-2 text-xs ${filter==='all'?'bg-ink text-surface':'border-ink/15'}`}>All pieces · {all.length}</button>{categories.map(c=><button key={c} onClick={()=>setFilter(c)} aria-pressed={filter===c} className={`shrink-0 rounded-full border px-4 py-2 text-xs ${filter===c?'bg-ink text-surface':'border-ink/15'}`}>{products.find(p=>p.category.slug===c)?.category.name} · {all.filter(p=>p.category.slug===c).length}</button>)}</div>
  {status==='loading'?<div className="mt-12 h-[500px] animate-pulse bg-surface-sunken"/>:<div className="relative mt-12"><div className="chrome-rod absolute inset-x-0 top-5"/><div className="relative flex snap-x gap-5 overflow-x-auto px-5 pb-8 no-scrollbar md:grid md:grid-cols-5 md:overflow-visible"><AnimatePresence mode="popLayout">{shown.map((p,i)=><motion.button layout key={p.id} initial={reduced?{opacity:0}:{opacity:0,y:30}} animate={{opacity:1,y:0}} exit={{opacity:0,y:20}} onClick={(e)=>overlay.open(shown,i,{mode:'rail',returnFocus:e.currentTarget})} className="group w-[220px] shrink-0 snap-center text-left md:w-auto"><GarmentOnHanger product={p} sizes="(max-width:768px) 220px, 18vw"/><span className="mt-3 block truncate text-sm font-medium">{p.name}</span><span className="mt-1 block text-xs text-ink-soft">{formatINR(p.price)}</span></motion.button>)}</AnimatePresence></div></div>}
 </div></section>;
}
