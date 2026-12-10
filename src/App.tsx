import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { MessageCircle } from 'lucide-react';
import { AdminDashboard } from './components/AdminDashboard.tsx';
import { AuthPortalModal } from './components/AuthPortalModal.tsx';
import { BookingModal } from './components/BookingModal.tsx';
import { CinematicIntro } from './components/CinematicIntro.tsx';
import { Footer } from './components/Footer.tsx';
import { HomeSections } from './components/HomeSections.tsx';
import { Navbar, type PageId } from './components/Navbar.tsx';
import { PagesView } from './components/PagesView.tsx';
import { SmartMotionWrapper } from './components/SmartMotion.tsx';
import { VehicleDetailModal } from './components/VehicleDetailModal.tsx';
import { PAKISTAN_LOCATIONS, RENTAL_TYPES, SEED_VEHICLES } from './data/fleetSeed.ts';
import { DEFAULT_SITE_CONFIG, type SiteConfig } from './data/siteConfigDefault.ts';
import { auth, isVerifiedAdminUser, signOutFirebaseAdmin } from './firebase.ts';
import {
  fetchLiveSiteConfigFast,
  fetchLiveVehiclesFast,
  mergeSiteConfigWithDefaults,
  subscribeLiveSiteConfig,
  subscribeLiveVehicles,
} from './lib/firestoreSync.ts';
import { getOffsetDate } from './lib/format.ts';
import type {
  AvailableVehicleResult,
  Booking,
  CurrencyCode,
  CustomerUser,
  RentalType,
  SearchCriteria,
  Vehicle,
} from './types.ts';

