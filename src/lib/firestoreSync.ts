import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { DEFAULT_SITE_CONFIG, type SiteConfig } from '../data/siteConfigDefault.ts';
import { auth, db, handleFirestoreError, OperationType } from '../firebase.ts';
import type { Vehicle } from '../types.ts';

export function mergeSiteConfigWithDefaults(partial?: Partial<SiteConfig> | null): SiteConfig {
  return {
    ...DEFAULT_SITE_CONFIG,
    ...(partial || {}),
    customRooms: Array.isArray(partial?.customRooms)
      ? partial.customRooms
      : DEFAULT_SITE_CONFIG.customRooms,
    videos: Array.isArray(partial?.videos) ? partial.videos : DEFAULT_SITE_CONFIG.videos,
    animations: {
      ...DEFAULT_SITE_CONFIG.animations,
      ...(partial?.animations || {}),
    },
  };
}

type FirestoreRestValue =
  | { stringValue: string }
  | { integerValue: string }
  | { doubleValue: number }
  | { booleanValue: boolean }
  | { nullValue: null }
  | { timestampValue: string }
  | { arrayValue: { values?: FirestoreRestValue[] } }
  | { mapValue: { fields?: Record<string, FirestoreRestValue> } };

function decodeFirestoreRestValue(val: FirestoreRestValue | undefined): unknown {
  if (!val || typeof val !== 'object') return undefined;
  if ('stringValue' in val) return val.stringValue;
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return Number(val.doubleValue);
  if ('booleanValue' in val) return val.booleanValue;
  if ('nullValue' in val) return null;
  if ('timestampValue' in val) return val.timestampValue;
  if ('arrayValue' in val) {
    return (val.arrayValue.values || []).map((item) => decodeFirestoreRestValue(item));
  }
  if ('mapValue' in val) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val.mapValue.fields || {})) {
      out[k] = decodeFirestoreRestValue(v);
    }
    return out;
  }
  return undefined;
}

function decodeFirestoreDocumentFields(fields?: Record<string, FirestoreRestValue>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (!fields) return out;
  for (const [k, v] of Object.entries(fields)) {
    out[k] = decodeFirestoreRestValue(v);
  }
  return out;
}

const FIRESTORE_REST_BASE = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/${firebaseConfig.firestoreDatabaseId}/documents`;

export async function fetchLiveSiteConfigFast(): Promise<SiteConfig | null> {
  try {
    const url = `${FIRESTORE_REST_BASE}/siteConfig/main?key=${encodeURIComponent(firebaseConfig.apiKey)}&_t=${Date.now()}`;
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) return null;
    const docJson = (await res.json()) as { fields?: Record<string, FirestoreRestValue> };
    if (!docJson.fields) return null;
    const raw = decodeFirestoreDocumentFields(docJson.fields);
    const { updatedAt: _u, updatedByUid: _uid, ...rest } = raw;
    return mergeSiteConfigWithDefaults(rest as Partial<SiteConfig>);
  } catch {
    return null;
  }
}

export async function fetchLiveVehiclesFast(): Promise<Vehicle[] | null> {
  try {
    const url = `${FIRESTORE_REST_BASE}:runQuery?key=${encodeURIComponent(firebaseConfig.apiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'vehicles' }],
          limit: 100,
        },
      }),
    });
    if (!res.ok) return null;
    const rows = (await res.json()) as Array<{
      document?: { name?: string; fields?: Record<string, FirestoreRestValue> };
    }>;
    const list: Vehicle[] = [];
    for (const row of rows) {
      if (!row.document?.fields) continue;
      const raw = decodeFirestoreDocumentFields(row.document.fields);
      const { updatedAt: _u, ...rest } = raw;
      const docId = row.document.name?.split('/').pop() || String(rest.id || '');
      if (docId) {
        list.push({ ...(rest as unknown as Vehicle), id: docId });
      }
    }
    return list.length > 0 ? list : null;
  } catch {
    return null;
  }
}

function clampString(val: unknown, fallback: string, maxLen: number): string {
  const str = typeof val === 'string' ? val : fallback;
  return str.slice(0, maxLen);
}

function sanitizeMedia(val: unknown, fallback: string, allowEmpty = false): string {
  const str = typeof val === 'string' ? val.trim() : '';
  if (!str) return allowEmpty ? '' : fallback;
  if (str.length <= 240_000) {
    if (
      str.startsWith('/src/assets/') ||
      str.startsWith('/assets/') ||
      str.startsWith('https://') ||
      str.startsWith('http://') ||
      /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(str)
    ) {
      return str;
    }
  }
  return fallback;
}

