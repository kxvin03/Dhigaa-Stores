'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import {
  ShoppingBag,
  Heart,
  Search,
  User as UserIcon,
  Menu,
  X,
  ChevronDown,
  Moon,
  Sun,
  Instagram,
  MessageCircle,
  Sparkles,
} from 'lucide-react';
import { openAssistant } from '@/lib/assistant/types';
import { useCart } from '@/context/CartContext';
import { useWishlist } from '@/context/WishlistContext';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { useDialog } from '@/hooks/useDialog';
import { cn } from '@/lib/utils';
import AnnouncementBar from './AnnouncementBar';
import { useStoreSettings } from '@/context/StoreConfigContext';
import { whatsappUrl } from '@/lib/storeConfigShared';
import { NAV_ITEMS, menuType, megaColumns, type NavItem, type NavLink } from '@/data/navigation';
import { socialLinks } from '@/data/storefront';
import { useMediaQuery } from '@/hooks/useMediaQuery';

/** Header icon weight: thin line icons, as on the reference design. */
const ICON = {
  strokeWidth: 1.25,
  className: 'w-[22px] h-[22px] lg:w-6 lg:h-6',
} as const;

/** Panel open/close motion shared by the dropdown and the mega menu. */
const panelMotion = (open: boolean) =>
  cn(
    'transition-[opacity,transform,visibility] duration-200 ease-out motion-reduce:transition-none',
    open ? 'visible opacity-100 translate-y-0' : 'invisible opacity-0 -translate-y-1.5 pointer-events-none'
  );

/** True when `href`'s path matches the current page (query strings ignored). */
function isActive(pathname: string, href: string) {
  const path = href.split('?')[0];
  return path !== '/' && (pathname === path || pathname.startsWith(`${path}/`));
}

/**
 * Retail header (site-wide): promo bar, then a sticky white bar with search on the
 * left, the logo in the centre and account / wishlist / bag on the right, and a
 * mega-menu row underneath on desktop. Menu data: src/data/navigation.ts.
 */
