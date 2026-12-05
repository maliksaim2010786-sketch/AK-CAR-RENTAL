import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DEFAULT_SITE_CONFIG, type SiteConfig } from '../src/data/siteConfigDefault.ts';
import type {
  Booking,
  BookingStatus,
  CustomerUser,
  Inquiry,
  PriceBreakdown,
  RentalType,
  Vehicle,
} from '../src/types.ts';

export const PKR_PER_USD = 278;

export const PAKISTAN_LOCATIONS = [
  'Islamabad',
  'Lahore',
  'Karachi',
  'Rawalpindi',
  'Murree & Northern Areas',
  'Peshawar',
  'Multan',
];

export const RENTAL_TYPES: RentalType[] = [
  'Self Drive',
  'With Driver',
  'Airport Transfer',
  'Daily Rental',
  'Monthly Rental',
];

interface StoredCustomer extends CustomerUser {
  passwordHash: string;
}

interface DatabaseSchema {
  vehicles: Vehicle[];
  bookings: Booking[];
  inquiries: Inquiry[];
  customers: StoredCustomer[];
  adminPasswordHash: string | null;
  sessionSecret?: string;
  siteConfig: SiteConfig;
}

const IS_VERCEL = Boolean(process.env.VERCEL);
const DEFAULT_DATA_DIR = IS_VERCEL
  ? path.join(os.tmpdir(), 'royal-drive-data')
  : path.resolve(process.cwd(), 'data');
let activeDataDir = DEFAULT_DATA_DIR;
let activeDataFile = path.join(activeDataDir, 'royal-drive-db.json');

function toISO(dateStr: string, timeStr: string): string {
  const safeTime = /^\d{2}:\d{2}$/.test(timeStr) ? timeStr : '10:00';
  return `${dateStr}T${safeTime}:00`;
}