function buildSanitizedSiteConfigPayload(cfg: SiteConfig, uid: string) {
  const merged = mergeSiteConfigWithDefaults(cfg);
  const payload = {
    brandName: clampString(merged.brandName, DEFAULT_SITE_CONFIG.brandName, 120) || 'ROYAL DRIVE',
    tagline: clampString(merged.tagline, DEFAULT_SITE_CONFIG.tagline, 180) || 'YOUR JOURNEY. OUR PRIORITY.',
    logoUrl: sanitizeMedia(merged.logoUrl, '', true),
    showLogoText: Boolean(merged.showLogoText),
    accentColor: /^#[0-9A-Fa-f]{3,8}$/.test(merged.accentColor || '')
      ? merged.accentColor
      : '#C6A15B',
    showIntroAnimation: Boolean(merged.showIntroAnimation),
    whatsappNumber: clampString(merged.whatsappNumber, DEFAULT_SITE_CONFIG.whatsappNumber, 40) || '03117518653',
    contactPhone: clampString(merged.contactPhone, DEFAULT_SITE_CONFIG.contactPhone, 40) || '+923117518653',
    contactEmail: clampString(merged.contactEmail, DEFAULT_SITE_CONFIG.contactEmail, 160) || 'concierge@royaldrive.pk',
    headquartersAddress: clampString(merged.headquartersAddress, '', 300),
    footerSummary: clampString(merged.footerSummary, '', 600),
    heroKicker: clampString(merged.heroKicker, '', 160),
    heroTitle: clampString(merged.heroTitle, DEFAULT_SITE_CONFIG.heroTitle, 240) || DEFAULT_SITE_CONFIG.heroTitle,
    heroDescription: clampString(merged.heroDescription, '', 800),
    heroPrimaryCta: clampString(merged.heroPrimaryCta, 'Explore Fleet', 80) || 'Explore Fleet',
    heroSecondaryCta: clampString(merged.heroSecondaryCta, 'Book Chauffeur', 80) || 'Book Chauffeur',
    heroImage: sanitizeMedia(merged.heroImage, DEFAULT_SITE_CONFIG.heroImage),
    heroMetricOneValue: clampString(merged.heroMetricOneValue, '', 60),
    heroMetricOneLabel: clampString(merged.heroMetricOneLabel, '', 120),
    heroMetricTwoValue: clampString(merged.heroMetricTwoValue, '', 60),
    heroMetricTwoLabel: clampString(merged.heroMetricTwoLabel, '', 120),
    fleetSectionKicker: clampString(merged.fleetSectionKicker, '', 160),
    fleetSectionTitle: clampString(merged.fleetSectionTitle, '', 160),
    experienceKicker: clampString(merged.experienceKicker, '', 160),
    experienceTitle: clampString(merged.experienceTitle, '', 200),
    experienceDescription: clampString(merged.experienceDescription, '', 1000),
    experienceMainImage: sanitizeMedia(merged.experienceMainImage, DEFAULT_SITE_CONFIG.experienceMainImage),
    experienceSecondaryImageOne: sanitizeMedia(
      merged.experienceSecondaryImageOne,
      DEFAULT_SITE_CONFIG.experienceSecondaryImageOne
    ),
    experienceSecondaryImageTwo: sanitizeMedia(
      merged.experienceSecondaryImageTwo,
      DEFAULT_SITE_CONFIG.experienceSecondaryImageTwo
    ),
    experiencePoints: Array.isArray(merged.experiencePoints) ? merged.experiencePoints.slice(0, 10) : [],
    destinationsKicker: clampString(merged.destinationsKicker, '', 160),
    destinationsTitle: clampString(merged.destinationsTitle, '', 160),
    destinations: Array.isArray(merged.destinations)
      ? merged.destinations.slice(0, 12).map((d) => ({
          ...d,
          image: sanitizeMedia(d.image, DEFAULT_SITE_CONFIG.destinations[0].image),
        }))
      : [],
    whyChooseKicker: clampString(merged.whyChooseKicker, '', 160),
    whyChooseTitle: clampString(merged.whyChooseTitle, '', 200),
    whyChooseSubtext: clampString(merged.whyChooseSubtext, '', 600),
    whyChooseImage: sanitizeMedia(merged.whyChooseImage, DEFAULT_SITE_CONFIG.whyChooseImage),
    whyChoosePillars: Array.isArray(merged.whyChoosePillars) ? merged.whyChoosePillars.slice(0, 10) : [],
    reviewsKicker: clampString(merged.reviewsKicker, '', 160),
    reviewsTitle: clampString(merged.reviewsTitle, '', 160),
    testimonials: Array.isArray(merged.testimonials) ? merged.testimonials.slice(0, 12) : [],
    contactKicker: clampString(merged.contactKicker, '', 160),
    contactTitle: clampString(merged.contactTitle, '', 160),
    contactDescription: clampString(merged.contactDescription, '', 800),
    aboutKicker: clampString(merged.aboutKicker, '', 160),
    aboutTitle: clampString(merged.aboutTitle, '', 160),
    aboutLead: clampString(merged.aboutLead, '', 600),
    aboutBodyOne: clampString(merged.aboutBodyOne, '', 1500),
    aboutBodyTwo: clampString(merged.aboutBodyTwo, '', 1500),
    aboutImage: sanitizeMedia(merged.aboutImage, DEFAULT_SITE_CONFIG.aboutImage),
    aboutStats: Array.isArray(merged.aboutStats) ? merged.aboutStats.slice(0, 8) : [],
    services: Array.isArray(merged.services)
      ? merged.services.slice(0, 12).map((s) => ({
          ...s,
          image: sanitizeMedia(s.image, DEFAULT_SITE_CONFIG.services[0].image),
        }))
      : [],
    branches: Array.isArray(merged.branches)
      ? merged.branches.slice(0, 12).map((b) => ({
          ...b,
          image: sanitizeMedia(b.image, DEFAULT_SITE_CONFIG.branches[0].image),
        }))
      : [],
    roomsSectionKicker: clampString(merged.roomsSectionKicker, DEFAULT_SITE_CONFIG.roomsSectionKicker, 160),
    roomsSectionTitle: clampString(merged.roomsSectionTitle, DEFAULT_SITE_CONFIG.roomsSectionTitle, 160),
    customRooms: Array.isArray(merged.customRooms)
      ? merged.customRooms.slice(0, 12).map((room) => ({
          id: clampString(room?.id, `room-${Date.now().toString(36)}`, 64),
          title: clampString(room?.title, 'VIP Room', 140),
          subtitle: clampString(room?.subtitle, '', 140),
          description: clampString(room?.description, '', 1200),
          image: sanitizeMedia(room?.image, DEFAULT_SITE_CONFIG.heroImage),
          videoUrl: clampString(room?.videoUrl, '', 600),
          ctaLabel: clampString(room?.ctaLabel, 'Reserve Now', 60),
          ctaAction: ['booking', 'fleet', 'contact', 'whatsapp'].includes(room?.ctaAction)
            ? room.ctaAction
            : 'booking',
          placement: ['home', 'services', 'both'].includes(room?.placement)
            ? room.placement
            : 'home',
          animation: {
            preset: room?.animation?.preset || 'none',
            animationUrl: clampString(room?.animation?.animationUrl, '', 600),
            speed: ['slow', 'normal', 'fast'].includes(room?.animation?.speed)
              ? room.animation.speed
              : 'normal',
            applyToLetters: Boolean(room?.animation?.applyToLetters),
            stripSourceWords: room?.animation?.stripSourceWords !== false,
          },
        }))
      : [],
    videosSectionKicker: clampString(merged.videosSectionKicker, DEFAULT_SITE_CONFIG.videosSectionKicker, 160),
    videosSectionTitle: clampString(merged.videosSectionTitle, DEFAULT_SITE_CONFIG.videosSectionTitle, 160),
    videos: Array.isArray(merged.videos)
      ? merged.videos.slice(0, 10).map((vid) => ({
          id: clampString(vid?.id, `vid-${Date.now().toString(36)}`, 64),
          title: clampString(vid?.title, 'Fleet Showcase', 140),
          caption: clampString(vid?.caption, '', 400),
          videoUrl: clampString(vid?.videoUrl, '', 600),
          posterImage: sanitizeMedia(vid?.posterImage, DEFAULT_SITE_CONFIG.heroImage),
          autoplay: Boolean(vid?.autoplay),
          muted: vid?.muted !== false,
          loop: vid?.loop !== false,
          placement: vid?.placement === 'hero' ? 'hero' : 'showcase',
        }))
      : [],
    animations: Object.fromEntries(
      Object.entries(DEFAULT_SITE_CONFIG.animations).map(([key, defVal]) => {
        const incomingAnim = merged.animations?.[key as keyof typeof DEFAULT_SITE_CONFIG.animations];
        return [
          key,
          {
            preset: incomingAnim?.preset || defVal.preset,
            animationUrl: clampString(incomingAnim?.animationUrl, '', 600),
            speed: ['slow', 'normal', 'fast'].includes(incomingAnim?.speed || '')
              ? incomingAnim!.speed
              : 'normal',
            applyToLetters: Boolean(incomingAnim?.applyToLetters),
            stripSourceWords: incomingAnim?.stripSourceWords !== false,
          },
        ];
      })
    ),
    updatedAt: serverTimestamp(),
    updatedByUid: uid,
  };

  return payload;
}

