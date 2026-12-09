import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Compass,
  Globe2,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { motion, useScroll, useTransform } from 'motion/react';
import type { SiteConfig } from '../data/siteConfigDefault.ts';
import type {
  AvailableVehicleResult,
  CurrencyCode,
  RentalType,
  SearchCriteria,
  Vehicle,
  VehicleCategory,
} from '../types.ts';
import { AnimatedHeadline } from './AnimatedHeadline.tsx';
import { BookingSearchPanel } from './BookingSearchPanel.tsx';
import type { PageId } from './Navbar.tsx';
import { SmartAnimatedText, SmartMotionWrapper } from './SmartMotion.tsx';
import { VehicleCard } from './VehicleCard.tsx';
import { VideoEmbedPlayer } from './VideoEmbedPlayer.tsx';

interface HomeSectionsProps {
  siteConfig: SiteConfig;
  vehicles: Vehicle[];
  locations: string[];
  rentalTypes: RentalType[];
  currency: CurrencyCode;
  onCurrencyChange: (c: CurrencyCode) => void;
  searchCriteria: SearchCriteria;
  searchResults: AvailableVehicleResult[] | null;
  excludedCount: number;
  searching: boolean;
  searchError: string | null;
  onSearch: (criteria: SearchCriteria) => void;
  onClearSearch: () => void;
  onInspectVehicle: (v: Vehicle) => void;
  onReserveVehicle: (v: Vehicle) => void;
  onNavigate: (page: PageId) => void;
  onSelectDestination: (city: string) => void;
}

const CATEGORIES: Array<VehicleCategory | 'All'> = [
  'All',
  'Luxury',
  'SUV',
  'Executive',
  'Chauffeur',
];

const MARQUES = [
  'Mercedes-Benz',
  'BMW',
  'Range Rover',
  'Audi',
  'Toyota',
  'Honda',
  'Kia',
  'Suzuki',
];
const PILLAR_ICONS = [ShieldCheck, Award, Globe2, Compass];

