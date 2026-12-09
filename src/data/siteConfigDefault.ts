export interface SiteDestination {
  city: string;
  subtitle: string;
  detail: string;
  image: string;
}

export interface SitePillar {
  index: string;
  title: string;
  body: string;
}

export interface SiteTestimonial {
  quote: string;
  name: string;
  role: string;
  route: string;
}

export interface SiteServiceItem {
  title: string;
  tag: string;
  image: string;
  desc: string;
  points: string[];
}

export interface SiteBranchHub {
  city: string;
  image: string;
  address: string;
  airport: string;
  hours: string;
  phone: string;
}

export type AnimationPreset =
  | 'none'
  | 'letter-wave'
  | 'gold-shimmer'
  | 'float-3d'
  | 'cinematic-zoom'
  | 'glow-pulse'
  | 'slide-sweep'
  | 'kinetic-tilt';

export type AnimationSpeed = 'slow' | 'normal' | 'fast';

export interface ElementAnimationConfig {
  preset: AnimationPreset;
  animationUrl: string;
  speed: AnimationSpeed;
  applyToLetters: boolean;
  stripSourceWords: boolean;
}

export type SiteAnimationTarget =
  | 'page'
  | 'logo'
  | 'heroKicker'
  | 'heroTitle'
  | 'heroDescription'
  | 'fleetTitle'
  | 'experienceTitle'
  | 'destinationsTitle'
  | 'whyChooseTitle'
  | 'reviewsTitle'
  | 'videosTitle'
  | 'roomsTitle';

export interface SiteCustomRoom {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  image: string;
  videoUrl: string;
  ctaLabel: string;
  ctaAction: 'booking' | 'fleet' | 'contact' | 'whatsapp';
  placement: 'home' | 'services' | 'both';
  animation: ElementAnimationConfig;
}

export interface SiteVideoItem {
  id: string;
  title: string;
  caption: string;
  videoUrl: string;
  posterImage: string;
  autoplay: boolean;
  muted: boolean;
  loop: boolean;
  placement: 'showcase' | 'hero';
}

export const DEFAULT_ELEMENT_ANIMATION: ElementAnimationConfig = {
  preset: 'none',
  animationUrl: '',
  speed: 'normal',
  applyToLetters: false,
  stripSourceWords: true,
};

export interface SiteConfig {
  brandName: string;
  tagline: string;
  logoUrl: string;
  showLogoText: boolean;
  accentColor: string;
  showIntroAnimation: boolean;
  whatsappNumber: string;
  contactPhone: string;
  contactEmail: string;
  headquartersAddress: string;
  footerSummary: string;

  heroKicker: string;
  heroTitle: string;
  heroDescription: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  heroImage: string;
  heroMetricOneValue: string;
  heroMetricOneLabel: string;
  heroMetricTwoValue: string;
  heroMetricTwoLabel: string;

  fleetSectionKicker: string;
  fleetSectionTitle: string;

  experienceKicker: string;
  experienceTitle: string;
  experienceDescription: string;
  experienceMainImage: string;
  experienceSecondaryImageOne: string;
  experienceSecondaryImageTwo: string;
  experiencePoints: Array<{ title: string; body: string }>;

  destinationsKicker: string;
  destinationsTitle: string;
  destinations: SiteDestination[];

  whyChooseKicker: string;
  whyChooseTitle: string;
  whyChooseSubtext: string;
  whyChooseImage: string;
  whyChoosePillars: SitePillar[];

  reviewsKicker: string;
  reviewsTitle: string;
  testimonials: SiteTestimonial[];

  contactKicker: string;
  contactTitle: string;
  contactDescription: string;

  aboutKicker: string;
  aboutTitle: string;
  aboutLead: string;
  aboutBodyOne: string;
  aboutBodyTwo: string;
  aboutImage: string;
  aboutStats: Array<{ value: string; label: string }>;

  services: SiteServiceItem[];
  branches: SiteBranchHub[];

  roomsSectionKicker: string;
  roomsSectionTitle: string;
  customRooms: SiteCustomRoom[];

  videosSectionKicker: string;
  videosSectionTitle: string;
  videos: SiteVideoItem[];

  animations: Record<SiteAnimationTarget, ElementAnimationConfig>;
}