function buildSanitizedVehiclePayload(v: Vehicle) {
  return {
    id: v.id.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128),
    name: clampString(v.name, 'Executive Vehicle', 140) || 'Executive Vehicle',
    brand: clampString(v.brand, 'Mercedes-Benz', 80) || 'Mercedes-Benz',
    modelYear: Math.min(2035, Math.max(2000, Number(v.modelYear) || 2025)),
    category: ['Luxury', 'SUV', 'Executive', 'Chauffeur'].includes(v.category)
      ? v.category
      : 'Luxury',
    image: sanitizeMedia(v.image, '/src/assets/images/fleet_lexus_es_1796215423089.jpg'),
    dailyRatePkr: Math.min(10000000, Math.max(1000, Number(v.dailyRatePkr) || 50000)),
    monthlyRatePkr: Math.min(200000000, Math.max(10000, Number(v.monthlyRatePkr) || 1000000)),
    chauffeurFeePerDayPkr: Math.min(500000, Math.max(0, Number(v.chauffeurFeePerDayPkr) || 0)),
    transmission: clampString(v.transmission, 'Automatic', 80) || 'Automatic',
    fuelType: clampString(v.fuelType, 'Hybrid', 80) || 'Hybrid',
    seats: Math.min(20, Math.max(1, Number(v.seats) || 4)),
    engine: clampString(v.engine, '3.0L V6', 80) || '3.0L V6',
    horsepower: clampString(v.horsepower, '340 hp', 40) || '340 hp',
    luggage: Math.min(20, Math.max(0, Number(v.luggage) || 3)),
    color: clampString(v.color, 'Obsidian Black', 80) || 'Obsidian Black',
    description: clampString(v.description, '', 1500),
    features: (Array.isArray(v.features) ? v.features : []).map(String).slice(0, 20),
    locations: (Array.isArray(v.locations) && v.locations.length
      ? v.locations
      : ['Islamabad']
    )
      .map(String)
      .slice(0, 20),
    rentalTypes: (Array.isArray(v.rentalTypes) && v.rentalTypes.length
      ? v.rentalTypes
      : ['With Driver']
    )
      .map(String)
      .slice(0, 10),
    status: v.status === 'maintenance' ? 'maintenance' : 'available',
    featured: Boolean(v.featured),
    updatedAt: serverTimestamp(),
  };
}