function addDaysFormatted(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

const SEED_VEHICLES: Vehicle[] = [
  {
    id: 'veh-mercedes-s580',
    name: 'Mercedes-Benz S-Class S580',
    brand: 'Mercedes-Benz',
    modelYear: 2025,
    category: 'Luxury',
    image: '/src/assets/images/hero_royal_mercedes_1796214912910.jpg',
    dailyRatePkr: 145000,
    monthlyRatePkr: 2950000,
    chauffeurFeePerDayPkr: 15000,
    transmission: '9G-Tronic Automatic',
    fuelType: 'V8 Mild Hybrid',
    seats: 4,
    engine: '4.0L Bi-Turbo V8',
    horsepower: '496 hp',
    luggage: 3,
    color: 'Obsidian Black Metallic',
    description:
      'Flagship diplomatic and executive limousine featuring Nappa leather rear executive lounges, Burmester 4D surround acoustics, and active air-suspension.',
    features: [
      'Executive Rear Lounge',
      'Burmester 4D Audio',
      'AIRMATIC Suspension',
      'Ambient Gold Lighting',
      'Privacy Glass',
    ],
    locations: ['Islamabad', 'Lahore', 'Karachi', 'Rawalpindi'],
    rentalTypes: ['With Driver', 'Airport Transfer', 'Daily Rental', 'Monthly Rental'],
    status: 'available',
    featured: true,
  },
  {
    id: 'veh-bmw-740i',
    name: 'BMW 7 Series 740i M Sport',
    brand: 'BMW',
    modelYear: 2025,
    category: 'Luxury',
    image: '/src/assets/images/fleet_bmw_7series_1796214913358.jpg',
    dailyRatePkr: 135000,
    monthlyRatePkr: 2750000,
    chauffeurFeePerDayPkr: 15000,
    transmission: '8-Speed Steptronic',
    fuelType: 'TwinPower Hybrid',
    seats: 4,
    engine: '3.0L Inline-6 Turbo',
    horsepower: '375 hp',
    luggage: 3,
    color: 'Black Sapphire',
    description:
      'Architectural presence meets Whisper-Quiet cabin engineering with Sky Lounge panoramic glass roof and Bowers & Wilkins Diamond audio.',
    features: [
      'Sky Lounge Panoramic Roof',
      'Executive Lounge Seating',
      'Bowers & Wilkins Audio',
      'Adaptive Air Suspension',
      'Crystal Headlamps',
    ],
    locations: ['Islamabad', 'Lahore', 'Karachi'],
    rentalTypes: ['Self Drive', 'With Driver', 'Airport Transfer', 'Daily Rental', 'Monthly Rental'],
    status: 'available',
    featured: true,
  },
  {
    id: 'veh-audi-a8l',
    name: 'Audi A8 L Quattro',
    brand: 'Audi',
    modelYear: 2024,
    category: 'Luxury',
    image: '/src/assets/images/fleet_audi_a8_1796214913914.jpg',
    dailyRatePkr: 120000,
    monthlyRatePkr: 2450000,
    chauffeurFeePerDayPkr: 12000,
    transmission: '8-Speed Tiptronic',
    fuelType: 'TFSI Mild Hybrid',
    seats: 5,
    engine: '3.0L V6 Turbo',
    horsepower: '335 hp',
    luggage: 3,
    color: 'Daytona Grey Metallic',
    description:
      'Long-wheelbase German precision with Quattro all-wheel poise, predictive active suspension, and rear matrix LED reading illumination.',
    features: [
      'Quattro All-Wheel Drive',
      'Valcona Leather Cabin',
      'Rear Footrest Massage',
      '4-Zone Climate Control',
      'Bang & Olufsen 3D',
    ],
    locations: ['Islamabad', 'Lahore', 'Karachi', 'Rawalpindi'],
    rentalTypes: ['Self Drive', 'With Driver', 'Airport Transfer', 'Daily Rental', 'Monthly Rental'],
    status: 'available',
    featured: true,
  },
  {
    id: 'veh-range-rover',
    name: 'Range Rover Autobiography',
    brand: 'Land Rover',
    modelYear: 2025,
    category: 'SUV',
    image: '/src/assets/images/fleet_range_rover_1796214914192.jpg',
    dailyRatePkr: 165000,
    monthlyRatePkr: 3400000,
    chauffeurFeePerDayPkr: 16000,
    transmission: '8-Speed AWD Automatic',
    fuelType: 'Twin-Turbo Hybrid',
    seats: 5,
    engine: '4.4L Twin-Turbo V8',
    horsepower: '523 hp',
    luggage: 4,
    color: 'Santorini Black',
    description:
      'Commanding British luxury engineered equally for Islamabad Diplomatic Enclave arrivals and serene mountain climbs toward Nathia Gali.',
    features: [
      'Terrain Response 2',
      'Meridian Signature Sound',
      'Semi-Aniline Leather',
      'Active Noise Cancellation',
      'All-Wheel Steering',
    ],
    locations: ['Islamabad', 'Lahore', 'Karachi', 'Murree & Northern Areas'],
    rentalTypes: ['With Driver', 'Airport Transfer', 'Daily Rental', 'Monthly Rental'],
    status: 'available',
    featured: true,
  },
  {
    id: 'veh-land-cruiser-zx',
    name: 'Toyota Land Cruiser 300 ZX',
    brand: 'Toyota',
    modelYear: 2025,
    category: 'SUV',
    image: '/src/assets/images/fleet_land_cruiser_1796214913231.jpg',
    dailyRatePkr: 95000,
    monthlyRatePkr: 1950000,
    chauffeurFeePerDayPkr: 10000,
    transmission: '10-Speed Direct Shift',
    fuelType: 'Twin-Turbo Petrol',
    seats: 7,
    engine: '3.5L V6 Twin-Turbo',
    horsepower: '409 hp',
    luggage: 5,
    color: 'Attitude Black Mica',
    description:
      'Pakistan’s definitive expedition and protocol SUV. Effortless across motorway corridors, northern passes, and high-profile convoys.',
    features: [
      'Multi-Terrain Select',
      'JBL 14-Speaker Audio',
      'Cool Box Console',
      'Ventilated Leather Seats',
      '360° Terrain Monitor',
    ],
    locations: [
      'Islamabad',
      'Lahore',
      'Karachi',
      'Rawalpindi',
      'Murree & Northern Areas',
      'Peshawar',
      'Multan',
    ],
    rentalTypes: ['Self Drive', 'With Driver', 'Airport Transfer', 'Daily Rental', 'Monthly Rental'],
    status: 'available',
    featured: true,
  },
  {
    id: 'veh-lexus-es300h',
    name: 'Lexus ES 300h Takumi',
    brand: 'Lexus',
    modelYear: 2024,
    category: 'Executive',
    image: '/src/assets/images/fleet_lexus_es_1796215423089.jpg',
    dailyRatePkr: 58000,
    monthlyRatePkr: 1250000,
    chauffeurFeePerDayPkr: 8500,
    transmission: 'e-CVT Seamless',
    fuelType: 'Self-Charging Hybrid',
    seats: 5,
    engine: '2.5L Atkinson Hybrid',
    horsepower: '215 hp',
    luggage: 3,
    color: 'Graphite Black',
    description:
      'Refined Japanese craftsmanship delivering silent hybrid efficiency for corporate roadshows, airport transfers, and daily executive commutes.',
    features: [
      'Mark Levinson Audio',
      'Shimamoku Wood Trim',
      'Acoustic Laminated Glass',
      'Lexus Safety System+',
      'Rear Sunshade',
    ],
    locations: ['Islamabad', 'Lahore', 'Karachi', 'Rawalpindi', 'Multan'],
    rentalTypes: ['Self Drive', 'With Driver', 'Airport Transfer', 'Daily Rental', 'Monthly Rental'],
    status: 'available',
    featured: false,
  },
  {
    id: 'veh-mercedes-g63',
    name: 'Mercedes-AMG G63',
    brand: 'Mercedes-AMG',
    modelYear: 2024,
    category: 'SUV',
    image: '/src/assets/images/fleet_g63_amg_1796215423327.jpg',
    dailyRatePkr: 195000,
    monthlyRatePkr: 4100000,
    chauffeurFeePerDayPkr: 18000,
    transmission: 'AMG SPEEDSHIFT TCT 9G',
    fuelType: 'Bi-Turbo Petrol',
    seats: 5,
    engine: '4.0L Handcrafted AMG V8',
    horsepower: '577 hp',
    luggage: 4,
    color: 'Obsidian Matte Black',
    description:
      'Iconic handcrafted AMG powerhouse tailored for grand wedding entrances, VIP protocol escorts, and statement arrivals across major cities.',
    features: [
      'Handcrafted AMG V8',
      'Designo Diamond Stitch',
      'Three Differential Locks',
      'AMG Ride Control',
      'Side-Exit Performance Exhaust',
    ],
    locations: ['Islamabad', 'Lahore', 'Karachi'],
    rentalTypes: ['With Driver', 'Daily Rental'],
    status: 'available',
    featured: false,
  },
  {
    id: 'veh-vclass-lounge',
    name: 'Mercedes-Benz V-Class Executive',
    brand: 'Mercedes-Benz',
    modelYear: 2024,
    category: 'Chauffeur',
    image: '/src/assets/images/service_chauffeur_concierge_1796214914526.jpg',
    dailyRatePkr: 105000,
    monthlyRatePkr: 2150000,
    chauffeurFeePerDayPkr: 12000,
    transmission: '9G-Tronic Automatic',
    fuelType: 'Turbo Diesel',
    seats: 6,
    engine: '2.0L Turbo',
    horsepower: '237 hp',
    luggage: 6,
    color: 'Obsidian Black',
    description:
      'Bespoke mobile boardroom and airport lounge featuring captain chairs, conference seating, onboard Wi-Fi, and dedicated uniformed chauffeur.',
    features: [
      'Captain Lounge Seating',
      'Conference Folding Table',
      'Onboard High-Speed Wi-Fi',
      'Electric Sliding Doors',
      'Chilled Refreshment Console',
    ],
    locations: ['Islamabad', 'Lahore', 'Karachi', 'Rawalpindi'],
    rentalTypes: ['With Driver', 'Airport Transfer', 'Daily Rental', 'Monthly Rental'],
    status: 'available',
    featured: false,
  },
];

function createSeedBookings(): Booking[] {
  const d1Start = addDaysFormatted(2);
  const d1End = addDaysFormatted(4);
  const d2Start = addDaysFormatted(5);
  const d2End = addDaysFormatted(7);

  return [
    {
      id: 'bk-seed-101',
      reference: 'RD-2026-1041',
      vehicleId: 'veh-audi-a8l',
      vehicleName: 'Audi A8 L Quattro',
      vehicleCategory: 'Luxury',
      customerName: 'Tariq Mahmood Qureshi',
      customerEmail: 'tariq.qureshi@corp-example.pk',
      customerPhone: '+92 300 8451120',
      customerIdNumber: '61101-4829103-1',
      isInternational: false,
      pickupLocation: 'Islamabad',
      dropoffLocation: 'Islamabad',
      pickupDate: d1Start,
      pickupTime: '09:00',
      returnDate: d1End,
      returnTime: '18:00',
      pickupISO: toISO(d1Start, '09:00'),
      returnISO: toISO(d1End, '18:00'),
      rentalType: 'With Driver',
      specialRequests: 'Diplomatic Enclave protocol pass required.',
      assignedChauffeur: 'Kamran Haider (+92 321 5509182)',
      pricing: {
        days: 2,
        baseRatePkr: 240000,
        chauffeurFeePkr: 24000,
        intercityFeePkr: 0,
        airportFeePkr: 0,
        discountPkr: 0,
        totalPkr: 264000,
        totalUsd: Math.round(264000 / PKR_PER_USD),
      },
      status: 'confirmed',
      createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    },
    {
      id: 'bk-seed-102',
      reference: 'RD-2026-1042',
      vehicleId: 'veh-range-rover',
      vehicleName: 'Range Rover Autobiography',
      vehicleCategory: 'SUV',
      customerName: 'Zainab Al-Mansoor',
      customerEmail: 'zainab.mansoor@global-example.ae',
      customerPhone: '+971 50 384 9912',
      customerIdNumber: 'AE-9048217',
      isInternational: true,
      pickupLocation: 'Islamabad',
      dropoffLocation: 'Murree & Northern Areas',
      pickupDate: d2Start,
      pickupTime: '11:00',
      returnDate: d2End,
      returnTime: '19:00',
      pickupISO: toISO(d2Start, '11:00'),
      returnISO: toISO(d2End, '19:00'),
      rentalType: 'Airport Transfer',
      flightNumber: 'EK 614',
      specialRequests: 'VIP Meet & Greet at Islamabad International Airport.',
      assignedChauffeur: 'Bilal Raza (+92 301 8894120)',
      pricing: {
        days: 2,
        baseRatePkr: 330000,
        chauffeurFeePkr: 32000,
        intercityFeePkr: 28000,
        airportFeePkr: 8000,
        discountPkr: 0,
        totalPkr: 398000,
        totalUsd: Math.round(398000 / PKR_PER_USD),
      },
      status: 'confirmed',
      createdAt: new Date(Date.now() - 86400000).toISOString(),
    },
  ];
}

const SEED_INQUIRIES: Inquiry[] = [
  {
    id: 'inq-seed-1',
    name: 'Hamza Sheikh',
    email: 'hamza.sheikh@enterprise.pk',
    phone: '+92 321 4401928',
    city: 'Lahore',
    subject: 'Corporate Monthly Retainer (3 Sedans)',
    message:
      'Requesting a 3-month corporate chauffeur fleet proposal for visiting board directors in Gulberg & DHA Phase 6.',
    status: 'new',
    createdAt: new Date(Date.now() - 3600000 * 5).toISOString(),
  },
];

function createInitialDb(): DatabaseSchema {
  return {
    vehicles: SEED_VEHICLES,
    bookings: createSeedBookings(),
    inquiries: SEED_INQUIRIES,
    customers: [],
    adminPasswordHash: null,
    sessionSecret: crypto.randomBytes(32).toString('hex'),
    siteConfig: DEFAULT_SITE_CONFIG,
  };
}

function writeDbFile(filePath: string, data: DatabaseSchema): void {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const tempPath = `${filePath}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tempPath, filePath);
}

function ensureDatabase(): DatabaseSchema {
  try {
    if (!fs.existsSync(activeDataDir)) {
      fs.mkdirSync(activeDataDir, { recursive: true });
    }
    if (!fs.existsSync(activeDataFile)) {
      const initial = createInitialDb();
      writeDbFile(activeDataFile, initial);
      return initial;
    }
    const raw = fs.readFileSync(activeDataFile, 'utf-8');
    const parsed = JSON.parse(raw) as DatabaseSchema;
    let mutated = false;
    parsed.vehicles = parsed.vehicles.map((v) => {
      if (v.image === 'svg:lexus-es') {
        mutated = true;
        return { ...v, image: '/src/assets/images/fleet_lexus_es_1796215423089.jpg' };
      }
      if (v.image === 'svg:g63-amg') {
        mutated = true;
        return { ...v, image: '/src/assets/images/fleet_g63_amg_1796215423327.jpg' };
      }
      return v;
    });
    if (!parsed.siteConfig) {
      parsed.siteConfig = DEFAULT_SITE_CONFIG;
      mutated = true;
    } else {
      parsed.siteConfig = { ...DEFAULT_SITE_CONFIG, ...parsed.siteConfig };
    }
    if (!parsed.sessionSecret) {
      parsed.sessionSecret = crypto.randomBytes(32).toString('hex');
      mutated = true;
    }
    if (mutated) {
      writeDbFile(activeDataFile, parsed);
    }
    return parsed;
  } catch {
    activeDataDir = path.join(os.tmpdir(), 'royal-drive-data');
    activeDataFile = path.join(activeDataDir, 'royal-drive-db.json');
    try {
      if (fs.existsSync(activeDataFile)) {
        const raw = fs.readFileSync(activeDataFile, 'utf-8');
        const parsed = JSON.parse(raw) as DatabaseSchema;
        return {
          ...createInitialDb(),
          ...parsed,
          siteConfig: { ...DEFAULT_SITE_CONFIG, ...(parsed.siteConfig || {}) },
        };
      }
      const initial = createInitialDb();
      writeDbFile(activeDataFile, initial);
      return initial;
    } catch {
      return createInitialDb();
    }
  }
}

let dbCache: DatabaseSchema = ensureDatabase();

function saveDb(): void {
  try {
    writeDbFile(activeDataFile, dbCache);
  } catch {
    activeDataDir = path.join(os.tmpdir(), 'royal-drive-data');
    activeDataFile = path.join(activeDataDir, 'royal-drive-db.json');
    try {
      writeDbFile(activeDataFile, dbCache);
    } catch {
      // Keep in-memory state if filesystem is completely read-only
    }
  }
}

export function getSessionSecret(): string {
  const envSecret = process.env.SESSION_SECRET?.trim();
  if (envSecret) return envSecret;
  if (!dbCache.sessionSecret) {
    dbCache.sessionSecret = crypto.randomBytes(32).toString('hex');
    saveDb();
  }
  return dbCache.sessionSecret;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, originalHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const original = Buffer.from(originalHex, 'hex');
  if (derived.length !== original.length) return false;
  return crypto.timingSafeEqual(derived, original);
}

export function calculateBookingPrice(params: {
  vehicle: Vehicle;
  pickupDate: string;
  pickupTime: string;
  returnDate: string;
  returnTime: string;
  pickupLocation: string;
  dropoffLocation: string;
  rentalType: RentalType;
}): PriceBreakdown {
  const startMs = Date.parse(toISO(params.pickupDate, params.pickupTime));
  const endMs = Date.parse(toISO(params.returnDate, params.returnTime));
  const rawHours = Math.max(1, (endMs - startMs) / (1000 * 60 * 60));
  const days = params.rentalType === 'Monthly Rental' ? Math.max(30, Math.ceil(rawHours / 24)) : Math.max(1, Math.ceil(rawHours / 24));

  let baseRatePkr = 0;
  let discountPkr = 0;

  if (params.rentalType === 'Monthly Rental' || days >= 28) {
    const months = Math.max(1, Math.ceil(days / 30));
    baseRatePkr = params.vehicle.monthlyRatePkr * months;
  } else {
    baseRatePkr = params.vehicle.dailyRatePkr * days;
    if (days >= 7) {
      discountPkr = Math.round(baseRatePkr * 0.12);
    } else if (days >= 3) {
      discountPkr = Math.round(baseRatePkr * 0.05);
    }
  }

  const requiresChauffeur =
    params.rentalType === 'With Driver' || params.rentalType === 'Airport Transfer';
  const chauffeurFeePkr = requiresChauffeur
    ? params.vehicle.chauffeurFeePerDayPkr * days
    : 0;

  const intercityFeePkr =
    params.dropoffLocation &&
    params.pickupLocation &&
    params.dropoffLocation !== params.pickupLocation
      ? 25000
      : 0;

  const airportFeePkr = params.rentalType === 'Airport Transfer' ? 8000 : 0;

  const totalPkr = Math.max(
    0,
    baseRatePkr - discountPkr + chauffeurFeePkr + intercityFeePkr + airportFeePkr
  );
  const totalUsd = Math.round(totalPkr / PKR_PER_USD);

  return {
    days,
    baseRatePkr,
    chauffeurFeePkr,
    intercityFeePkr,
    airportFeePkr,
    discountPkr,
    totalPkr,
    totalUsd,
  };
}

export function hasVehicleConflict(
  vehicleId: string,
  pickupISO: string,
  returnISO: string
): boolean {
  const reqStart = Date.parse(pickupISO);
  const reqEnd = Date.parse(returnISO);
  if (Number.isNaN(reqStart) || Number.isNaN(reqEnd) || reqEnd <= reqStart) {
    return true;
  }

  return dbCache.bookings.some((booking) => {
    if (booking.vehicleId !== vehicleId) return false;
    if (booking.status === 'cancelled' || booking.status === 'completed') return false;
    const bStart = Date.parse(booking.pickupISO);
    const bEnd = Date.parse(booking.returnISO);
    return bStart < reqEnd && bEnd > reqStart;
  });
}

export function getAllVehicles(): Vehicle[] {
  return dbCache.vehicles;
}

export function getVehicleById(id: string): Vehicle | undefined {
  return dbCache.vehicles.find((v) => v.id === id);
}

export function addVehicle(vehicle: Omit<Vehicle, 'id'>): Vehicle {
  const created: Vehicle = {
    ...vehicle,
    id: `veh-${crypto.randomUUID().slice(0, 8)}`,
  };
  dbCache.vehicles.unshift(created);
  saveDb();
  return created;
}

export function updateVehicle(id: string, patch: Partial<Vehicle>): Vehicle | null {
  const idx = dbCache.vehicles.findIndex((v) => v.id === id);
  if (idx === -1) return null;
  dbCache.vehicles[idx] = { ...dbCache.vehicles[idx], ...patch, id };
  saveDb();
  return dbCache.vehicles[idx];
}

export function deleteVehicle(id: string): { ok: boolean; reason?: string } {
  const activeBooking = dbCache.bookings.find(
    (b) =>
      b.vehicleId === id &&
      (b.status === 'pending' || b.status === 'confirmed' || b.status === 'active')
  );
  if (activeBooking) {
    return {
      ok: false,
      reason: 'Cannot delete a vehicle with active or upcoming reservations.',
    };
  }
  const prevLen = dbCache.vehicles.length;
  dbCache.vehicles = dbCache.vehicles.filter((v) => v.id !== id);
  if (dbCache.vehicles.length === prevLen) {
    return { ok: false, reason: 'Vehicle not found.' };
  }
  saveDb();
  return { ok: true };
}

export function getAllBookings(): Booking[] {
  return [...dbCache.bookings].sort(
    (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)
  );
}

export function getBookingsForUser(userId: string, email: string): Booking[] {
  const normEmail = email.trim().toLowerCase();
  return getAllBookings().filter(
    (b) => b.userId === userId || b.customerEmail.trim().toLowerCase() === normEmail
  );
}

export function trackBooking(reference: string, email: string): Booking | null {
  const refNorm = reference.trim().toUpperCase();
  const emailNorm = email.trim().toLowerCase();
  return (
    dbCache.bookings.find(
      (b) =>
        b.reference.toUpperCase() === refNorm &&
        b.customerEmail.trim().toLowerCase() === emailNorm
    ) ?? null
  );
}

export function createBooking(input: {
  vehicleId: string;
  userId?: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  customerIdNumber: string;
  isInternational: boolean;
  pickupLocation: string;
  dropoffLocation: string;
  pickupDate: string;
  pickupTime: string;
  returnDate: string;
  returnTime: string;
  rentalType: RentalType;
  flightNumber?: string;
  specialRequests?: string;
}): { ok: true; booking: Booking } | { ok: false; error: string; status: number } {
  const vehicle = getVehicleById(input.vehicleId);
  if (!vehicle) {
    return { ok: false, error: 'Selected vehicle does not exist.', status: 404 };
  }
  if (vehicle.status !== 'available') {
    return {
      ok: false,
      error: `${vehicle.name} is currently undergoing scheduled maintenance.`,
      status: 409,
    };
  }
  if (!vehicle.locations.includes(input.pickupLocation)) {
    return {
      ok: false,
      error: `${vehicle.name} is not stationed in ${input.pickupLocation}.`,
      status: 400,
    };
  }
  if (!vehicle.rentalTypes.includes(input.rentalType)) {
    return {
      ok: false,
      error: `${vehicle.name} is not eligible for ${input.rentalType}.`,
      status: 400,
    };
  }

  const pickupISO = toISO(input.pickupDate, input.pickupTime);
  const returnISO = toISO(input.returnDate, input.returnTime);
  if (Date.parse(returnISO) <= Date.parse(pickupISO)) {
    return {
      ok: false,
      error: 'Return date and time must be after pickup date and time.',
      status: 400,
    };
  }

  if (hasVehicleConflict(vehicle.id, pickupISO, returnISO)) {
    return {
      ok: false,
      error: `${vehicle.name} is already reserved during the selected dates.`,
      status: 409,
    };
  }

  const pricing = calculateBookingPrice({
    vehicle,
    pickupDate: input.pickupDate,
    pickupTime: input.pickupTime,
    returnDate: input.returnDate,
    returnTime: input.returnTime,
    pickupLocation: input.pickupLocation,
    dropoffLocation: input.dropoffLocation,
    rentalType: input.rentalType,
  });

  const reference = `RD-${new Date().getFullYear()}-${crypto.randomInt(1000, 9999)}`;
  const booking: Booking = {
    id: `bk-${crypto.randomUUID().slice(0, 8)}`,
    reference,
    vehicleId: vehicle.id,
    vehicleName: vehicle.name,
    vehicleCategory: vehicle.category,
    userId: input.userId,
    customerName: input.customerName.trim(),
    customerEmail: input.customerEmail.trim().toLowerCase(),
    customerPhone: input.customerPhone.trim(),
    customerIdNumber: input.customerIdNumber.trim(),
    isInternational: input.isInternational,
    pickupLocation: input.pickupLocation,
    dropoffLocation: input.dropoffLocation,
    pickupDate: input.pickupDate,
    pickupTime: input.pickupTime,
    returnDate: input.returnDate,
    returnTime: input.returnTime,
    pickupISO,
    returnISO,
    rentalType: input.rentalType,
    flightNumber: input.flightNumber?.trim() || undefined,
    specialRequests: input.specialRequests?.trim() || undefined,
    pricing,
    status: 'confirmed',
    createdAt: new Date().toISOString(),
  };

  dbCache.bookings.unshift(booking);
  saveDb();
  return { ok: true, booking };
}

export function updateBooking(
  id: string,
  patch: { status?: BookingStatus; assignedChauffeur?: string }
): Booking | null {
  const idx = dbCache.bookings.findIndex((b) => b.id === id);
  if (idx === -1) return null;
  dbCache.bookings[idx] = {
    ...dbCache.bookings[idx],
    ...(patch.status ? { status: patch.status } : {}),
    ...(patch.assignedChauffeur !== undefined
      ? { assignedChauffeur: patch.assignedChauffeur.trim() || undefined }
      : {}),
  };
  saveDb();
  return dbCache.bookings[idx];
}

export function cancelUserBooking(id: string, userId: string, email: string): Booking | null {
  const idx = dbCache.bookings.findIndex((b) => b.id === id);
  if (idx === -1) return null;
  const booking = dbCache.bookings[idx];
  const emailNorm = email.trim().toLowerCase();
  if (booking.userId !== userId && booking.customerEmail.toLowerCase() !== emailNorm) {
    return null;
  }
  if (booking.status === 'completed' || booking.status === 'cancelled') {
    return booking;
  }
  dbCache.bookings[idx] = { ...booking, status: 'cancelled' };
  saveDb();
  return dbCache.bookings[idx];
}

export function getAllInquiries(): Inquiry[] {
  return [...dbCache.inquiries].sort(
    (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)
  );
}

export function createInquiry(input: {
  name: string;
  email: string;
  phone: string;
  city: string;
  subject: string;
  message: string;
}): Inquiry {
  const inquiry: Inquiry = {
    id: `inq-${crypto.randomUUID().slice(0, 8)}`,
    name: input.name.trim(),
    email: input.email.trim().toLowerCase(),
    phone: input.phone.trim(),
    city: input.city.trim(),
    subject: input.subject.trim(),
    message: input.message.trim(),
    status: 'new',
    createdAt: new Date().toISOString(),
  };
  dbCache.inquiries.unshift(inquiry);
  saveDb();
  return inquiry;
}

export function updateInquiryStatus(
  id: string,
  status: Inquiry['status']
): Inquiry | null {
  const idx = dbCache.inquiries.findIndex((i) => i.id === id);
  if (idx === -1) return null;
  dbCache.inquiries[idx] = { ...dbCache.inquiries[idx], status };
  saveDb();
  return dbCache.inquiries[idx];
}

export function registerCustomer(input: {
  name: string;
  email: string;
  phone: string;
  city: string;
  password: string;
  isInternational: boolean;
}): { ok: true; user: CustomerUser } | { ok: false; error: string } {
  const normEmail = input.email.trim().toLowerCase();
  if (dbCache.customers.some((c) => c.email === normEmail)) {
    return { ok: false, error: 'An account with this email already exists.' };
  }
  const customer: StoredCustomer = {
    id: `usr-${crypto.randomUUID().slice(0, 8)}`,
    name: input.name.trim(),
    email: normEmail,
    phone: input.phone.trim(),
    city: input.city.trim(),
    isInternational: input.isInternational,
    passwordHash: hashPassword(input.password),
    createdAt: new Date().toISOString(),
  };
  dbCache.customers.push(customer);
  saveDb();
  const { passwordHash: _omit, ...publicUser } = customer;
  return { ok: true, user: publicUser };
}

export function authenticateCustomer(
  email: string,
  password: string
): CustomerUser | null {
  const normEmail = email.trim().toLowerCase();
  const found = dbCache.customers.find((c) => c.email === normEmail);
  if (!found) return null;
  if (!verifyPassword(password, found.passwordHash)) return null;
  const { passwordHash: _omit, ...publicUser } = found;
  return publicUser;
}

export function getCustomerById(id: string): CustomerUser | null {
  const found = dbCache.customers.find((c) => c.id === id);
  if (!found) return null;
  const { passwordHash: _omit, ...publicUser } = found;
  return publicUser;
}

export function getAdminAuthStatus(): { needsSetup: boolean; envManaged: boolean } {
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  if (envPass) {
    return { needsSetup: false, envManaged: true };
  }
  return { needsSetup: !dbCache.adminPasswordHash, envManaged: false };
}

export function claimAdminPassword(password: string): boolean {
  if (process.env.ADMIN_PASSCODE?.trim() || dbCache.adminPasswordHash) {
    return false;
  }
  dbCache.adminPasswordHash = hashPassword(password);
  saveDb();
  return true;
}

export function verifyAdminPasscode(passcode: string): boolean {
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  if (envPass) {
    const a = Buffer.from(passcode);
    const b = Buffer.from(envPass);
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }
  if (!dbCache.adminPasswordHash) return false;
  return verifyPassword(passcode, dbCache.adminPasswordHash);
}

export function rotateAdminPasscode(newPasscode: string): { ok: boolean; error?: string } {
  if (process.env.ADMIN_PASSCODE?.trim()) {
    return {
      ok: false,
      error: 'Passcode is managed via ADMIN_PASSCODE environment variable.',
    };
  }
  dbCache.adminPasswordHash = hashPassword(newPasscode);
  saveDb();
  return { ok: true };
}

const SAFE_RASTER_DATA_URL_RE =
  /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i;

export function isSafeMediaUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/src/assets/') || trimmed.startsWith('/assets/')) return true;
  if (SAFE_RASTER_DATA_URL_RE.test(trimmed) && trimmed.length <= 2_500_000) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafeLogoUrl(url: string): boolean {
  const trimmed = url.trim();
  if (trimmed === '') return true;
  return isSafeMediaUrl(trimmed);
}

export function getSiteConfig(): SiteConfig {
  return dbCache.siteConfig || DEFAULT_SITE_CONFIG;
}

export function updateSiteConfig(patch: Partial<SiteConfig>): SiteConfig {
  const next: SiteConfig = {
    ...getSiteConfig(),
    ...patch,
  };
  dbCache.siteConfig = next;
  saveDb();
  return next;
}

export function resetSiteConfig(): SiteConfig {
  dbCache.siteConfig = structuredClone(DEFAULT_SITE_CONFIG);
  saveDb();
  return dbCache.siteConfig;
}