export default function Header() {
  const storeSettings = useStoreSettings();
  const pathname = usePathname() || '/';
  const router = useRouter();
  const { totalItemsCount, openDrawer } = useCart();
  const { wishlist } = useWishlist();
  const { user } = useAuth();
  const { theme, toggleDarkMode } = useTheme();

  const [scrolled, setScrolled] = useState(false);
  const [openMenu, setOpenMenu] = useState<number | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileExpanded, setMobileExpanded] = useState<number | null>(null);
  const [mobileGroup, setMobileGroup] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const navRef = useRef<HTMLElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout>>();
  const openTimer = useRef<ReturnType<typeof setTimeout>>();
  const openMenuRef = useRef(openMenu);
  openMenuRef.current = openMenu;

  // Touch-only screens (iPad landscape, tablets ≥1024px) have no hover: the first tap
  // on a menu item opens its panel instead of following the link.
  const touchOnly = useMediaQuery('(hover: none)');

  useDialog(mobileMenuOpen, () => setMobileMenuOpen(false), drawerRef, menuButtonRef);

  useEffect(
    () => () => {
      clearTimeout(closeTimer.current);
      clearTimeout(openTimer.current);
    },
    []
  );

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close everything on navigation.
  useEffect(() => {
    setOpenMenu(null);
    setMobileMenuOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  // Mega menu: Escape closes and returns focus to its toggle; a click outside closes.
  useEffect(() => {
    if (openMenu === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      const index = openMenu;
      setOpenMenu(null);
      navRef.current?.querySelector<HTMLButtonElement>(`[data-menu-toggle="${index}"]`)?.focus();
    };
    const onDown = (e: PointerEvent) => {
      if (!navRef.current?.contains(e.target as Node)) setOpenMenu(null);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
    };
  }, [openMenu]);

  if (pathname.startsWith('/admin')) return null;

  /** Hover intent: a short delay before the first menu opens; switching between open menus is instant. */
  const hoverOpen = (i: number | null) => {
    if (touchOnly) return;
    // A plain link closes with the usual delay, so moving diagonally across one into the open panel keeps it open.
    if (i === null) return hoverClose();
    clearTimeout(closeTimer.current);
    clearTimeout(openTimer.current);
    if (openMenuRef.current !== null) setOpenMenu(i);
    else openTimer.current = setTimeout(() => setOpenMenu(i), 80);
  };
  const keepOpen = () => {
    if (!touchOnly) clearTimeout(closeTimer.current);
  };
  const hoverClose = () => {
    if (touchOnly) return;
    clearTimeout(openTimer.current);
    clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setOpenMenu(null), 150);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (q) {
      router.push(`/shop?search=${encodeURIComponent(q)}`);
      setSearchOpen(false);
    }
  };

  const accountHref = user ? (user.role === 'ADMIN' ? '/admin' : '/account') : '/login';
  const iconBtn =
    'relative grid place-items-center w-10 h-10 lg:w-11 lg:h-11 text-rt-text hover:text-rt-muted transition-colors duration-fast';
  const badge =
    'absolute top-0.5 right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-rt-bubble text-white text-[10px] font-bold grid place-items-center';

  return (
    <>
      <AnnouncementBar />

      <header
        className={cn(
          'sticky top-0 z-header bg-white/95 dark:bg-rt-bg/95 backdrop-blur border-b border-line transition-shadow duration-base',
          scrolled && 'shadow-[0_6px_20px_-12px_rgba(43,33,28,0.35)]'
        )}
      >
        {/* Row 1: search · logo · actions */}
        <div className="retail-container grid grid-cols-[1fr_auto_1fr] items-center h-16 lg:h-20">
          <div className="flex items-center gap-1 -ml-2">
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className={cn(iconBtn, 'lg:hidden')}
              aria-label="Open menu"
              aria-expanded={mobileMenuOpen}
            >
              <Menu {...ICON} />
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              className={iconBtn}
              aria-label="Search"
              aria-expanded={searchOpen}
            >
              <Search {...ICON} />
            </button>
          </div>

          <Link href="/" className="flex items-center gap-2 sm:gap-3" aria-label="Dhigaa Fashions, home">
            {/* The round mark is dropped on very narrow phones (<360px) so the row never overflows. */}
            <span className="relative hidden min-[360px]:block w-9 h-9 sm:w-10 sm:h-10 lg:w-12 lg:h-12 overflow-hidden rounded-full border border-line bg-rt-soft">
              <Image src="/assets/logo.png" alt="" fill sizes="48px" className="object-cover" priority />
            </span>
            <span className="flex flex-col leading-none">
              <span className="font-serif text-lg sm:text-xl lg:text-2xl font-bold tracking-[0.16em] sm:tracking-[0.2em] text-rt-text">
                DHIGAA
              </span>
              <span className="mt-1 text-[9px] uppercase tracking-[0.3em] sm:tracking-[0.34em] text-rt-muted">
                Fashions · Erode
              </span>
            </span>
          </Link>

          <div className="flex items-center justify-end gap-0.5 -mr-2">
            {storeSettings.assistantEnabled !== false && (
              <button
                type="button"
                onClick={() => openAssistant()}
                className="group relative hidden sm:inline-flex items-center gap-1.5 h-9 mr-1 pl-2.5 pr-3 rounded-full border border-secondary/60 bg-gradient-to-r from-secondary/15 to-transparent text-[11px] font-bold uppercase tracking-[0.12em] text-rt-text hover:border-secondary hover:from-secondary/25 transition-colors"
                aria-label="Ask Dhigaa AI, the AI shopping assistant"
              >
                <Sparkles className="w-4 h-4 text-secondary group-hover:rotate-12 transition-transform" aria-hidden />
                Ask AI
              </button>
            )}
            {storeSettings.assistantEnabled !== false && (
              <button
                type="button"
                onClick={() => openAssistant()}
                className={cn(iconBtn, 'sm:hidden')}
                aria-label="Ask Dhigaa AI, the AI shopping assistant"
              >
                <Sparkles strokeWidth={1.5} className="w-[22px] h-[22px] text-secondary" />
              </button>
            )}
            <button
              type="button"
              onClick={toggleDarkMode}
              className={cn(iconBtn, 'hidden md:grid')}
              aria-label={theme.isDarkMode ? 'Switch to light theme' : 'Switch to dark theme'}
            >
              {theme.isDarkMode ? <Sun {...ICON} /> : <Moon {...ICON} />}
            </button>
            <Link
              href={accountHref}
              className={cn(iconBtn, 'hidden md:grid')}
              aria-label={user ? `Account: ${user.name}` : 'Log in'}
            >
              <UserIcon {...ICON} />
            </Link>
            <Link
              href="/wishlist"
              className={iconBtn}
              aria-label={`Wishlist${wishlist.length ? `, ${wishlist.length} saved` : ''}`}
            >
              <Heart {...ICON} />
              {wishlist.length > 0 && <span className={badge}>{wishlist.length}</span>}
            </Link>
            <button
              type="button"
              onClick={openDrawer}
              className={iconBtn}
              aria-label={`Cart${totalItemsCount ? `, ${totalItemsCount} items` : ''}`}
            >
              <ShoppingBag {...ICON} />
              {totalItemsCount > 0 && <span className={badge}>{totalItemsCount}</span>}
            </button>
          </div>
        </div>

        {/* Row 2: mega menu (desktop) */}
        <nav
          ref={navRef}
          aria-label="Main"
          className="hidden lg:block relative"
          onMouseLeave={hoverClose}
          onClick={(e) => (e.target as HTMLElement).closest('a') && setOpenMenu(null)}
        >
          <ul className="flex flex-wrap items-center justify-center">
            {NAV_ITEMS.map((item, i) => {
              const type = menuType(item);
              const open = openMenu === i;
              const active = isActive(pathname, item.href);
              return (
                <li
                  key={item.label}
                  // Dropdowns anchor to their item; mega panels anchor to the whole nav row (no `relative` here).
                  className={cn('flex items-center', type === 'dropdown' && 'relative')}
                  onMouseEnter={() => hoverOpen(type ? i : null)}
                >
                  <span className="relative flex items-center">
                    <Link
                      href={item.href}
                      aria-current={active ? 'page' : undefined}
                      onClick={(e) => {
                        // Touch screens: first tap opens the menu, the "View all" link inside navigates.
                        if (touchOnly && type && !open) {
                          e.preventDefault();
                          e.stopPropagation();
                          setOpenMenu(i);
                        }
                      }}
                      className={cn(
                        'relative block whitespace-nowrap px-4 py-4 xl:px-6 xl:py-[18px] text-[14px] xl:text-[15px] font-normal uppercase leading-none',
                        'tracking-[0.22em] xl:tracking-[0.3em] text-rt-text',
                        // Underline bar under the text only (the right inset skips the trailing letter-spacing).
                        "after:content-[''] after:absolute after:bottom-1.5 after:h-[2px] after:bg-current after:origin-left",
                        'after:left-4 after:right-[calc(1rem+0.22em)] xl:after:left-6 xl:after:right-[calc(1.5rem+0.3em)]',
                        'after:transition-transform after:duration-200 after:ease-out motion-reduce:after:transition-none',
                        active || open
                          ? 'after:scale-x-100'
                          : 'after:scale-x-0 hover:after:scale-x-100 focus-visible:after:scale-x-100'
                      )}
                    >
                      {item.label}
                    </Link>
                    {type && (
                      // Keyboard toggle: invisible until focused, so the row reads like the reference design.
                      <button
                        type="button"
                        data-menu-toggle={i}
                        onClick={() => setOpenMenu(open ? null : i)}
                        aria-expanded={open}
                        aria-controls={`menu-${i}`}
                        aria-label={`${item.label} menu`}
                        className="absolute right-0 top-1/2 -translate-y-1/2 grid place-items-center w-5 h-5 opacity-0 pointer-events-none focus-visible:opacity-100 focus-visible:pointer-events-auto text-rt-text"
                      >
                        <ChevronDown className={cn('w-3 h-3 transition-transform', open && 'rotate-180')} />
                      </button>
                    )}
                  </span>
                  {/* Panels sit inside their item so Tab moves from the toggle straight into the open menu. */}
                  {type === 'dropdown' && (
                    <DropdownPanel
                      id={`menu-${i}`}
                      item={item}
                      open={open}
                      showViewAll={touchOnly}
                      onEnter={keepOpen}
                    />
                  )}
                  {type === 'mega' && (
                    <MegaPanel id={`menu-${i}`} item={item} open={open} showViewAll={touchOnly} onEnter={keepOpen} />
                  )}
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Search panel */}
        {searchOpen && (
          <div className="border-t border-line bg-white dark:bg-rt-bg">
            <form onSubmit={handleSearchSubmit} className="retail-container flex items-center gap-3 py-4" role="search">
              <label htmlFor="site-search" className="sr-only">
                Search the store
              </label>
              <Search className="w-5 h-5 text-rt-text/60 shrink-0" aria-hidden />
              <input
                id="site-search"
                autoFocus
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search sarees, silk, colour…"
                className="flex-1 bg-transparent py-2 text-base text-rt-text placeholder:text-rt-text/50 focus:outline-none"
              />
              <button type="submit" className="btn-solid !py-2.5">
                Search
              </button>
              <button type="button" onClick={() => setSearchOpen(false)} className={iconBtn} aria-label="Close search">
                <X className="w-5 h-5" />
              </button>
            </form>
          </div>
        )}
      </header>

      {/* Mobile / tablet drawer (<1024px). Always mounted so it can slide in and out. */}
      <div
        className={cn(
          'fixed inset-0 z-modal lg:hidden flex transition-[visibility] duration-300 motion-reduce:transition-none',
          mobileMenuOpen ? 'visible' : 'invisible pointer-events-none'
        )}
      >
        <div
          className={cn(
            'absolute inset-0 bg-black/50 transition-opacity duration-300 motion-reduce:transition-none',
            mobileMenuOpen ? 'opacity-100' : 'opacity-0'
          )}
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden
        />
        <div
          ref={drawerRef}
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          className={cn(
            'relative flex h-full w-[86%] max-w-sm flex-col overflow-y-auto overscroll-contain bg-white dark:bg-rt-bg',
            'transition-transform duration-300 ease-out-expo motion-reduce:transition-none',
            mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
          )}
          onClick={(e) => (e.target as HTMLElement).closest('a[href^="/"]') && setMobileMenuOpen(false)}
        >
          <div className="flex items-center justify-between border-b border-line pl-5 pr-3 py-3">
            <span className="font-serif text-lg font-bold tracking-[0.2em] text-rt-text">DHIGAA</span>
            <button type="button" onClick={() => setMobileMenuOpen(false)} className={iconBtn} aria-label="Close menu">
              <X {...ICON} />
            </button>
          </div>

          <nav aria-label="Mobile" className="flex flex-col">
            {NAV_ITEMS.map((item, i) => {
              const type = menuType(item);
              if (!type) {
                return (
                  <Link key={item.label} href={item.href} className={cn(drawerRow, 'border-b border-line')}>
                    {item.label}
                  </Link>
                );
              }
              const expanded = mobileExpanded === i;
              return (
                <div key={item.label} className="border-b border-line">
                  <button
                    type="button"
                    onClick={() => setMobileExpanded(expanded ? null : i)}
                    aria-expanded={expanded}
                    aria-controls={`m-menu-${i}`}
                    className={drawerRow}
                  >
                    {item.label}
                    <ChevronDown
                      strokeWidth={1.5}
                      className={cn('w-4 h-4 transition-transform duration-200', expanded && 'rotate-180')}
                    />
                  </button>
                  <Collapse id={`m-menu-${i}`} open={expanded}>
                    <div className="pb-3">
                      <Link href={item.href} className={cn(drawerLink, 'font-medium underline underline-offset-4')}>
                        View all {item.label.toLowerCase()}
                      </Link>
                      {type === 'dropdown'
                        ? flattenLinks(item).map((l) => (
                            <Link key={l.href + l.label} href={l.href} className={drawerLink}>
                              {l.label}
                            </Link>
                          ))
                        : item.groups!.map((g, gi) => {
                            if (!g.links?.length) {
                              return (
                                <Link key={g.title} href={g.href ?? item.href} className={drawerGroup}>
                                  {g.title}
                                </Link>
                              );
                            }
                            const key = `${i}-${gi}`;
                            const groupOpen = mobileGroup === key;
                            return (
                              <div key={g.title}>
                                <button
                                  type="button"
                                  onClick={() => setMobileGroup(groupOpen ? null : key)}
                                  aria-expanded={groupOpen}
                                  aria-controls={`m-group-${key}`}
                                  className={cn(drawerGroup, 'w-full justify-between')}
                                >
                                  {g.title}
                                  <ChevronDown
                                    strokeWidth={1.5}
                                    className={cn(
                                      'w-3.5 h-3.5 transition-transform duration-200',
                                      groupOpen && 'rotate-180'
                                    )}
                                  />
                                </button>
                                <Collapse id={`m-group-${key}`} open={groupOpen}>
                                  <div className="pb-2">
                                    {g.href && (
                                      <Link href={g.href} className={cn(drawerLink, 'pl-11')}>
                                        View all
                                      </Link>
                                    )}
                                    {g.links.map((l) => (
                                      <Link key={l.href + l.label} href={l.href} className={cn(drawerLink, 'pl-11')}>
                                        {l.label}
                                      </Link>
                                    ))}
                                  </div>
                                </Collapse>
                              </div>
                            );
                          })}
                    </div>
                  </Collapse>
                </div>
              );
            })}
          </nav>

          <div className="mt-auto flex flex-col gap-3 px-5 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
            <Link href={accountHref} className="btn-solid">
              <UserIcon className="w-4 h-4" />
              {user ? (user.role === 'ADMIN' ? 'Admin' : 'My account') : 'Log in'}
            </Link>
            <button type="button" onClick={toggleDarkMode} className="btn-outline">
              {theme.isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              {theme.isDarkMode ? 'Light theme' : 'Dark theme'}
            </button>
            <div className="flex items-center gap-2 pt-1 text-rt-text/70">
              <a
                href={whatsappUrl(storeSettings)}
                target="_blank"
                rel="noreferrer"
                aria-label="WhatsApp"
                className="grid place-items-center w-11 h-11 hover:text-rt-muted"
              >
                <MessageCircle className="w-5 h-5" />
              </a>
              {socialLinks.map((s) => (
                <a
                  key={s.href}
                  href={s.href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={s.label}
                  className="grid place-items-center w-11 h-11 hover:text-rt-muted"
                >
                  <Instagram className="w-5 h-5" />
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

/* ---------- Mobile drawer styles (Jost, spaced uppercase, ≥44px tap targets) ---------- */
const drawerRow =
  'flex w-full min-h-[52px] items-center justify-between px-5 text-[14px] font-normal uppercase tracking-[0.2em] text-rt-text';
const drawerGroup =
  'flex min-h-[44px] items-center pl-8 pr-5 text-[12px] font-normal uppercase tracking-[0.24em] text-rt-text';
const drawerLink =
  'flex min-h-[44px] items-center pl-8 pr-5 text-[15px] tracking-[0.02em] text-rt-text/80 hover:text-rt-text';

/** Smooth height animation for the drawer accordions; collapsed content is hidden from Tab and screen readers. */
function Collapse({ id, open, children }: { id: string; open: boolean; children: React.ReactNode }) {
  return (
    <div
      id={id}
      className={cn(
        'grid transition-[grid-template-rows,visibility] duration-300 ease-out motion-reduce:transition-none',
        open ? 'visible grid-rows-[1fr]' : 'invisible grid-rows-[0fr]'
      )}
    >
      <div className="overflow-hidden">{children}</div>
    </div>
  );
}

/** A single-group menu's links (link-only headings count as links). */
function flattenLinks(item: NavItem): NavLink[] {
  return (item.groups ?? []).flatMap((g) =>
    g.links?.length ? g.links : g.href ? [{ label: g.title, href: g.href }] : []
  );
}

interface PanelProps {
  id: string;
  item: NavItem;
  open: boolean;
  /** Touch screens: show a "View all" link, since the top tap only opened the menu. */
  showViewAll: boolean;
  onEnter: () => void;
}

const viewAllCls =
  'inline-block text-[12px] xl:text-[13px] uppercase tracking-[0.24em] text-rt-text underline underline-offset-4 hover:text-rt-muted';

/** Small white box under its menu item (the reference design's "FABRIC → Cotton" style). */
function DropdownPanel({ id, item, open, showViewAll, onEnter }: PanelProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [shift, setShift] = useState(0);

  // Keep the box inside the viewport for items near the right edge.
  useEffect(() => {
    if (!open) return;
    const measure = () => {
      const el = ref.current;
      if (!el) return;
      const right = el.getBoundingClientRect().right - shift;
      const limit = document.documentElement.clientWidth - 16;
      setShift(right > limit ? limit - right : 0);
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return (
    <div
      id={id}
      ref={ref}
      onMouseEnter={onEnter}
      style={shift ? { marginLeft: shift } : undefined}
      className={cn(
        'absolute top-full left-0 lg:-left-2 xl:left-0 z-10 min-w-[220px] bg-white dark:bg-rt-bg px-6 py-4',
        'shadow-[0_12px_24px_-8px_rgba(0,0,0,0.14),0_0_0_1px_rgba(0,0,0,0.03)]',
        panelMotion(open)
      )}
    >
      {showViewAll && (
        <Link href={item.href} className={cn(viewAllCls, 'mb-2')}>
          View all
        </Link>
      )}
      <ul>
        {flattenLinks(item).map((l) => (
          <li key={l.href + l.label}>
            <Link
              href={l.href}
              className="block whitespace-nowrap text-[15px] xl:text-[16px] tracking-[0.03em] leading-[2.1] text-rt-text hover:text-rt-muted transition-colors"
            >
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Full-width, four-column text mega menu (the reference design's "CLOTHING" style). */
function MegaPanel({ id, item, open, showViewAll, onEnter }: PanelProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [maxHeight, setMaxHeight] = useState<number>();
  const columns = megaColumns(item.groups ?? []);

  // Short laptop screens: cap the panel at the space left below the header so it scrolls instead of being cut off.
  useEffect(() => {
    if (!open) return;
    const measure = () => {
      const el = ref.current;
      if (el) setMaxHeight(Math.max(240, window.innerHeight - el.getBoundingClientRect().top));
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [open]);

  const headingCls =
    'block text-[13px] xl:text-[14px] font-normal uppercase tracking-[0.24em] xl:tracking-[0.3em] leading-[1.9] text-rt-text';

  return (
    <div
      id={id}
      ref={ref}
      onMouseEnter={onEnter}
      style={{ maxHeight }}
      className={cn(
        'absolute inset-x-0 top-full overflow-y-auto overscroll-contain bg-white dark:bg-rt-bg',
        'shadow-[0_24px_32px_-24px_rgba(0,0,0,0.22)]',
        panelMotion(open)
      )}
    >
      <div className="retail-container pt-8 pb-10 xl:pt-10 xl:pb-12">
        {showViewAll && (
          <Link href={item.href} className={cn(viewAllCls, 'mb-7')}>
            View all {item.label}
          </Link>
        )}
        <div className="grid grid-cols-4 gap-x-7 xl:gap-x-10 gap-y-10">
          {columns.map((col, ci) => (
            <div key={ci} className="min-w-0 space-y-8 xl:space-y-9">
              {col.map((g) => (
                <div key={g.title}>
                  {g.href ? (
                    <Link href={g.href} className={cn(headingCls, 'hover:text-rt-muted transition-colors')}>
                      {g.title}
                    </Link>
                  ) : (
                    <p className={headingCls}>{g.title}</p>
                  )}
                  {g.links?.length ? (
                    <ul className="mt-4 xl:mt-5 space-y-2.5 xl:space-y-3">
                      {g.links.map((l) => (
                        <li key={l.href + l.label}>
                          <Link
                            href={l.href}
                            className="text-[15px] xl:text-[16px] tracking-[0.03em] leading-[1.75] text-rt-text hover:text-rt-muted transition-colors"
                          >
                            {l.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