export function subscribeLiveSiteConfig(
  onData: (siteConfig: SiteConfig) => void
): () => void {
  const ref = doc(db, 'siteConfig', 'main');
  return onSnapshot(
    ref,
    (snapshot) => {
      if (!snapshot.exists()) return;
      const raw = snapshot.data() as Record<string, unknown>;
      const { updatedAt: _u, updatedByUid: _uid, ...rest } = raw;
      onData(mergeSiteConfigWithDefaults(rest as Partial<SiteConfig>));
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, 'siteConfig/main');
    }
  );
}

export function subscribeLiveVehicles(
  onData: (vehicles: Vehicle[]) => void
): () => void {
  const q = query(collection(db, 'vehicles'), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      if (snapshot.empty) return;
      const list = snapshot.docs.map((docSnap) => {
        const raw = docSnap.data() as Record<string, unknown>;
        const { updatedAt: _u, ...rest } = raw;
        return { ...(rest as unknown as Vehicle), id: docSnap.id };
      });
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'vehicles');
    }
  );
}

export async function publishSiteConfigToCloud(siteConfig: SiteConfig): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Connect Google Cloud Sync first so changes sync to Vercel.');
  }
  const payload = buildSanitizedSiteConfigPayload(siteConfig, uid);
  const approxSize = JSON.stringify({ ...payload, updatedAt: '' }).length;
  if (approxSize > 780_000) {
    throw new Error(
      'Combined image uploads exceed Firestore 1MB document limit. Use smaller compressed photos or https:// image URLs.'
    );
  }
  try {
    await setDoc(doc(db, 'siteConfig', 'main'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'siteConfig/main');
  }
}

export async function upsertVehicleToCloud(vehicle: Vehicle): Promise<void> {
  if (!auth.currentUser?.uid) return;
  const payload = buildSanitizedVehiclePayload(vehicle);
  try {
    await setDoc(doc(db, 'vehicles', payload.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `vehicles/${payload.id}`);
  }
}

export async function deleteVehicleFromCloud(vehicleId: string): Promise<void> {
  if (!auth.currentUser?.uid) return;
  const safeId = vehicleId.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
  try {
    await deleteDoc(doc(db, 'vehicles', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `vehicles/${safeId}`);
  }
}

export async function syncAllVehiclesToCloud(vehicles: Vehicle[]): Promise<void> {
  if (!auth.currentUser?.uid) {
    throw new Error('Connect Google Cloud Sync first.');
  }
  const batch = writeBatch(db);
  for (const v of vehicles.slice(0, 50)) {
    const payload = buildSanitizedVehiclePayload(v);
    batch.set(doc(db, 'vehicles', payload.id), payload);
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'vehicles');
  }
}