export const HomeSections: React.FC<HomeSectionsProps> = ({
  siteConfig,
  vehicles,
  locations,
  rentalTypes,
  currency,
  onCurrencyChange,
  searchCriteria,
  searchResults,
  excludedCount,
  searching,
  searchError,
  onSearch,
  onClearSearch,
  onInspectVehicle,
  onReserveVehicle,
  onNavigate,
  onSelectDestination,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<VehicleCategory | 'All'>('All');
  const heroRef = useRef<HTMLElement>(null);
  const fleetRef = useRef<HTMLElement>(null);

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroParallaxY = useTransform(scrollYProgress, [0, 1], ['0%', '14%']);

  // Contact form state
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactCity, setContactCity] = useState('Islamabad');
  const [contactMessage, setContactMessage] = useState('');
  const [contactSending, setContactSending] = useState(false);
  const [contactSent, setContactSent] = useState(false);
  const [contactError, setContactError] = useState<string | null>(null);

  const displayedItems = React.useMemo(() => {
    if (searchResults !== null) {
      return searchResults.filter(
        (item) => selectedCategory === 'All' || item.vehicle.category === selectedCategory
      );
    }
    return vehicles
      .filter((v) => v.status === 'available')
      .filter((v) => selectedCategory === 'All' || v.category === selectedCategory)
      .map((vehicle) => ({ vehicle, pricing: undefined }));
  }, [searchResults, vehicles, selectedCategory]);

  const handleSearchAndScroll = (criteria: SearchCriteria) => {
    onSearch(criteria);
    window.setTimeout(() => {
      fleetRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 180);
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactError(null);
    setContactSending(true);
    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: contactName,
          email: contactEmail,
          phone: contactPhone,
          city: contactCity,
          subject: 'Homepage Concierge Request',
          message: contactMessage,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setContactError(data.error || 'Could not submit inquiry.');
        return;
      }
      setContactSent(true);
      setContactName('');
      setContactEmail('');
      setContactPhone('');
      setContactMessage('');
    } catch {
      setContactError('Network error submitting inquiry.');
    } finally {
      setContactSending(false);
    }
  };

  const whatsappClean = siteConfig.whatsappNumber.replace(/[^\d]/g, '') || '923001117692';
  const heroWords = siteConfig.heroTitle.trim().split(/\s+/);
  const heroAccentIndexes =
    heroWords.length >= 6 ? [2, 5] : heroWords.length > 1 ? [heroWords.length - 1] : [];
  const heroVideo = (siteConfig.videos || []).find(
    (v) => v.placement === 'hero' && v.videoUrl.trim()
  );
  const showcaseVideos = (siteConfig.videos || []).filter(
    (v) => v.placement !== 'hero' && v.videoUrl.trim()
  );
  const homeRooms = (siteConfig.customRooms || []).filter(
    (r) => r.placement === 'home' || r.placement === 'both'
  );
  const anims = siteConfig.animations;

  return (
    <div>
      {/* 1. CINEMATIC HERO SECTION */}
      <section
        ref={heroRef}
        className="relative isolate min-h-[78vh] sm:min-h-[82vh] flex flex-col justify-center pt-28 pb-24 overflow-hidden"
      >
        <motion.div
          style={{ y: heroParallaxY }}
          className="absolute inset-0 z-0 overflow-hidden"
        >
          {heroVideo ? (
            <VideoEmbedPlayer
              videoUrl={heroVideo.videoUrl}
              posterImage={heroVideo.posterImage || siteConfig.heroImage}
              title={heroVideo.title || siteConfig.brandName}
              backgroundMode
            />
          ) : (
            <img
              src={siteConfig.heroImage || '/src/assets/images/hero_royal_mercedes_1796214912910.jpg'}
              alt={`${siteConfig.brandName} Flagship Showcase`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center animate-hero-zoom"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-[#090B0E]/85 via-[#090B0E]/35 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#090B0E] via-transparent to-[#090B0E]/55" />
        </motion.div>

        <div className="relative z-10 max-w-7xl mx-auto w-full px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-7">
              <SmartMotionWrapper config={anims?.heroKicker} accentColor={siteConfig.accentColor}>
                <SmartAnimatedText
                  text={siteConfig.heroKicker}
                  as="p"
                  triggerOnMount
                  accentColor={siteConfig.accentColor}
                  delay={0.1}
                  config={anims?.heroKicker}
                  className="text-xs uppercase tracking-[0.28em] mb-4 text-[#C6A15B]"
                />
              </SmartMotionWrapper>

              <AnimatedHeadline
                text={siteConfig.heroTitle}
                as="h1"
                triggerOnMount
                accentWordIndexes={heroAccentIndexes}
                accentColor={siteConfig.accentColor}
                delay={0.18}
                animationConfig={anims?.heroTitle}
                className="text-[clamp(2.4rem,4.8vw,4.35rem)] font-semibold leading-[1.06] tracking-tight text-white"
              />

              <SmartAnimatedText
                text={siteConfig.heroDescription}
                as="p"
                triggerOnMount
                accentColor={siteConfig.accentColor}
                delay={0.55}
                config={anims?.heroDescription}
                className="mt-5 text-base sm:text-lg text-[#E5E5E5] max-w-xl leading-relaxed"
              />

              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.78, ease: [0.16, 1, 0.3, 1] }}
                className="mt-8 flex flex-wrap items-center gap-4"
              >
                <button
                  type="button"
                  onClick={() => onNavigate('fleet')}
                  style={{ backgroundColor: siteConfig.accentColor }}
                  className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-lg hover:brightness-110 text-[#090B0E] text-xs font-bold uppercase tracking-[0.16em] transition-all cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>{siteConfig.heroPrimaryCta}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => onReserveVehicle(vehicles[0])}
                  className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-lg border border-white/30 bg-[#090B0E]/65 backdrop-blur-md hover:border-[#C6A15B] text-white text-xs font-semibold uppercase tracking-[0.16em] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>{siteConfig.heroSecondaryCta}</span>
                </button>
              </motion.div>
            </div>

            {/* Editorial Hero Key Metrics Column */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, delay: 0.85, ease: [0.16, 1, 0.3, 1] }}
              style={{ borderColor: `${siteConfig.accentColor}73` }}
              className="lg:col-span-5 hidden sm:grid grid-cols-2 lg:grid-cols-1 gap-4 lg:text-right border-t lg:border-t-0 lg:border-r pt-4 lg:pt-0 lg:pr-5"
            >
              <div>
                <p className="font-display text-2xl text-white tabular-nums drop-shadow">
                  {siteConfig.heroMetricOneValue}
                </p>
                <p className="text-xs text-[#D4D4D4]">{siteConfig.heroMetricOneLabel}</p>
              </div>
              <div>
                <p
                  style={{ color: siteConfig.accentColor }}
                  className="font-display text-2xl tabular-nums drop-shadow"
                >
                  {siteConfig.heroMetricTwoValue}
                </p>
                <p className="text-xs text-[#D4D4D4]">{siteConfig.heroMetricTwoLabel}</p>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 2. ADVANCED CAR BOOKING PANEL */}
      <div className="relative z-20 -mt-14 max-w-7xl mx-auto w-full px-5 sm:px-8 pb-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.45, ease: [0.16, 1, 0.3, 1] }}
        >
          <BookingSearchPanel
            locations={locations}
            rentalTypes={rentalTypes}
            initialCriteria={searchCriteria}
            onSearch={handleSearchAndScroll}
            searching={searching}
            errorMessage={searchError}
          />
        </motion.div>
      </div>

      {/* MARQUE HERITAGE STRIP */}
      <div className="bg-[#090B0E] border-t border-b border-white/8 py-5">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 flex flex-wrap items-center justify-between gap-4">
          <span
            style={{ color: siteConfig.accentColor }}
            className="text-[11px] uppercase tracking-[0.24em]"
          >
            Authorized Flagship Marques
          </span>
          <div className="flex flex-wrap items-center gap-x-8 gap-y-2 text-xs sm:text-sm font-display tracking-[0.14em] text-[#A7A7A7]">
            {MARQUES.map((brand) => (
              <span key={brand} className="hover:text-white transition-colors">
                {brand}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* 3. OUR CAR FLEET SECTION */}
      <section ref={fleetRef} className="py-20 sm:py-24 bg-[#090B0E]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div>
              <p
                style={{ color: siteConfig.accentColor }}
                className="text-xs uppercase tracking-[0.24em] mb-2"
              >
                {siteConfig.fleetSectionKicker}
              </p>
              <AnimatedHeadline
                text={siteConfig.fleetSectionTitle}
                as="h2"
                accentColor={siteConfig.accentColor}
                animationConfig={anims?.fleetTitle}
                className="text-3xl sm:text-5xl font-semibold text-white"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#171A20] border border-white/10">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    style={
                      selectedCategory === cat
                        ? { backgroundColor: siteConfig.accentColor, color: '#090B0E' }
                        : undefined
                    }
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      selectedCategory === cat
                        ? 'font-semibold'
                        : 'text-[#A7A7A7] hover:text-white'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="flex items-center p-1 rounded-xl bg-[#171A20] border border-white/10">
                {(['PKR', 'USD'] as const).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => onCurrencyChange(code)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      currency === code
                        ? 'bg-white/12 text-white'
                        : 'text-[#A7A7A7] hover:text-white'
                    }`}
                  >
                    {code}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {searchResults !== null && (
            <div className="mb-8 p-4 rounded-xl bg-[#171A20] border border-[#C6A15B]/40 flex flex-wrap items-center justify-between gap-4">
              <div className="text-sm text-white">
                Showing{' '}
                <span
                  style={{ color: siteConfig.accentColor }}
                  className="font-semibold tabular-nums"
                >
                  {displayedItems.length}
                </span>{' '}
                verified available vehicles in{' '}
                <span className="font-medium">{searchCriteria.pickupLocation}</span> for{' '}
                <span className="font-medium">{searchCriteria.rentalType}</span> (
                <span className="tabular-nums">{searchCriteria.pickupDate}</span> to{' '}
                <span className="tabular-nums">{searchCriteria.returnDate}</span>).
                {excludedCount > 0 && (
                  <span className="text-[#A7A7A7] ml-2">
                    ({excludedCount} unavailable or reserved{' '}
                    {excludedCount === 1 ? 'vehicle' : 'vehicles'} hidden)
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={onClearSearch}
                style={{ color: siteConfig.accentColor }}
                className="text-xs uppercase tracking-[0.16em] hover:underline cursor-pointer"
              >
                Reset Filter
              </button>
            </div>
          )}

          {displayedItems.length === 0 ? (
            <div className="p-12 rounded-2xl bg-[#171A20] border border-white/10 text-center">
              <h3 className="font-display text-2xl text-white">
                No Vehicles Available for Selected Criteria
              </h3>
              <p className="text-sm text-[#A7A7A7] mt-2 max-w-lg mx-auto">
                All matching fleet units are reserved or stationed elsewhere for those dates. Adjust
                your rental type, city, or date window, or message our 24/7 dispatch desk.
              </p>
              <button
                type="button"
                onClick={onClearSearch}
                style={{ backgroundColor: siteConfig.accentColor }}
                className="mt-6 px-6 py-3 rounded-lg text-[#090B0E] text-xs font-bold uppercase tracking-[0.16em] cursor-pointer"
              >
                View Full Fleet
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {displayedItems.map(({ vehicle, pricing }) => (
                <VehicleCard
                  key={vehicle.id}
                  vehicle={vehicle}
                  currency={currency}
                  tripPricing={pricing}
                  onInspect={onInspectVehicle}
                  onReserve={onReserveVehicle}
                />
              ))}
            </div>
          )}

          <div className="mt-10 flex justify-center">
            <button
              type="button"
              onClick={() => onNavigate('fleet')}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-white/15 hover:border-[#C6A15B] text-xs font-semibold uppercase tracking-[0.18em] text-white transition-colors cursor-pointer"
            >
              <span>View Complete Collection ({vehicles.length} Vehicles)</span>
              <ArrowRight className="w-4 h-4" style={{ color: siteConfig.accentColor }} />
            </button>
          </div>
        </div>
      </section>

      {/* 4. LUXURY EXPERIENCE & CHAUFFEUR SERVICES */}
      <section className="py-20 sm:py-24 bg-[#111419] border-t border-white/8">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 grid grid-rows-2 gap-4">
            <div className="relative rounded-2xl overflow-hidden border border-white/10 min-h-[240px]">
              <img
                src={
                  siteConfig.experienceMainImage ||
                  '/src/assets/images/service_chauffeur_concierge_1796214914526.jpg'
                }
                alt={`${siteConfig.brandName} Executive Chauffeur`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090B0E]/75 via-transparent to-transparent" />
              <div className="absolute bottom-4 left-5">
                <p
                  style={{ color: siteConfig.accentColor }}
                  className="text-[11px] uppercase tracking-[0.2em]"
                >
                  Diplomatic Etiquette
                </p>
                <p className="font-display text-lg text-white">White-Glove Chauffeur Dispatch</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="relative rounded-2xl overflow-hidden border border-white/10 min-h-[170px]">
                <img
                  src={
                    siteConfig.experienceSecondaryImageOne ||
                    '/src/assets/images/fleet_bmw_7series_1796214913358.jpg'
                  }
                  alt="Executive Self-Drive Flagships"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090B0E]/80 via-transparent to-transparent" />
                <p className="absolute bottom-3 left-4 text-xs font-medium text-white">
                  Executive Sedans
                </p>
              </div>
              <div className="relative rounded-2xl overflow-hidden border border-white/10 min-h-[170px]">
                <img
                  src={
                    siteConfig.experienceSecondaryImageTwo ||
                    '/src/assets/images/fleet_g63_amg_1796215423327.jpg'
                  }
                  alt="VIP Protocol SUVs"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090B0E]/80 via-transparent to-transparent" />
                <p className="absolute bottom-3 left-4 text-xs font-medium text-white">
                  VIP &amp; Protocol SUVs
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 flex flex-col justify-center">
            <p
              style={{ color: siteConfig.accentColor }}
              className="text-xs uppercase tracking-[0.24em] mb-2"
            >
              {siteConfig.experienceKicker}
            </p>
            <AnimatedHeadline
              text={siteConfig.experienceTitle}
              as="h2"
              accentColor={siteConfig.accentColor}
              animationConfig={anims?.experienceTitle}
              className="text-3xl sm:text-4xl font-semibold text-white leading-tight"
            />
            <p className="text-sm sm:text-base text-[#A7A7A7] mt-4 leading-relaxed">
              {siteConfig.experienceDescription}
            </p>

            <div className="mt-7 space-y-5 border-t border-white/10 pt-6">
              {siteConfig.experiencePoints.map((pt, idx) => (
                <div key={`${pt.title}-${idx}`}>
                  <h3 className="text-base font-semibold text-white">{pt.title}</h3>
                  <p className="text-sm text-[#A7A7A7] mt-1">{pt.body}</p>
                </div>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('services')}
                style={{ backgroundColor: siteConfig.accentColor }}
                className="px-6 py-3 rounded-lg hover:brightness-110 text-[#090B0E] text-xs font-bold uppercase tracking-[0.16em] transition-all cursor-pointer"
              >
                Explore Services
              </button>
              <button
                type="button"
                onClick={() => onReserveVehicle(vehicles[0])}
                className="px-6 py-3 rounded-lg border border-white/15 hover:border-[#C6A15B] text-white text-xs font-semibold uppercase tracking-[0.16em] transition-colors cursor-pointer"
              >
                Request Chauffeur
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 5. POPULAR DESTINATIONS WITH REAL PHOTOGRAPHY */}
      <section className="py-20 sm:py-24 bg-[#090B0E] border-t border-white/8">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div>
              <p
                style={{ color: siteConfig.accentColor }}
                className="text-xs uppercase tracking-[0.24em] mb-2"
              >
                {siteConfig.destinationsKicker}
              </p>
              <AnimatedHeadline
                text={siteConfig.destinationsTitle}
                as="h2"
                accentColor={siteConfig.accentColor}
                animationConfig={anims?.destinationsTitle}
                className="text-3xl sm:text-4xl font-semibold text-white"
              />
            </div>
            <button
              type="button"
              onClick={() => onNavigate('locations')}
              style={{ color: siteConfig.accentColor }}
              className="text-xs uppercase tracking-[0.18em] hover:underline cursor-pointer"
            >
              View All Dispatch Hubs →
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {siteConfig.destinations.map((dest, idx) => (
              <button
                key={`${dest.city}-${idx}`}
                type="button"
                onClick={() => onSelectDestination(dest.city)}
                className="group text-left rounded-xl bg-[#171A20] border border-white/10 hover:border-[#C6A15B]/55 overflow-hidden transition-all duration-300 hover:-translate-y-0.5 cursor-pointer flex flex-col"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#090B0E]">
                  <img
                    src={dest.image}
                    alt={`${dest.city} Luxury Car Rental`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#171A20] via-black/20 to-transparent" />
                </div>

                <div className="p-5 flex-1 flex flex-col">
                  <div
                    style={{ color: siteConfig.accentColor }}
                    className="flex items-center justify-between text-[11px] uppercase tracking-[0.18em]"
                  >
                    <span>Dispatch Hub</span>
                    <MapPin className="w-3.5 h-3.5" />
                  </div>
                  <h3 className="font-display text-2xl text-white group-hover:text-[#C6A15B] transition-colors mt-1.5">
                    {dest.city}
                  </h3>
                  <p className="text-xs text-white/85 mt-1 font-medium">{dest.subtitle}</p>
                  <p className="text-xs text-[#A7A7A7] mt-2.5 leading-relaxed flex-1">
                    {dest.detail}
                  </p>
                  <span
                    style={{ color: siteConfig.accentColor }}
                    className="mt-4 inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.16em]"
                  >
                    Check {dest.city} Fleet <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 6. WHY CHOOSE US (EDITORIAL PHOTO + PILLARS) */}
      <section className="py-20 sm:py-24 bg-[#111419] border-t border-white/8">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-5 relative rounded-2xl overflow-hidden border border-white/10 min-h-[320px]">
            <img
              src={
                siteConfig.whyChooseImage ||
                '/src/assets/images/fleet_range_rover_1796214914192.jpg'
              }
              alt={`${siteConfig.brandName} Editorial Detail`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090B0E]/90 via-[#090B0E]/30 to-transparent" />
            <div className="absolute bottom-6 left-6 right-6">
              <p
                style={{ color: siteConfig.accentColor }}
                className="text-xs uppercase tracking-[0.22em]"
              >
                {siteConfig.whyChooseKicker}
              </p>
              <AnimatedHeadline
                text={siteConfig.whyChooseTitle}
                as="h2"
                accentColor={siteConfig.accentColor}
                animationConfig={anims?.whyChooseTitle}
                className="text-3xl sm:text-4xl font-semibold text-white mt-1"
              />
              <p className="text-xs sm:text-sm text-[#D0D0D0] mt-2 leading-relaxed">
                {siteConfig.whyChooseSubtext}
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
            {siteConfig.whyChoosePillars.map((item, idx) => {
              const Icon = PILLAR_ICONS[idx % PILLAR_ICONS.length];
              return (
                <div
                  key={`${item.index}-${idx}`}
                  className="p-6 rounded-xl bg-[#171A20] border border-white/10 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <span
                        style={{ color: siteConfig.accentColor }}
                        className="font-mono text-xs"
                      >
                        {item.index}
                      </span>
                      <Icon className="w-5 h-5" style={{ color: siteConfig.accentColor }} />
                    </div>
                    <h3 className="font-display text-xl text-white">{item.title}</h3>
                    <p className="text-sm text-[#A7A7A7] mt-2 leading-relaxed">{item.body}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. CUSTOMER REVIEWS */}
      <section className="py-20 sm:py-24 bg-[#090B0E] border-t border-white/8">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="max-w-2xl mb-12">
            <p
              style={{ color: siteConfig.accentColor }}
              className="text-xs uppercase tracking-[0.24em] mb-2"
            >
              {siteConfig.reviewsKicker}
            </p>
            <AnimatedHeadline
              text={siteConfig.reviewsTitle}
              as="h2"
              accentColor={siteConfig.accentColor}
              animationConfig={anims?.reviewsTitle}
              className="text-3xl sm:text-4xl font-semibold text-white"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {siteConfig.testimonials.map((t, idx) => (
              <blockquote
                key={`${t.name}-${idx}`}
                className="p-7 rounded-xl bg-[#171A20] border border-white/10 flex flex-col justify-between"
              >
                <div>
                  <div
                    className="flex items-center gap-1 mb-4"
                    style={{ color: siteConfig.accentColor }}
                    aria-label="5 out of 5 stars"
                  >
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className="w-3.5 h-3.5"
                        style={{
                          fill: siteConfig.accentColor,
                          color: siteConfig.accentColor,
                        }}
                      />
                    ))}
                  </div>
                  <p className="text-sm text-white/90 leading-relaxed">“{t.quote}”</p>
                </div>

                <footer className="mt-6 pt-4 border-t border-white/10">
                  <p className="font-medium text-white text-sm">{t.name}</p>
                  <p className="text-xs text-[#A7A7A7] mt-0.5">{t.role}</p>
                  <p
                    style={{ color: siteConfig.accentColor }}
                    className="text-[11px] mt-1"
                  >
                    {t.route}
                  </p>
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>

      {/* CUSTOM ROOMS & SUITES ADDED IN WEBSITE STUDIO */}
      {homeRooms.length > 0 && (
        <section className="py-20 sm:py-24 bg-[#111419] border-t border-white/8">
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <div className="max-w-2xl mb-12">
              <p
                style={{ color: siteConfig.accentColor }}
                className="text-xs uppercase tracking-[0.24em] mb-2"
              >
                {siteConfig.roomsSectionKicker}
              </p>
              <AnimatedHeadline
                text={siteConfig.roomsSectionTitle}
                as="h2"
                accentColor={siteConfig.accentColor}
                animationConfig={anims?.roomsTitle}
                className="text-3xl sm:text-4xl font-semibold text-white"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {homeRooms.map((room) => (
                <SmartMotionWrapper
                  key={room.id}
                  config={room.animation}
                  accentColor={siteConfig.accentColor}
                  className="rounded-2xl bg-[#171A20] border border-white/10 overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#090B0E]">
                      {room.videoUrl?.trim() ? (
                        <VideoEmbedPlayer
                          videoUrl={room.videoUrl}
                          posterImage={room.image}
                          title={room.title}
                        />
                      ) : (
                        <img
                          src={room.image || siteConfig.heroImage}
                          alt={room.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                    <div className="p-6">
                      {room.subtitle && (
                        <p
                          style={{ color: siteConfig.accentColor }}
                          className="text-[11px] uppercase tracking-[0.2em] mb-1.5"
                        >
                          {room.subtitle}
                        </p>
                      )}
                      <SmartAnimatedText
                        text={room.title}
                        as="h3"
                        accentColor={siteConfig.accentColor}
                        config={room.animation}
                        className="font-display text-2xl font-semibold text-white"
                      />
                      <p className="text-sm text-[#A7A7A7] mt-2.5 leading-relaxed">
                        {room.description}
                      </p>
                    </div>
                  </div>
                  {room.ctaLabel && (
                    <div className="px-6 pb-6">
                      {room.ctaAction === 'whatsapp' ? (
                        <a
                          href={`https://wa.me/${whatsappClean}?text=${encodeURIComponent(
                            `Hello ${siteConfig.brandName}, I am interested in ${room.title}.`
                          )}`}
                          target="_blank"
                          rel="noreferrer"
                          style={{ color: siteConfig.accentColor }}
                          className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] hover:underline"
                        >
                          <span>{room.ctaLabel}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            if (room.ctaAction === 'fleet') onNavigate('fleet');
                            else if (room.ctaAction === 'contact') onNavigate('contact');
                            else onReserveVehicle(vehicles[0]);
                          }}
                          style={{ color: siteConfig.accentColor }}
                          className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] hover:underline cursor-pointer"
                        >
                          <span>{room.ctaLabel}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </SmartMotionWrapper>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* VIDEO SHOWCASE ADDED IN WEBSITE STUDIO */}
      {showcaseVideos.length > 0 && (
        <section className="py-20 sm:py-24 bg-[#090B0E] border-t border-white/8">
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <div className="max-w-2xl mb-12">
              <p
                style={{ color: siteConfig.accentColor }}
                className="text-xs uppercase tracking-[0.24em] mb-2"
              >
                {siteConfig.videosSectionKicker}
              </p>
              <AnimatedHeadline
                text={siteConfig.videosSectionTitle}
                as="h2"
                accentColor={siteConfig.accentColor}
                animationConfig={anims?.videosTitle}
                className="text-3xl sm:text-4xl font-semibold text-white"
              />
            </div>

            <div
              className={`grid grid-cols-1 ${
                showcaseVideos.length > 1 ? 'md:grid-cols-2' : ''
              } gap-7`}
            >
              {showcaseVideos.map((vid) => (
                <div
                  key={vid.id}
                  className="rounded-2xl bg-[#171A20] border border-white/10 overflow-hidden"
                >
                  <div className="aspect-video w-full bg-[#090B0E]">
                    <VideoEmbedPlayer
                      videoUrl={vid.videoUrl}
                      posterImage={vid.posterImage}
                      title={vid.title}
                      autoplay={vid.autoplay}
                      muted={vid.muted}
                      loop={vid.loop}
                    />
                  </div>
                  {(vid.title || vid.caption) && (
                    <div className="p-5">
                      {vid.title && <h3 className="font-display text-xl text-white">{vid.title}</h3>}
                      {vid.caption && (
                        <p className="text-xs text-[#A7A7A7] mt-1.5 leading-relaxed">
                          {vid.caption}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 8. CONTACT US SECTION */}
      <section className="py-20 sm:py-24 bg-[#111419] border-t border-white/8">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5">
            <p
              style={{ color: siteConfig.accentColor }}
              className="text-xs uppercase tracking-[0.24em] mb-2"
            >
              {siteConfig.contactKicker}
            </p>
            <AnimatedHeadline
              text={siteConfig.contactTitle}
              as="h2"
              accentColor={siteConfig.accentColor}
              className="text-3xl sm:text-4xl font-semibold text-white"
            />
            <p className="text-sm text-[#A7A7A7] mt-4 leading-relaxed">
              {siteConfig.contactDescription}
            </p>

            <div className="mt-8 space-y-4 text-sm">
              <div className="flex items-center gap-3 text-white">
                <Phone className="w-4 h-4 shrink-0" style={{ color: siteConfig.accentColor }} />
                <span className="tabular-nums">{siteConfig.contactPhone} (24/7 Concierge)</span>
              </div>
              <div className="flex items-center gap-3 text-white">
                <Mail className="w-4 h-4 shrink-0" style={{ color: siteConfig.accentColor }} />
                <span>{siteConfig.contactEmail}</span>
              </div>
              <div className="flex items-center gap-3 text-[#A7A7A7]">
                <MapPin className="w-4 h-4 shrink-0" style={{ color: siteConfig.accentColor }} />
                <span>{siteConfig.headquartersAddress}</span>
              </div>
            </div>

            <a
              href={`https://wa.me/${whatsappClean}`}
              target="_blank"
              rel="noreferrer"
              style={{
                borderColor: `${siteConfig.accentColor}80`,
                color: siteConfig.accentColor,
              }}
              className="mt-7 inline-flex items-center gap-2.5 px-6 py-3 rounded-lg border hover:bg-[#C6A15B] hover:text-[#090B0E] text-xs font-semibold uppercase tracking-[0.16em] transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Chat on WhatsApp</span>
            </a>
          </div>

          <div className="lg:col-span-7">
            <form
              onSubmit={handleContactSubmit}
              className="p-6 sm:p-8 rounded-2xl bg-[#171A20] border border-white/10 space-y-4"
            >
              {contactSent ? (
                <div className="py-10 text-center space-y-3">
                  <CheckCircle2
                    className="w-10 h-10 mx-auto"
                    style={{ color: siteConfig.accentColor }}
                  />
                  <h3 className="font-display text-2xl text-white">Inquiry Received</h3>
                  <p className="text-sm text-[#A7A7A7]">
                    Our senior concierge officer will respond within 15 minutes.
                  </p>
                  <button
                    type="button"
                    onClick={() => setContactSent(false)}
                    style={{ color: siteConfig.accentColor }}
                    className="mt-2 text-xs uppercase tracking-[0.16em] hover:underline cursor-pointer"
                  >
                    Send Another Request
                  </button>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <input
                      type="text"
                      placeholder="Full Name *"
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      className="h-11 px-3.5 rounded-lg bg-[#090B0E] border border-white/12 text-sm text-white focus:border-[#C6A15B] focus:outline-none"
                      required
                    />
                    <input
                      type="email"
                      placeholder="Email Address *"
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      className="h-11 px-3.5 rounded-lg bg-[#090B0E] border border-white/12 text-sm text-white focus:border-[#C6A15B] focus:outline-none"
                      required
                    />
                    <input
                      type="tel"
                      placeholder="Phone / WhatsApp *"
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      className="h-11 px-3.5 rounded-lg bg-[#090B0E] border border-white/12 text-sm text-white focus:border-[#C6A15B] focus:outline-none"
                      required
                    />
                    <select
                      value={contactCity}
                      onChange={(e) => setContactCity(e.target.value)}
                      className="h-11 px-3.5 rounded-lg bg-[#090B0E] border border-white/12 text-sm text-white focus:border-[#C6A15B] focus:outline-none"
                    >
                      {locations.map((loc) => (
                        <option key={loc} value={loc}>
                          {loc}
                        </option>
                      ))}
                    </select>
                  </div>
                  <textarea
                    rows={4}
                    placeholder="Share your itinerary, preferred vehicle, or corporate fleet requirements *"
                    value={contactMessage}
                    onChange={(e) => setContactMessage(e.target.value)}
                    className="w-full p-3.5 rounded-lg bg-[#090B0E] border border-white/12 text-sm text-white focus:border-[#C6A15B] focus:outline-none resize-none"
                    required
                  />
                  {contactError && <p className="text-xs text-rose-400">{contactError}</p>}
                  <button
                    type="submit"
                    disabled={contactSending}
                    style={{ backgroundColor: siteConfig.accentColor }}
                    className="w-full sm:w-auto px-8 py-3.5 rounded-lg hover:brightness-110 text-[#090B0E] text-xs font-bold uppercase tracking-[0.16em] transition-all cursor-pointer"
                  >
                    {contactSending ? 'Dispatching Inquiry...' : 'Submit Concierge Request'}
                  </button>
                </>
              )}
            </form>
          </div>
        </div>
      </section>
    </div>
  );
};
