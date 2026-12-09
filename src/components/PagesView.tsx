import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Globe2,
  Mail,
  MapPin,
  Phone,
  Plane,
  ShieldCheck,
  Users,
} from 'lucide-react';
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

interface PagesViewProps {
  page: Exclude<PageId, 'home' | 'admin'>;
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
  onSelectDestination: (city: string) => void;
  onNavigate?: (page: PageId) => void;
}

const CATEGORIES: Array<VehicleCategory | 'All'> = [
  'All',
  'Luxury',
  'SUV',
  'Executive',
  'Chauffeur',
];

const SERVICE_ICONS = [Users, Plane, ShieldCheck, Globe2];

export const PagesView: React.FC<PagesViewProps> = ({
  page,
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
  onSelectDestination,
  onNavigate,
}) => {
  const anims = siteConfig.animations;
  const whatsappClean = siteConfig.whatsappNumber.replace(/[^\d]/g, '') || '923117518653';
  const [category, setCategory] = useState<VehicleCategory | 'All'>('All');
  const [contactForm, setContactForm] = useState({
    name: '',
    email: '',
    phone: '',
    city: 'Islamabad',
    subject: 'Private Fleet & Chauffeur Inquiry',
    message: '',
  });
  const [contactSent, setContactSent] = useState(false);
  const [contactError, setContactError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const handleInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactError(null);
    setSending(true);
    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(contactForm),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setContactError(data.error || 'Could not send message.');
        return;
      }
      setContactSent(true);
      setContactForm({
        name: '',
        email: '',
        phone: '',
        city: 'Islamabad',
        subject: 'Private Fleet & Chauffeur Inquiry',
        message: '',
      });
    } catch {
      setContactError('Network error while sending inquiry.');
    } finally {
      setSending(false);
    }
  };

  if (page === 'fleet') {
    const items =
      searchResults !== null
        ? searchResults.filter(
            (item) => category === 'All' || item.vehicle.category === category
          )
        : vehicles
            .filter((v) => v.status === 'available')
            .filter((v) => category === 'All' || v.category === category)
            .map((vehicle) => ({ vehicle, pricing: undefined }));

    return (
      <div className="pt-28 pb-24 max-w-7xl mx-auto px-5 sm:px-8">
        <p
          style={{ color: siteConfig.accentColor }}
          className="text-xs uppercase tracking-[0.26em] mb-2"
        >
          Live Fleet Availability
        </p>
        <AnimatedHeadline
          text={siteConfig.fleetSectionTitle || 'Our Luxury Fleet'}
          as="h1"
          triggerOnMount
          accentColor={siteConfig.accentColor}
          animationConfig={anims?.fleetTitle}
          className="text-4xl sm:text-5xl font-semibold text-white"
        />
        <p className="text-sm sm:text-base text-[#A7A7A7] mt-3 max-w-2xl">
          Browse our full collection of Mercedes-Benz, BMW, Range Rover, Audi, Lexus, and Toyota
          Land Cruiser flagships—each verified against live dispatch schedules.
        </p>

        <div className="mt-8">
          <BookingSearchPanel
            locations={locations}
            rentalTypes={rentalTypes}
            initialCriteria={searchCriteria}
            onSearch={onSearch}
            searching={searching}
            errorMessage={searchError}
          />
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#171A20] border border-white/10">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                style={
                  category === cat
                    ? { backgroundColor: siteConfig.accentColor, color: '#090B0E' }
                    : undefined
                }
                className={`px-4 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  category === cat ? 'font-semibold' : 'text-[#A7A7A7] hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            {searchResults !== null && (
              <button
                type="button"
                onClick={onClearSearch}
                style={{ color: siteConfig.accentColor }}
                className="text-xs uppercase tracking-[0.14em] hover:underline cursor-pointer"
              >
                Clear Availability Filter ({excludedCount} hidden)
              </button>
            )}
            <div className="flex items-center p-1 rounded-xl bg-[#171A20] border border-white/10">
              {(['PKR', 'USD'] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => onCurrencyChange(code)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                    currency === code ? 'bg-white/12 text-white' : 'text-[#A7A7A7]'
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {items.map(({ vehicle, pricing }) => (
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

        {items.length === 0 && (
          <div className="mt-8 p-12 rounded-2xl bg-[#171A20] border border-white/10 text-center">
            <h3 className="font-display text-2xl text-white">No Vehicles Match Current Filter</h3>
            <p className="text-sm text-[#A7A7A7] mt-2">
              Try changing your category, dates, or rental mode to see available fleet options.
            </p>
            <button
              type="button"
              onClick={() => {
                setCategory('All');
                onClearSearch();
              }}
              style={{ backgroundColor: siteConfig.accentColor }}
              className="mt-5 px-6 py-3 rounded-lg text-[#090B0E] text-xs font-bold uppercase tracking-[0.16em] cursor-pointer"
            >
              Show All Available Vehicles
            </button>
          </div>
        )}
      </div>
    );
  }

  if (page === 'services') {
    return (
      <div className="pt-28 pb-24 max-w-7xl mx-auto px-5 sm:px-8">
        <p
          style={{ color: siteConfig.accentColor }}
          className="text-xs uppercase tracking-[0.26em] mb-2"
        >
          Tailored Mobility Solutions
        </p>
        <AnimatedHeadline
          text="Chauffeur & Rental Services"
          as="h1"
          triggerOnMount
          accentColor={siteConfig.accentColor}
          animationConfig={anims?.experienceTitle}
          className="text-4xl sm:text-5xl font-semibold text-white"
        />
        <p className="text-sm sm:text-base text-[#A7A7A7] mt-4 max-w-2xl leading-relaxed">
          From single-day executive airport transfers to multi-month diplomatic retainers across
          Pakistan, every service is calibrated to international hospitality benchmarks.
        </p>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-6">
          {siteConfig.services.map((svc, idx) => {
            const Icon = SERVICE_ICONS[idx % SERVICE_ICONS.length];
            return (
              <div
                key={`${svc.title}-${idx}`}
                className="rounded-2xl bg-[#171A20] border border-white/10 overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#090B0E]">
                    <img
                      src={svc.image}
                      alt={svc.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#171A20] via-transparent to-transparent" />
                  </div>
                  <div className="p-8 pt-5">
                    <div className="flex items-center justify-between mb-3">
                      <span
                        style={{ color: siteConfig.accentColor }}
                        className="text-xs uppercase tracking-[0.2em]"
                      >
                        {svc.tag}
                      </span>
                      <Icon className="w-5 h-5" style={{ color: siteConfig.accentColor }} />
                    </div>
                    <h2 className="font-display text-2xl text-white">{svc.title}</h2>
                    <p className="text-sm text-[#A7A7A7] mt-3 leading-relaxed">{svc.desc}</p>
                    <ul className="mt-5 space-y-2 border-t border-white/10 pt-4">
                      {svc.points.map((pt, pIdx) => (
                        <li
                          key={`${pt}-${pIdx}`}
                          className="text-xs text-white/90 flex items-center gap-2"
                        >
                          <span
                            style={{ backgroundColor: siteConfig.accentColor }}
                            className="w-1 h-1 rounded-full shrink-0"
                          />
                          {pt}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="px-8 pb-8">
                  <button
                    type="button"
                    onClick={() => onReserveVehicle(vehicles[0])}
                    style={{ color: siteConfig.accentColor }}
                    className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] hover:underline cursor-pointer"
                  >
                    Reserve {svc.tag} <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {(siteConfig.customRooms || []).filter(
          (room) => room.placement === 'services' || room.placement === 'both'
        ).length > 0 && (
          <div className="mt-16 pt-12 border-t border-white/10">
            <p
              style={{ color: siteConfig.accentColor }}
              className="text-xs uppercase tracking-[0.26em] mb-2"
            >
              {siteConfig.roomsSectionKicker}
            </p>
            <AnimatedHeadline
              text={siteConfig.roomsSectionTitle}
              as="h2"
              accentColor={siteConfig.accentColor}
              animationConfig={anims?.roomsTitle}
              className="text-3xl sm:text-4xl font-semibold text-white mb-8"
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {(siteConfig.customRooms || [])
                .filter((room) => room.placement === 'services' || room.placement === 'both')
                .map((room) => (
                  <SmartMotionWrapper
                    key={room.id}
                    config={room.animation}
                    accentColor={siteConfig.accentColor}
                    className="rounded-2xl bg-[#171A20] border border-white/10 overflow-hidden flex flex-col justify-between"
                  >
                    <div>
                      <div className="aspect-[16/9] w-full overflow-hidden bg-[#090B0E]">
                        {room.videoUrl ? (
                          <VideoEmbedPlayer
                            videoUrl={room.videoUrl}
                            posterImage={room.image}
                            title={room.title}
                            autoplay={false}
                            muted
                            loop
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
                      <div className="p-7">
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
                      <div className="px-7 pb-7">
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
                              if (room.ctaAction === 'fleet' && onNavigate) onNavigate('fleet');
                              else if (room.ctaAction === 'contact' && onNavigate)
                                onNavigate('contact');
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
        )}
      </div>
    );
  }

  if (page === 'about') {
    return (
      <div className="pt-28 pb-24 max-w-7xl mx-auto px-5 sm:px-8">
        <p
          style={{ color: siteConfig.accentColor }}
          className="text-xs uppercase tracking-[0.26em] mb-2"
        >
          {siteConfig.aboutKicker}
        </p>
        <AnimatedHeadline
          text={siteConfig.aboutTitle}
          as="h1"
          triggerOnMount
          accentColor={siteConfig.accentColor}
          className="text-4xl sm:text-5xl font-semibold text-white"
        />

        <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 space-y-5 text-sm sm:text-base text-[#A7A7A7] leading-relaxed">
            <p className="text-white text-lg font-display leading-relaxed">{siteConfig.aboutLead}</p>
            <p>{siteConfig.aboutBodyOne}</p>
            <p>{siteConfig.aboutBodyTwo}</p>

            <div className="grid grid-cols-3 gap-4 pt-6 border-t border-white/10">
              {siteConfig.aboutStats.map((stat, idx) => (
                <div key={`${stat.label}-${idx}`}>
                  <p
                    style={{ color: siteConfig.accentColor }}
                    className="font-display text-3xl tabular-nums"
                  >
                    {stat.value}
                  </p>
                  <p className="text-xs text-[#A7A7A7] mt-1">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 rounded-2xl overflow-hidden border border-white/10 min-h-[340px]">
            <img
              src={
                siteConfig.aboutImage || '/src/assets/images/fleet_range_rover_1796214914192.jpg'
              }
              alt={`${siteConfig.brandName} Flagship Showcase`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </div>
    );
  }

  if (page === 'locations') {
    return (
      <div className="pt-28 pb-24 max-w-7xl mx-auto px-5 sm:px-8">
        <p
          style={{ color: siteConfig.accentColor }}
          className="text-xs uppercase tracking-[0.26em] mb-2"
        >
          Pakistan Network
        </p>
        <AnimatedHeadline
          text="Our Dispatch Locations"
          as="h1"
          triggerOnMount
          accentColor={siteConfig.accentColor}
          animationConfig={anims?.destinationsTitle}
          className="text-4xl sm:text-5xl font-semibold text-white"
        />
        <p className="text-sm sm:text-base text-[#A7A7A7] mt-4 max-w-2xl">
          Select any hub below to check live vehicle availability stationed in that city or arrange
          an intercity one-way drop-off.
        </p>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {siteConfig.branches.map((hub, idx) => (
            <div
              key={`${hub.city}-${idx}`}
              className="rounded-xl bg-[#171A20] border border-white/10 overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#090B0E]">
                  <img
                    src={hub.image}
                    alt={`${hub.city} Hub`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#171A20] via-transparent to-transparent" />
                </div>
                <div className="p-6 pt-4">
                  <div
                    style={{ color: siteConfig.accentColor }}
                    className="flex items-center justify-between mb-2"
                  >
                    <span className="text-xs uppercase tracking-[0.18em]">Regional Lounge</span>
                    <MapPin className="w-4 h-4" />
                  </div>
                  <h2 className="font-display text-2xl text-white">{hub.city}</h2>
                  <p className="text-sm text-[#A7A7A7] mt-2 leading-relaxed">{hub.address}</p>
                  <div className="mt-4 pt-4 border-t border-white/10 space-y-2 text-xs text-[#A7A7A7]">
                    <p className="flex items-center gap-2 text-white/90">
                      <Plane
                        className="w-3.5 h-3.5 shrink-0"
                        style={{ color: siteConfig.accentColor }}
                      />
                      {hub.airport}
                    </p>
                    <p className="flex items-center gap-2">
                      <Clock
                        className="w-3.5 h-3.5 shrink-0"
                        style={{ color: siteConfig.accentColor }}
                      />
                      {hub.hours}
                    </p>
                    <p className="flex items-center gap-2 tabular-nums">
                      <Phone
                        className="w-3.5 h-3.5 shrink-0"
                        style={{ color: siteConfig.accentColor }}
                      />
                      {hub.phone}
                    </p>
                  </div>
                </div>
              </div>

              {locations.includes(hub.city) && (
                <div className="px-6 pb-6">
                  <button
                    type="button"
                    onClick={() => onSelectDestination(hub.city)}
                    style={{
                      borderColor: `${siteConfig.accentColor}73`,
                      color: siteConfig.accentColor,
                    }}
                    className="w-full py-2.5 rounded-lg border text-xs font-semibold uppercase tracking-[0.14em] hover:bg-[#C6A15B] hover:text-[#090B0E] transition-colors cursor-pointer"
                  >
                    Check Fleet in {hub.city}
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Contact Page
  return (
    <div className="pt-28 pb-24 max-w-7xl mx-auto px-5 sm:px-8">
      <p
        style={{ color: siteConfig.accentColor }}
        className="text-xs uppercase tracking-[0.26em] mb-2"
      >
        {siteConfig.contactKicker}
      </p>
      <AnimatedHeadline
        text={`Contact ${siteConfig.brandName}`}
        as="h1"
        triggerOnMount
        accentColor={siteConfig.accentColor}
        className="text-4xl sm:text-5xl font-semibold text-white"
      />

      <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5 space-y-6">
          <p className="text-sm sm:text-base text-[#A7A7A7] leading-relaxed">
            {siteConfig.contactDescription}
          </p>

          <div className="p-6 rounded-xl bg-[#171A20] border border-white/10 space-y-4 text-sm">
            <div className="flex items-center gap-3 text-white">
              <Phone className="w-4 h-4 shrink-0" style={{ color: siteConfig.accentColor }} />
              <span className="tabular-nums">{siteConfig.contactPhone}</span>
            </div>
            <div className="flex items-center gap-3 text-white">
              <Mail className="w-4 h-4 shrink-0" style={{ color: siteConfig.accentColor }} />
              <span>{siteConfig.contactEmail}</span>
            </div>
            <div className="flex items-start gap-3 text-[#A7A7A7]">
              <MapPin
                className="w-4 h-4 mt-0.5 shrink-0"
                style={{ color: siteConfig.accentColor }}
              />
              <span>Headquarters: {siteConfig.headquartersAddress}</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <form
            onSubmit={handleInquiry}
            className="p-6 sm:p-8 rounded-2xl bg-[#171A20] border border-white/10 space-y-4"
          >
            {contactSent ? (
              <div className="py-10 text-center space-y-3">
                <CheckCircle2
                  className="w-10 h-10 mx-auto"
                  style={{ color: siteConfig.accentColor }}
                />
                <h2 className="font-display text-2xl text-white">Request Dispatched</h2>
                <p className="text-sm text-[#A7A7A7]">
                  Thank you. Your concierge request has been logged in our priority desk.
                </p>
                <button
                  type="button"
                  onClick={() => setContactSent(false)}
                  style={{ color: siteConfig.accentColor }}
                  className="text-xs uppercase tracking-[0.16em] hover:underline cursor-pointer"
                >
                  Submit Another Message
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <input
                    type="text"
                    placeholder="Full Name *"
                    value={contactForm.name}
                    onChange={(e) => setContactForm((p) => ({ ...p, name: e.target.value }))}
                    className="h-11 px-3.5 rounded-lg bg-[#090B0E] border border-white/12 text-sm text-white focus:border-[#C6A15B] focus:outline-none"
                    required
                  />
                  <input
                    type="email"
                    placeholder="Email Address *"
                    value={contactForm.email}
                    onChange={(e) => setContactForm((p) => ({ ...p, email: e.target.value }))}
                    className="h-11 px-3.5 rounded-lg bg-[#090B0E] border border-white/12 text-sm text-white focus:border-[#C6A15B] focus:outline-none"
                    required
                  />
                  <input
                    type="tel"
                    placeholder="Phone / WhatsApp *"
                    value={contactForm.phone}
                    onChange={(e) => setContactForm((p) => ({ ...p, phone: e.target.value }))}
                    className="h-11 px-3.5 rounded-lg bg-[#090B0E] border border-white/12 text-sm text-white focus:border-[#C6A15B] focus:outline-none"
                    required
                  />
                  <select
                    value={contactForm.city}
                    onChange={(e) => setContactForm((p) => ({ ...p, city: e.target.value }))}
                    className="h-11 px-3.5 rounded-lg bg-[#090B0E] border border-white/12 text-sm text-white focus:border-[#C6A15B] focus:outline-none"
                  >
                    {locations.map((loc) => (
                      <option key={loc} value={loc}>
                        {loc}
                      </option>
                    ))}
                  </select>
                </div>
                <input
                  type="text"
                  placeholder="Subject"
                  value={contactForm.subject}
                  onChange={(e) => setContactForm((p) => ({ ...p, subject: e.target.value }))}
                  className="w-full h-11 px-3.5 rounded-lg bg-[#090B0E] border border-white/12 text-sm text-white focus:border-[#C6A15B] focus:outline-none"
                />
                <textarea
                  rows={5}
                  placeholder="Tell us about your travel dates, preferred vehicles, or corporate retainer needs *"
                  value={contactForm.message}
                  onChange={(e) => setContactForm((p) => ({ ...p, message: e.target.value }))}
                  className="w-full p-3.5 rounded-lg bg-[#090B0E] border border-white/12 text-sm text-white focus:border-[#C6A15B] focus:outline-none resize-none"
                  required
                />
                {contactError && <p className="text-xs text-rose-400">{contactError}</p>}
                <button
                  type="submit"
                  disabled={sending}
                  style={{ backgroundColor: siteConfig.accentColor }}
                  className="px-8 py-3.5 rounded-lg hover:brightness-110 text-[#090B0E] text-xs font-bold uppercase tracking-[0.16em] transition-all cursor-pointer"
                >
                  {sending ? 'Sending...' : 'Send Concierge Inquiry'}
                </button>
              </>
            )}
          </form>
        </div>
      </div>
    </div>
  );
};