export default function App() {
  // Show cinematic intro once per browsing session
  const [showIntro, setShowIntro] = useState<boolean>(() => {
    try {
      return !sessionStorage.getItem('royal_drive_intro_seen');
    } catch {
      return true;
    }
  });

  const handleIntroComplete = useCallback(() => {
    try {
      sessionStorage.setItem('royal_drive_intro_seen', '1');
    } catch {
      // Ignore storage access errors in restricted environments
    }
    setShowIntro(false);
  }, []);

  const [activePage, setActivePage] = useState<PageId>('home');
  const [currency, setCurrency] = useState<CurrencyCode>('PKR');

  const [siteConfig, setSiteConfig] = useState<SiteConfig>(() => {
    try {
      const cached = localStorage.getItem('royal_drive_site_config_v3');
      if (cached) {
        const parsed = JSON.parse(cached) as Partial<SiteConfig>;
        return mergeSiteConfigWithDefaults(parsed);
      }
    } catch {}
    return DEFAULT_SITE_CONFIG;
  });

  const [vehicles, setVehicles] = useState<Vehicle[]>(() => {
    try {
      const cached = localStorage.getItem('royal_drive_vehicles_v3');
      if (cached) {
        const parsed = JSON.parse(cached) as Vehicle[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return SEED_VEHICLES;
  });

  useEffect(() => {
    try {
      localStorage.setItem('royal_drive_site_config_v3', JSON.stringify(siteConfig));
    } catch {}
  }, [siteConfig]);

  useEffect(() => {
    try {
      localStorage.setItem('royal_drive_vehicles_v3', JSON.stringify(vehicles));
    } catch {}
  }, [vehicles]);

  const [locations, setLocations] = useState<string[]>(PAKISTAN_LOCATIONS);
  const [rentalTypes, setRentalTypes] = useState<RentalType[]>(RENTAL_TYPES);

  const [searchCriteria, setSearchCriteria] = useState<SearchCriteria>({
    pickupLocation: 'Islamabad',
    dropoffLocation: 'Islamabad',
    pickupDate: getOffsetDate(1),
    pickupTime: '10:00',
    returnDate: getOffsetDate(3),
    returnTime: '18:00',
    rentalType: 'With Driver',
    category: 'All',
  });

  const [searchResults, setSearchResults] = useState<AvailableVehicleResult[] | null>(null);
  const [excludedCount, setExcludedCount] = useState(0);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  // Modals
  const [inspectVehicle, setInspectVehicle] = useState<Vehicle | null>(null);
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [bookingTargetVehicle, setBookingTargetVehicle] = useState<Vehicle | null>(null);

  // Auth & Admin Tokens held strictly in React state memory
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<'account' | 'track' | 'admin'>('account');
  const [customerToken, setCustomerToken] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<CustomerUser | null>(null);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [firebaseAdminUser, setFirebaseAdminUser] = useState<User | null>(null);

  const cloudSiteLoadedRef = useRef(false);
  const cloudVehiclesLoadedRef = useRef(false);
  const hasCloudAdmin = isVerifiedAdminUser(firebaseAdminUser);
  const hasAdminSession = Boolean(adminToken || hasCloudAdmin);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseAdminUser(isVerifiedAdminUser(user) ? user : null);
    });
    return unsubscribe;
  }, []);

  const mergeSiteConfig = useCallback(
    (incoming?: Partial<SiteConfig>): SiteConfig => mergeSiteConfigWithDefaults(incoming),
    []
  );

  // Instant REST hydrate + live real-time Firestore listeners (never wait for Auth!)
  useEffect(() => {
    let active = true;

    const refreshFromCloudRest = () => {
      void fetchLiveSiteConfigFast().then((liveCfg) => {
        if (active && liveCfg) {
          cloudSiteLoadedRef.current = true;
          setSiteConfig(liveCfg);
        }
      });
      void fetchLiveVehiclesFast().then((liveVehicles) => {
        if (active && liveVehicles?.length) {
          cloudVehiclesLoadedRef.current = true;
          setVehicles(liveVehicles);
        }
      });
    };

    refreshFromCloudRest();

    const unsubSite = subscribeLiveSiteConfig((liveCfg) => {
      cloudSiteLoadedRef.current = true;
      setSiteConfig(mergeSiteConfigWithDefaults(liveCfg));
    });
    const unsubVehicles = subscribeLiveVehicles((liveVehicles) => {
      cloudVehiclesLoadedRef.current = true;
      setVehicles(liveVehicles);
    });

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        refreshFromCloudRest();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      active = false;
      unsubSite();
      unsubVehicles();
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  const loadPublicCatalog = useCallback(async () => {
    try {
      const [metaRes, fleetRes, siteRes] = await Promise.all([
        fetch('/api/meta', { cache: 'no-store' }),
        fetch('/api/vehicles', { cache: 'no-store' }),
        fetch('/api/site-config', { cache: 'no-store' }),
      ]);
      if (metaRes.ok) {
        const meta = (await metaRes.json()) as {
          locations?: string[];
          rentalTypes?: RentalType[];
        };
        if (meta.locations?.length) setLocations(meta.locations);
        if (meta.rentalTypes?.length) setRentalTypes(meta.rentalTypes);
      }
      if (fleetRes.ok && !cloudVehiclesLoadedRef.current) {
        const fleet = (await fleetRes.json()) as { vehicles?: Vehicle[] };
        if (fleet.vehicles && !cloudVehiclesLoadedRef.current) {
          setVehicles(fleet.vehicles);
        }
      }
      if (siteRes.ok && !cloudSiteLoadedRef.current) {
        const cfgData = (await siteRes.json()) as { siteConfig?: SiteConfig };
        if (cfgData.siteConfig && !cloudSiteLoadedRef.current) {
          setSiteConfig(mergeSiteConfig(cfgData.siteConfig));
        }
      }
    } catch {
      // Initial load retry handled seamlessly on interaction
    }
  }, [mergeSiteConfig]);

  useEffect(() => {
    loadPublicCatalog();
  }, [loadPublicCatalog]);

  useEffect(() => {
    document.title = `${siteConfig.brandName} — ${siteConfig.tagline}`;
    const customLogo =
      siteConfig.logoUrl && siteConfig.logoUrl !== '/src/assets/images/brand-logo.png'
        ? siteConfig.logoUrl
        : '/favicon.png';
    const iconLinks = document.querySelectorAll<HTMLLinkElement>('link[rel="icon"]');
    iconLinks.forEach((link) => {
      if (link.sizes.value === '32x32' && customLogo === '/favicon.png') {
        link.href = '/favicon-32x32.png';
      } else if (link.type !== 'image/x-icon' || customLogo !== '/favicon.png') {
        link.href = customLogo;
      } else {
        link.href = '/favicon.ico';
      }
    });
  }, [siteConfig.brandName, siteConfig.tagline, siteConfig.logoUrl]);

  const navigateTo = useCallback((page: PageId) => {
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSearch = useCallback(async (criteria: SearchCriteria) => {
    setSearchCriteria(criteria);
    setSearching(true);
    setSearchError(null);
    try {
      const params = new URLSearchParams({
        pickupLocation: criteria.pickupLocation,
        dropoffLocation: criteria.dropoffLocation,
        pickupDate: criteria.pickupDate,
        pickupTime: criteria.pickupTime,
        returnDate: criteria.returnDate,
        returnTime: criteria.returnTime,
        rentalType: criteria.rentalType,
        category: criteria.category || 'All',
      });
      const res = await fetch(`/api/vehicles/search?${params.toString()}`);
      const data = (await res.json()) as {
        available?: AvailableVehicleResult[];
        excludedCount?: number;
        error?: string;
      };
      if (!res.ok || !data.available) {
        setSearchError(data.error || 'Could not verify availability.');
        return;
      }
      setSearchResults(data.available);
      setExcludedCount(data.excludedCount || 0);
    } catch {
      setSearchError('Network error checking fleet availability.');
    } finally {
      setSearching(false);
    }
  }, []);

  const handleClearSearch = useCallback(() => {
    setSearchResults(null);
    setExcludedCount(0);
    setSearchError(null);
  }, []);

  const handleOpenBookingFor = useCallback((vehicle: Vehicle | null) => {
    setBookingTargetVehicle(vehicle);
    setBookingModalOpen(true);
  }, []);

  const handleSelectDestination = useCallback(
    (city: string) => {
      const nextCriteria: SearchCriteria = {
        ...searchCriteria,
        pickupLocation: city,
        dropoffLocation: city,
      };
      setActivePage('fleet');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      handleSearch(nextCriteria);
    },
    [searchCriteria, handleSearch]
  );

  const handleBookingCreated = useCallback(
    (_booking: Booking) => {
      if (searchResults !== null) {
        handleSearch(searchCriteria);
      }
      loadPublicCatalog();
    },
    [searchResults, searchCriteria, handleSearch, loadPublicCatalog]
  );

  const handleOpenAuth = useCallback(
    (tab: 'account' | 'track' | 'admin' = 'account') => {
      if (tab === 'admin' && hasAdminSession) {
        setActivePage('admin');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      setAuthModalTab(tab);
      setAuthModalOpen(true);
    },
    [hasAdminSession]
  );

  if (activePage === 'admin' && hasAdminSession) {
    return (
      <AdminDashboard
        adminToken={adminToken}
        initialSiteConfig={siteConfig}
        initialVehicles={vehicles}
        firebaseAdminUser={firebaseAdminUser}
        onCloudAdminChanged={setFirebaseAdminUser}
        currency={currency}
        locations={locations}
        rentalTypes={rentalTypes}
        onBackToStore={() => navigateTo('home')}
        onLogout={() => {
          setAdminToken(null);
          setFirebaseAdminUser(null);
          void signOutFirebaseAdmin().catch(() => {});
          navigateTo('home');
        }}
        onFleetChanged={loadPublicCatalog}
        onSiteConfigChanged={(nextCfg) => {
          setSiteConfig(mergeSiteConfig(nextCfg));
        }}
      />
    );
  }

  const whatsappClean = siteConfig.whatsappNumber.replace(/[^\d]/g, '') || '923001117692';

  return (
    <div className="min-h-screen bg-[#090B0E] text-white flex flex-col">
      {showIntro && siteConfig.showIntroAnimation && (
        <CinematicIntro
          brandName={siteConfig.brandName}
          tagline={siteConfig.tagline}
          logoUrl={siteConfig.logoUrl}
          accentColor={siteConfig.accentColor}
          logoAnimation={siteConfig.animations?.logo}
          onComplete={handleIntroComplete}
        />
      )}

      <Navbar
        activePage={activePage}
        siteConfig={siteConfig}
        onNavigate={navigateTo}
        onOpenBooking={() => handleOpenBookingFor(vehicles[0] || null)}
        onOpenAuth={handleOpenAuth}
        currentUser={currentUser}
        isAdmin={hasAdminSession}
      />

      <main className="flex-1">
        <SmartMotionWrapper
          config={siteConfig.animations?.page}
          accentColor={siteConfig.accentColor}
        >
        {activePage === 'home' ? (
          <HomeSections
            siteConfig={siteConfig}
            vehicles={vehicles}
            locations={locations}
            rentalTypes={rentalTypes}
            currency={currency}
            onCurrencyChange={setCurrency}
            searchCriteria={searchCriteria}
            searchResults={searchResults}
            excludedCount={excludedCount}
            searching={searching}
            searchError={searchError}
            onSearch={handleSearch}
            onClearSearch={handleClearSearch}
            onInspectVehicle={setInspectVehicle}
            onReserveVehicle={handleOpenBookingFor}
            onNavigate={navigateTo}
            onSelectDestination={handleSelectDestination}
          />
        ) : (
          <PagesView
            page={activePage === 'admin' ? 'fleet' : activePage}
            siteConfig={siteConfig}
            vehicles={vehicles}
            locations={locations}
            rentalTypes={rentalTypes}
            currency={currency}
            onCurrencyChange={setCurrency}
            searchCriteria={searchCriteria}
            searchResults={searchResults}
            excludedCount={excludedCount}
            searching={searching}
            searchError={searchError}
            onSearch={handleSearch}
            onClearSearch={handleClearSearch}
            onInspectVehicle={setInspectVehicle}
            onReserveVehicle={handleOpenBookingFor}
            onSelectDestination={handleSelectDestination}
            onNavigate={navigateTo}
          />
        )}
        </SmartMotionWrapper>
      </main>

      <Footer
        siteConfig={siteConfig}
        onNavigate={navigateTo}
        onOpenAdmin={() => handleOpenAuth('admin')}
        onOpenTrack={() => handleOpenAuth('track')}
      />

      <a
        href={`https://wa.me/${whatsappClean}?text=${encodeURIComponent(
          `Hello ${siteConfig.brandName} Concierge, I would like assistance booking a vehicle.`
        )}`}
        target="_blank"
        rel="noreferrer"
        aria-label="Chat with Concierge on WhatsApp"
        title="24/7 WhatsApp Concierge"
        style={{
          backgroundColor: siteConfig.accentColor,
          color: '#090B0E',
        }}
        className="fixed bottom-5 right-5 z-30 w-12 h-12 rounded-full shadow-2xl flex items-center justify-center hover:brightness-110 transition-transform hover:scale-105"
      >
        <MessageCircle className="w-5 h-5" />
      </a>

      <VehicleDetailModal
        vehicle={inspectVehicle}
        currency={currency}
        onClose={() => setInspectVehicle(null)}
        onReserve={(v) => handleOpenBookingFor(v)}
      />

      <BookingModal
        isOpen={bookingModalOpen}
        vehicles={vehicles}
        selectedVehicle={bookingTargetVehicle}
        locations={locations}
        initialCriteria={searchCriteria}
        currency={currency}
        currentUser={currentUser}
        authToken={customerToken}
        onClose={() => setBookingModalOpen(false)}
        onBookingCreated={handleBookingCreated}
      />

      <AuthPortalModal
        isOpen={authModalOpen}
        initialTab={authModalTab}
        currency={currency}
        currentUser={currentUser}
        authToken={customerToken}
        isAdmin={hasAdminSession}
        hasCloudAdmin={hasCloudAdmin}
        onClose={() => setAuthModalOpen(false)}
        onCustomerAuthenticated={(token, user) => {
          setCustomerToken(token);
          setCurrentUser(user);
        }}
        onCustomerLogout={() => {
          setCustomerToken(null);
          setCurrentUser(null);
        }}
        onAdminAuthenticated={(token) => setAdminToken(token)}
        onCloudAdminAuthenticated={(user) => setFirebaseAdminUser(user)}
        onOpenAdminDashboard={() => navigateTo('admin')}
      />
    </div>
  );
}