export const STUDIO_IMAGE_OPTIONS: Array<{ label: string; url: string }> = [
  {
    label: 'Brand Logo (AK Car Rental)',
    url: '/src/assets/images/brand-logo.png',
  },
  {
    label: 'Mercedes-Benz S-Class Pavilion (Hero)',
    url: '/src/assets/images/hero_royal_mercedes_1796214912910.jpg',
  },
  {
    label: 'BMW 7 Series Showroom',
    url: '/src/assets/images/fleet_bmw_7series_1796214913358.jpg',
  },
  {
    label: 'Audi A8 L Studio',
    url: '/src/assets/images/fleet_audi_a8_1796214913914.jpg',
  },
  {
    label: 'Range Rover Autobiography',
    url: '/src/assets/images/fleet_range_rover_1796214914192.jpg',
  },
  {
    label: 'Toyota Land Cruiser 300 ZX',
    url: '/src/assets/images/fleet_land_cruiser_1796214913231.jpg',
  },
  {
    label: 'Lexus ES 300h Showroom',
    url: '/src/assets/images/fleet_lexus_es_1796215423089.jpg',
  },
  {
    label: 'Mercedes-AMG G63 Pavilion',
    url: '/src/assets/images/fleet_g63_amg_1796215423327.jpg',
  },
  {
    label: 'Chauffeur Concierge Arrival',
    url: '/src/assets/images/service_chauffeur_concierge_1796214914526.jpg',
  },
  {
    label: 'Islamabad Margalla Boulevard',
    url: '/src/assets/images/dest_islamabad_margalla_1796215424319.jpg',
  },
  {
    label: 'Lahore Royal Heritage',
    url: '/src/assets/images/dest_lahore_royal_1796215423979.jpg',
  },
  {
    label: 'Karachi Clifton Seafront',
    url: '/src/assets/images/dest_karachi_clifton_1796215425472.jpg',
  },
  {
    label: 'Toyota Fortuner Legender 2.8',
    url: '/src/assets/images/fleet_fortuner_legender_1796816437083.jpg',
  },
  {
    label: 'Honda Civic RS Turbo',
    url: '/src/assets/images/fleet_civic_rs_1796816437151.jpg',
  },
  {
    label: 'Toyota Corolla Altis Grande 1.8',
    url: '/src/assets/images/fleet_corolla_grande_1796816436445.jpg',
  },
  {
    label: 'Kia Sportage AWD',
    url: '/src/assets/images/fleet_kia_sportage_1796816437306.jpg',
  },
  {
    label: 'Toyota Yaris ATIV X',
    url: '/src/assets/images/fleet_toyota_yaris_1796816437632.jpg',
  },
  {
    label: 'Suzuki Alto VXL AGS',
    url: '/src/assets/images/fleet_suzuki_alto_1796816437549.jpg',
  },
  {
    label: 'Hunza & Northern Peaks',
    url: '/src/assets/images/dest_northern_hunza_1796215425086.jpg',
  },
];

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  brandName: 'AK CAR Rental Faisalabad',
  tagline: 'YOUR JOURNEY. OUR PRIORITY.',
  logoUrl: '/src/assets/images/brand-logo.png',
  showLogoText: true,
  accentColor: '#C6A15B',
  showIntroAnimation: true,
  whatsappNumber: '03117518653',
  contactPhone: '+923117518653',
  contactEmail: 'concierge@royaldrive.pk',
  headquartersAddress: 'Suite 14, Blue Area, Sector F-6, Islamabad, Pakistan',
  footerSummary:
    'Premier luxury car rental, self-drive flagships, and executive chauffeur dispatch across Islamabad, Lahore, Karachi, and northern Pakistan.',

  heroKicker: 'Pakistan & International Executive Mobility · Your Journey. Our Priority.',
  heroTitle: 'DRIVE IN STYLE. ARRIVE IN LUXURY.',
  heroDescription:
    'Experience premium car rentals with comfort, reliability and exceptional service.',
  heroPrimaryCta: 'Explore Our Fleet',
  heroSecondaryCta: 'Book Your Ride',
  heroImage: '/src/assets/images/hero_royal_mercedes_1796214912910.jpg',
  heroMetricOneValue: '7 Cities',
  heroMetricOneLabel: 'Islamabad · Lahore · Karachi · North',
  heroMetricTwoValue: '15 Min',
  heroMetricTwoLabel: 'Airport & Protocol Dispatch',

  fleetSectionKicker: 'Curated Automotive Collection',
  fleetSectionTitle: 'Our Fleet',

  experienceKicker: 'Bespoke Mobility Standard',
  experienceTitle: 'Luxury Experience & Chauffeur Services',
  experienceDescription:
    'Whether commanding a self-drive BMW 7 Series or stepping off an international flight into a waiting S-Class, every ROYAL DRIVE dispatch operates on diplomatic timekeeping, uniformed etiquette, and immaculate cabin preparation.',
  experienceMainImage: '/src/assets/images/service_chauffeur_concierge_1796214914526.jpg',
  experienceSecondaryImageOne: '/src/assets/images/fleet_bmw_7series_1796214913358.jpg',
  experienceSecondaryImageTwo: '/src/assets/images/fleet_g63_amg_1796215423327.jpg',
  experiencePoints: [
    {
      title: '01. Executive & Diplomatic Chauffeurs',
      body: 'Bilingual, security-vetted drivers trained in protocol convoys, route contingency, and discretion.',
    },
    {
      title: '02. Flight-Tracked Airport Transfers',
      body: 'Automated arrival monitoring at Islamabad (ISB), Lahore (LHE), and Karachi (KHI) with 60 minutes complimentary wait time.',
    },
    {
      title: '03. Curated Self-Drive Privilege',
      body: 'Seamless digital onboarding with Pakistani CNIC or international passport and driving permit.',
    },
  ],

  destinationsKicker: 'Across Pakistan',
  destinationsTitle: 'Popular Destinations',
  destinations: [
    {
      city: 'Islamabad',
      subtitle: 'Diplomatic Enclave & Margalla Foothills',
      detail:
        'ISB International Airport meet-and-greet with 15-minute tarmac protocol dispatch.',
      image: '/src/assets/images/dest_islamabad_margalla_1796215424319.jpg',
    },
    {
      city: 'Lahore',
      subtitle: 'Gulberg Boulevard & DHA Executive District',
      detail:
        'Flagship Mercedes-Benz & BMW 7 Series arrivals for corporate summits and weddings.',
      image: '/src/assets/images/dest_lahore_royal_1796215423979.jpg',
    },
    {
      city: 'Karachi',
      subtitle: 'Clifton Seafront & I.I. Chundrigar Hub',
      detail: '24/7 executive chauffeur precision from Jinnah International Airport.',
      image: '/src/assets/images/dest_karachi_clifton_1796215425472.jpg',
    },
    {
      city: 'Murree & Northern Areas',
      subtitle: 'Nathia Gali, Hunza & Alpine Passes',
      detail:
        'Land Cruiser 300 ZX and Range Rover Autobiography prepared for mountain elevation.',
      image: '/src/assets/images/dest_northern_hunza_1796215425086.jpg',
    },
  ],

  whyChooseKicker: 'The Royal Standard',
  whyChooseTitle: 'Why Choose Us',
  whyChooseSubtext:
    'Zero broker middlemen. Every vehicle is owned, maintained, and dispatched directly by ROYAL DRIVE.',
  whyChooseImage: '/src/assets/images/fleet_range_rover_1796214914192.jpg',
  whyChoosePillars: [
    {
      index: '01',
      title: 'Verified Fleet Integrity',
      body: 'Every vehicle undergoes a 42-point mechanical, tire, and cabin sterilization audit prior to handover.',
    },
    {
      index: '02',
      title: 'Zero Hidden Surprises',
      body: 'Server-locked tariffs in PKR and USD with clear chauffeur, airport, and intercity breakdowns upfront.',
    },
    {
      index: '03',
      title: 'International Guest Ready',
      body: 'Dedicated concierge support for overseas Pakistanis, diplomats, and international executives.',
    },
    {
      index: '04',
      title: 'Nationwide Command',
      body: 'Active dispatch hubs across Islamabad, Lahore, Karachi, and northern highland routes 24/7.',
    },
  ],

  reviewsKicker: 'Verified Client Impressions',
  reviewsTitle: 'Customer Reviews',
  testimonials: [
    {
      quote:
        'Our visiting European board required four identical obsidian sedans across Islamabad and Lahore for five days. Every chauffeur arrived 20 minutes early in immaculate attire.',
      name: 'Faisal Zaman Khan',
      role: 'Managing Partner, Frontier Capital Advisory',
      route: 'Islamabad — Lahore Corporate Roadshow',
    },
    {
      quote:
        'Flying into Islamabad from Dubai with family, having a Range Rover Autobiography waiting curbside with chilled refreshments turned a long journey into effortless comfort.',
      name: 'Dr. Ayesha Siddiqui',
      role: 'Consultant Surgeon, Dubai & London',
      route: 'ISB Airport Transfer to Nathia Gali',
    },
    {
      quote:
        'Transparent USD billing, verified passport onboarding, and a factory-fresh BMW 7 Series made ROYAL DRIVE our permanent mobility partner in Pakistan.',
      name: 'Henrik Lindqvist',
      role: 'Regional Director, Nordic Infrastructure Group',
      route: 'Karachi & Islamabad Executive Retainer',
    },
  ],

  contactKicker: '24/7 Private Desk',
  contactTitle: 'Contact Us',
  contactDescription:
    'Arrange multi-vehicle diplomatic convoys, corporate monthly retainers, wedding fleet processions, or private airport meet-and-greets across Pakistan.',

  aboutKicker: 'Our Heritage & Standards',
  aboutTitle: 'About ROYAL DRIVE',
  aboutLead:
    'Founded to bring European flagship fleet discipline to Pakistan’s executive and luxury travel landscape, ROYAL DRIVE operates on one principle: Your Journey. Our Priority.',
  aboutBodyOne:
    'Unlike conventional rental brokers, ROYAL DRIVE directly owns, maintains, and dispatches every vehicle in its collection. From obsidian Mercedes-Benz S-Class sedans to northern-ready Range Rover Autobiography SUVs, our vehicles never carry commercial decals and undergo dealer-grade diagnostics between every itinerary.',
  aboutBodyTwo:
    'We serve both domestic business leaders and international guests—including visiting diaspora families, diplomatic missions, and multinational executives—with transparent PKR and USD tariffs, digital passport verification, and 24/7 bilingual concierge support.',
  aboutImage: '/src/assets/images/fleet_range_rover_1796214914192.jpg',
  aboutStats: [
    { value: '7', label: 'Major Cities Covered' },
    { value: '24/7', label: 'Airport & Roadside Dispatch' },
    { value: '42-Pt', label: 'Pre-Trip Inspection' },
  ],

  services: [
    {
      title: 'Executive Chauffeur Service',
      tag: 'With Driver',
      image: '/src/assets/images/service_chauffeur_concierge_1796214914526.jpg',
      desc: 'Uniformed, security-cleared chauffeurs trained in VIP protocol, city route optimization, and discreet hospitality.',
      points: [
        'Complimentary in-cabin Wi-Fi & chilled water',
        '12-hour daily standby or point-to-point',
        'Bilingual English & Urdu communication',
      ],
    },
    {
      title: 'Airport VIP Meet & Greet',
      tag: 'Airport Transfer',
      image: '/src/assets/images/hero_royal_mercedes_1796214912910.jpg',
      desc: 'Seamless arrivals at Islamabad (ISB), Lahore (LHE), and Karachi (KHI) with real-time flight delay synchronization.',
      points: [
        'Name-board arrival terminal reception',
        '60 minutes complimentary waiting post-landing',
        'Luggage assistance & direct hotel/enclave transfer',
      ],
    },
    {
      title: 'Luxury Self-Drive Rentals',
      tag: 'Self Drive',
      image: '/src/assets/images/fleet_bmw_7series_1796214913358.jpg',
      desc: 'Take the wheel of our BMW 7 Series, Audi A8 L, Lexus ES, or Land Cruiser 300 ZX with full comprehensive insurance.',
      points: [
        'CNIC or International Driving Permit verified',
        'Doorstep delivery in Islamabad, Lahore & Karachi',
        '24/7 roadside replacement guarantee',
      ],
    },
    {
      title: 'Corporate & Diplomatic Retainers',
      tag: 'Monthly Rental',
      image: '/src/assets/images/fleet_lexus_es_1796215423089.jpg',
      desc: 'Dedicated long-term fleet leasing for embassies, multinational executives, and visiting delegations.',
      points: [
        'Priority replacement within 90 minutes',
        'Consolidated monthly corporate invoicing',
        'Customizable multi-city itinerary coverage',
      ],
    },
  ],

  branches: [
    {
      city: 'Islamabad',
      image: '/src/assets/images/dest_islamabad_margalla_1796215424319.jpg',
      address: 'Suite 14, Diplomatic & Corporate Plaza, Blue Area, Sector F-6',
      airport: 'Islamabad International Airport (ISB) — 25 min dispatch',
      hours: 'Open 24 Hours · 7 Days',
      phone: '+92 51 844 7692',
    },
    {
      city: 'Lahore',
      image: '/src/assets/images/dest_lahore_royal_1796215423979.jpg',
      address: '88-C Main Boulevard, Gulberg III, & DHA Phase 6 Lounge',
      airport: 'Allama Iqbal International Airport (LHE) — 18 min dispatch',
      hours: 'Open 24 Hours · 7 Days',
      phone: '+92 42 357 7692',
    },
    {
      city: 'Karachi',
      image: '/src/assets/images/dest_karachi_clifton_1796215425472.jpg',
      address: 'Ocean Tower Concierge Desk, Block 9 Clifton',
      airport: 'Jinnah International Airport (KHI) — 22 min dispatch',
      hours: 'Open 24 Hours · 7 Days',
      phone: '+92 21 358 7692',
    },
    {
      city: 'Murree & Northern Areas',
      image: '/src/assets/images/dest_northern_hunza_1796215425086.jpg',
      address: 'Alpine Protocol Staging Hub, Lower Topa & Nathia Gali Corridor',
      airport: 'Highland 4x4 Expedition Support (Hunza / Skardu / Swat)',
      hours: '06:00 – 23:00 Daily Dispatch',
      phone: '+92 300 111 7692',
    },
    {
      city: 'Rawalpindi',
      image: '/src/assets/images/fleet_audi_a8_1796214913914.jpg',
      address: 'Saddar Mall Road Executive Desk',
      airport: 'Joint Twin-City Dispatch with Islamabad Hub',
      hours: 'Open 24 Hours · 7 Days',
      phone: '+92 51 556 7692',
    },
    {
      city: 'Peshawar & Multan',
      image: '/src/assets/images/fleet_land_cruiser_1796214913231.jpg',
      address: 'University Road Peshawar · Bosan Road Multan',
      airport: 'Pre-booked Executive & Land Cruiser Fleet',
      hours: 'By Advance Reservation',
      phone: '+92 300 111 7692',
    },
  ],

  roomsSectionKicker: 'Curated Lounges & Spaces',
  roomsSectionTitle: 'Private Rooms & Executive Suites',
  customRooms: [],

  videosSectionKicker: 'Cinema Showcase',
  videosSectionTitle: 'Fleet in Motion',
  videos: [],

  animations: {
    page: { ...DEFAULT_ELEMENT_ANIMATION },
    logo: { ...DEFAULT_ELEMENT_ANIMATION },
    heroKicker: { ...DEFAULT_ELEMENT_ANIMATION },
    heroTitle: { ...DEFAULT_ELEMENT_ANIMATION, applyToLetters: false },
    heroDescription: { ...DEFAULT_ELEMENT_ANIMATION },
    fleetTitle: { ...DEFAULT_ELEMENT_ANIMATION },
    experienceTitle: { ...DEFAULT_ELEMENT_ANIMATION },
    destinationsTitle: { ...DEFAULT_ELEMENT_ANIMATION },
    whyChooseTitle: { ...DEFAULT_ELEMENT_ANIMATION },
    reviewsTitle: { ...DEFAULT_ELEMENT_ANIMATION },
    videosTitle: { ...DEFAULT_ELEMENT_ANIMATION },
    roomsTitle: { ...DEFAULT_ELEMENT_ANIMATION },
  },
};
