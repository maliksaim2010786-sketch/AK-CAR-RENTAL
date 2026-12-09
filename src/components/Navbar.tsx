import React, { useEffect, useState } from 'react';
import { Menu, MessageCircle, ShieldCheck, User, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { SiteConfig } from '../data/siteConfigDefault.ts';
import type { CustomerUser } from '../types.ts';
import { RoyalLogo } from './RoyalLogo.tsx';
import { SmartMotionWrapper } from './SmartMotion.tsx';

export type PageId =
  | 'home'
  | 'fleet'
  | 'services'
  | 'about'
  | 'locations'
  | 'contact'
  | 'admin';

interface NavbarProps {
  activePage: PageId;
  siteConfig: SiteConfig;
  onNavigate: (page: PageId) => void;
  onOpenBooking: () => void;
  onOpenAuth: (initialTab?: 'account' | 'track' | 'admin') => void;
  currentUser: CustomerUser | null;
  isAdmin: boolean;
}

const NAV_ITEMS: Array<{ id: PageId; label: string }> = [
  { id: 'home', label: 'Home' },
  { id: 'fleet', label: 'Our Fleet' },
  { id: 'services', label: 'Services' },
  { id: 'about', label: 'About Us' },
  { id: 'locations', label: 'Locations' },
  { id: 'contact', label: 'Contact' },
];

export const Navbar: React.FC<NavbarProps> = ({
  activePage,
  siteConfig,
  onNavigate,
  onOpenBooking,
  onOpenAuth,
  currentUser,
  isAdmin,
}) => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleNav = (page: PageId) => {
    setMobileOpen(false);
    onNavigate(page);
  };

  const whatsappClean = siteConfig.whatsappNumber.replace(/[^\d]/g, '') || '923001117692';

  return (
    <>
      <header
        className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
          scrolled || activePage !== 'home'
            ? 'bg-[#090B0E]/92 backdrop-blur-xl border-b border-white/10 py-3.5'
            : 'bg-gradient-to-b from-[#090B0E]/88 via-[#090B0E]/45 to-transparent py-5'
        }`}
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-8 flex items-center justify-between gap-3 sm:gap-5">
          <button
            type="button"
            onClick={() => handleNav('home')}
            className="text-left min-w-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#C6A15B] rounded"
            aria-label={`${siteConfig.brandName} Home`}
          >
            <SmartMotionWrapper
              config={siteConfig.animations?.logo}
              accentColor={siteConfig.accentColor}
              inline
            >
              <RoyalLogo
                size="md"
                brandName={siteConfig.brandName}
                logoUrl={siteConfig.logoUrl}
                showLogoText={siteConfig.showLogoText}
                accentColor={siteConfig.accentColor}
              />
            </SmartMotionWrapper>
          </button>

          <nav
            className="hidden lg:flex items-center gap-5 xl:gap-7 text-sm font-medium text-[#A7A7A7] shrink-0"
            aria-label="Main Navigation"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`relative py-1.5 transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive ? 'text-white' : 'text-[#A7A7A7] hover:text-white'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <motion.span
                      layoutId="nav-gold-underline"
                      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                      style={{ backgroundColor: siteConfig.accentColor }}
                      className="absolute bottom-0 left-0 right-0 h-[1.5px]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onOpenAuth(isAdmin ? 'admin' : 'account')}
              className="hidden sm:inline-flex items-center gap-2 px-3 py-2 text-xs font-medium tracking-wider uppercase text-[#A7A7A7] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isAdmin ? (
                <>
                  <ShieldCheck className="w-4 h-4 text-[#C6A15B]" />
                  <span>Studio</span>
                </>
              ) : currentUser ? (
                <>
                  <User className="w-4 h-4 text-[#C6A15B]" />
                  <span className="max-w-[110px] truncate">{currentUser.name.split(' ')[0]}</span>
                </>
              ) : (
                <>
                  <User className="w-4 h-4" />
                  <span>Login</span>
                </>
              )}
            </button>

            <a
              href={`https://wa.me/${whatsappClean}?text=${encodeURIComponent(
                `Hello ${siteConfig.brandName} Concierge, I would like to inquire about a luxury vehicle.`
              )}`}
              target="_blank"
              rel="noreferrer"
              aria-label="WhatsApp Concierge"
              title="WhatsApp Concierge"
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-white/15 bg-white/5 text-[#C6A15B] hover:bg-[#C6A15B] hover:text-[#090B0E] transition-colors shrink-0"
            >
              <MessageCircle className="w-4 h-4" />
            </a>

            <button
              type="button"
              onClick={onOpenBooking}
              style={{ backgroundColor: siteConfig.accentColor }}
              className="px-4 py-2.5 text-xs font-semibold tracking-[0.14em] uppercase text-[#090B0E] rounded-lg hover:brightness-110 transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              Book Now
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle Menu"
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-white/15 text-white hover:border-[#C6A15B] transition-colors cursor-pointer"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-x-0 top-[68px] z-40 lg:hidden bg-[#090B0E]/98 backdrop-blur-xl border-b border-white/10 px-6 py-6 shadow-2xl"
          >
            <div className="flex flex-col gap-3">
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`py-2.5 text-left text-base font-medium border-b border-white/5 transition-colors ${
                    activePage === item.id ? 'text-[#C6A15B]' : 'text-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
              <div className="pt-3 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenAuth(isAdmin ? 'admin' : 'account');
                  }}
                  className="flex-1 py-3 text-xs font-semibold uppercase tracking-wider border border-white/20 text-white rounded-lg"
                >
                  {currentUser ? 'My Account' : 'Login / Studio'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenBooking();
                  }}
                  style={{ backgroundColor: siteConfig.accentColor }}
                  className="flex-1 py-3 text-xs font-semibold uppercase tracking-wider text-[#090B0E] rounded-lg"
                >
                  Book Now
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
