import React from 'react';
import type { SiteConfig } from '../data/siteConfigDefault.ts';
import type { PageId } from './Navbar.tsx';
import { RoyalLogo } from './RoyalLogo.tsx';
import { SmartMotionWrapper } from './SmartMotion.tsx';

interface FooterProps {
  siteConfig: SiteConfig;
  onNavigate: (page: PageId) => void;
  onOpenAdmin: () => void;
  onOpenTrack: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  siteConfig,
  onNavigate,
  onOpenAdmin,
  onOpenTrack,
}) => {
  const whatsappClean = siteConfig.whatsappNumber.replace(/[^\d]/g, '') || '923001117692';

  return (
    <footer className="bg-[#090B0E] border-t border-white/10 pt-16 pb-10">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-white/10">
          <div className="md:col-span-5">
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
            <p
              className="mt-4 text-xs uppercase tracking-[0.24em]"
              style={{ color: siteConfig.accentColor }}
            >
              {siteConfig.tagline}
            </p>
            <p className="mt-3 text-sm text-[#A7A7A7] max-w-sm leading-relaxed">
              {siteConfig.footerSummary}
            </p>
          </div>

          <div className="md:col-span-2 space-y-2.5 text-sm">
            <p className="text-xs uppercase tracking-[0.18em] text-white font-semibold mb-3">
              Navigation
            </p>
            {(
              [
                ['home', 'Home'],
                ['fleet', 'Our Fleet'],
                ['services', 'Services'],
                ['about', 'About Us'],
                ['locations', 'Locations'],
                ['contact', 'Contact'],
              ] as Array<[PageId, string]>
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => onNavigate(id)}
                className="block text-[#A7A7A7] hover:text-[#C6A15B] transition-colors cursor-pointer"
              >
                {label}
              </button>
            ))}
          </div>

          <div className="md:col-span-3 space-y-2.5 text-sm text-[#A7A7A7]">
            <p className="text-xs uppercase tracking-[0.18em] text-white font-semibold mb-3">
              Airports &amp; Hubs
            </p>
            <p>Islamabad International (ISB)</p>
            <p>Allama Iqbal Lahore (LHE)</p>
            <p>Jinnah International Karachi (KHI)</p>
            <p>Murree &amp; Northern Expedition Desk</p>
          </div>

          <div className="md:col-span-2 space-y-2.5 text-sm">
            <p className="text-xs uppercase tracking-[0.18em] text-white font-semibold mb-3">
              Client Portals
            </p>
            <button
              type="button"
              onClick={onOpenTrack}
              className="block text-[#A7A7A7] hover:text-[#C6A15B] transition-colors cursor-pointer"
            >
              Track Reservation
            </button>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="block text-[#C6A15B] hover:underline transition-colors cursor-pointer font-medium"
            >
              Website Studio &amp; Admin
            </button>
            <a
              href={`https://wa.me/${whatsappClean}`}
              target="_blank"
              rel="noreferrer"
              className="block text-[#A7A7A7] hover:text-[#C6A15B] transition-colors"
            >
              WhatsApp 24/7
            </a>
          </div>
        </div>

        <div className="pt-7 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#A7A7A7]">
          <p>
            © {new Date().getFullYear()} {siteConfig.brandName} Mobility (Pvt) Ltd. All rights
            reserved.
          </p>
          <p>Pakistan &amp; International Executive Fleet Services</p>
        </div>
      </div>
    </footer>
  );
};
