import crypto from 'node:crypto';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import {
  addVehicle,
  authenticateCustomer,
  calculateBookingPrice,
  cancelUserBooking,
  claimAdminPassword,
  createBooking,
  createInquiry,
  deleteVehicle,
  getAdminAuthStatus,
  getAllBookings,
  getAllInquiries,
  getAllVehicles,
  getBookingsForUser,
  getCustomerById,
  getSiteConfig,
  hasVehicleConflict,
  isSafeLogoUrl,
  isSafeMediaUrl,
  PAKISTAN_LOCATIONS,
  PKR_PER_USD,
  registerCustomer,
  RENTAL_TYPES,
  resetSiteConfig,
  rotateAdminPasscode,
  trackBooking,
  updateBooking,
  updateInquiryStatus,
  updateSiteConfig,
  updateVehicle,
  verifyAdminPasscode,
} from './server/store.ts';
import type { SiteConfig } from './src/data/siteConfigDefault.ts';
import type { RentalType, VehicleCategory } from './src/types.ts';

dotenv.config();

const PORT = 3000;
const SESSION_SECRET =
  process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

interface TokenPayload {
  sub: string;
  role: 'customer' | 'admin';
  email?: string;
  exp: number;
}

function signToken(payload: Omit<TokenPayload, 'exp'>, ttlSeconds = 60 * 60 * 12): string {
  const fullPayload: TokenPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const body = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(body)
    .digest('base64url');
  return `${body}.${sig}`;
}

function verifyToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(body)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf-8')) as TokenPayload;
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function extractBearer(req: Request): TokenPayload | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return verifyToken(header.slice(7).trim());
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const payload = extractBearer(req);
  if (!payload || payload.role !== 'admin') {
    res.status(401).json({ error: 'Administrator authorization required.' });
    return;
  }
  next();
}

function requireCustomer(
  req: Request & { authUser?: TokenPayload },
  res: Response,
  next: NextFunction
): void {
  const payload = extractBearer(req);
  if (!payload || payload.role !== 'customer') {
    res.status(401).json({ error: 'Customer sign-in required.' });
    return;
  }
  req.authUser = payload;
  next();
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '3mb' }));

  // Public metadata & locations
  app.get('/api/meta', (_req, res) => {
    res.json({
      locations: PAKISTAN_LOCATIONS,
      rentalTypes: RENTAL_TYPES,
      pkrPerUsd: PKR_PER_USD,
    });
  });

  // Public editable Website CMS Config
  app.get('/api/site-config', (_req, res) => {
    res.json({ siteConfig: getSiteConfig() });
  });

  // Full public fleet listing
  app.get('/api/vehicles', (_req, res) => {
    res.json({ vehicles: getAllVehicles() });
  });

  // Real backend availability search
  app.get('/api/vehicles/search', (req, res) => {
    const pickupLocation = String(req.query.pickupLocation || 'Islamabad');
    const dropoffLocation = String(req.query.dropoffLocation || pickupLocation);
    const pickupDate = String(req.query.pickupDate || '');
    const pickupTime = String(req.query.pickupTime || '10:00');
    const returnDate = String(req.query.returnDate || '');
    const returnTime = String(req.query.returnTime || '10:00');
    const rentalType = (String(req.query.rentalType || 'With Driver') as RentalType);
    const category = String(req.query.category || 'All') as VehicleCategory | 'All';

    if (!pickupDate || !returnDate) {
      res.status(400).json({ error: 'Pickup and return dates are required.' });
      return;
    }

    const pickupISO = `${pickupDate}T${/^\d{2}:\d{2}$/.test(pickupTime) ? pickupTime : '10:00'}:00`;
    const returnISO = `${returnDate}T${/^\d{2}:\d{2}$/.test(returnTime) ? returnTime : '10:00'}:00`;

    if (Number.isNaN(Date.parse(pickupISO)) || Number.isNaN(Date.parse(returnISO))) {
      res.status(400).json({ error: 'Invalid pickup or return date format.' });
      return;
    }

    if (Date.parse(returnISO) <= Date.parse(pickupISO)) {
      res.status(400).json({ error: 'Return date and time must be after pickup date and time.' });
      return;
    }

    const allVehicles = getAllVehicles();
    const available: Array<{ vehicle: (typeof allVehicles)[number]; pricing: ReturnType<typeof calculateBookingPrice> }> = [];
    let excludedCount = 0;

    for (const vehicle of allVehicles) {
      if (category !== 'All' && vehicle.category !== category) {
        continue;
      }

      const inService = vehicle.status === 'available';
      const inLocation = vehicle.locations.includes(pickupLocation);
      const supportsType = vehicle.rentalTypes.includes(rentalType);
      const conflict = hasVehicleConflict(vehicle.id, pickupISO, returnISO);

      if (!inService || !inLocation || !supportsType || conflict) {
        excludedCount += 1;
        continue;
      }

      const pricing = calculateBookingPrice({
        vehicle,
        pickupDate,
        pickupTime,
        returnDate,
        returnTime,
        pickupLocation,
        dropoffLocation,
        rentalType,
      });

      available.push({ vehicle, pricing });
    }

    res.json({
      available,
      excludedCount,
      criteria: {
        pickupLocation,
        dropoffLocation,
        pickupDate,
        pickupTime,
        returnDate,
        returnTime,
        rentalType,
        category,
      },
    });
  });

  // Create real booking with server-side availability lock & authoritative pricing
  app.post('/api/bookings', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const vehicleId = String(body.vehicleId || '');
    const customerName = String(body.customerName || '');
    const customerEmail = String(body.customerEmail || '');
    const customerPhone = String(body.customerPhone || '');
    const customerIdNumber = String(body.customerIdNumber || '');
    const isInternational = Boolean(body.isInternational);
    const pickupLocation = String(body.pickupLocation || '');
    const dropoffLocation = String(body.dropoffLocation || pickupLocation);
    const pickupDate = String(body.pickupDate || '');
    const pickupTime = String(body.pickupTime || '10:00');
    const returnDate = String(body.returnDate || '');
    const returnTime = String(body.returnTime || '10:00');
    const rentalType = String(body.rentalType || 'With Driver') as RentalType;
    const flightNumber = body.flightNumber ? String(body.flightNumber) : undefined;
    const specialRequests = body.specialRequests ? String(body.specialRequests) : undefined;

    if (
      !vehicleId ||
      customerName.trim().length < 2 ||
      !isValidEmail(customerEmail) ||
      customerPhone.trim().length < 6 ||
      customerIdNumber.trim().length < 5 ||
      !pickupLocation ||
      !pickupDate ||
      !returnDate
    ) {
      res.status(400).json({
        error: 'Please complete all required traveler, identification, and itinerary fields.',
      });
      return;
    }

    if (!RENTAL_TYPES.includes(rentalType)) {
      res.status(400).json({ error: 'Invalid rental type.' });
      return;
    }

    const auth = extractBearer(req);
    const userId = auth?.role === 'customer' ? auth.sub : undefined;

    const result = createBooking({
      vehicleId,
      userId,
      customerName,
      customerEmail,
      customerPhone,
      customerIdNumber,
      isInternational,
      pickupLocation,
      dropoffLocation,
      pickupDate,
      pickupTime,
      returnDate,
      returnTime,
      rentalType,
      flightNumber,
      specialRequests,
    });

    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }

    res.status(201).json({ booking: result.booking });
  });

  // Guest booking lookup by reference + email
  app.get('/api/bookings/track', (req, res) => {
    const reference = String(req.query.reference || '');
    const email = String(req.query.email || '');
    if (!reference.trim() || !isValidEmail(email)) {
      res.status(400).json({ error: 'Provide both booking reference and email address.' });
      return;
    }
    const found = trackBooking(reference, email);
    if (!found) {
      res.status(404).json({ error: 'No reservation matched that reference and email.' });
      return;
    }
    res.json({ booking: found });
  });

  // Customer authentication
  app.post('/api/auth/register', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const name = String(body.name || '');
    const email = String(body.email || '');
    const phone = String(body.phone || '');
    const city = String(body.city || 'Islamabad');
    const password = String(body.password || '');
    const isInternational = Boolean(body.isInternational);

    if (name.trim().length < 2 || !isValidEmail(email) || password.length < 6) {
      res.status(400).json({
        error: 'Valid full name, email, and password (minimum 6 characters) are required.',
      });
      return;
    }

    const result = registerCustomer({ name, email, phone, city, password, isInternational });
    if (!result.ok) {
      res.status(409).json({ error: result.error });
      return;
    }

    const token = signToken({ sub: result.user.id, role: 'customer', email: result.user.email });
    res.status(201).json({ token, user: result.user });
  });

  app.post('/api/auth/login', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const email = String(body.email || '');
    const password = String(body.password || '');

    if (!isValidEmail(email) || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const user = authenticateCustomer(email, password);
    if (!user) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = signToken({ sub: user.id, role: 'customer', email: user.email });
    res.json({ token, user });
  });

  app.get('/api/auth/me', requireCustomer, (req: Request & { authUser?: TokenPayload }, res) => {
    const authUser = req.authUser!;
    const user = getCustomerById(authUser.sub);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    const bookings = getBookingsForUser(user.id, user.email);
    res.json({ user, bookings });
  });

  app.post(
    '/api/my-bookings/:id/cancel',
    requireCustomer,
    (req: Request & { authUser?: TokenPayload }, res) => {
      const authUser = req.authUser!;
      const user = getCustomerById(authUser.sub);
      if (!user) {
        res.status(404).json({ error: 'Account not found.' });
        return;
      }
      const updated = cancelUserBooking(req.params.id, user.id, user.email);
      if (!updated) {
        res.status(404).json({ error: 'Booking not found for this account.' });
        return;
      }
      res.json({ booking: updated });
    }
  );

  // Contact / concierge inquiries
  app.post('/api/inquiries', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const name = String(body.name || '');
    const email = String(body.email || '');
    const phone = String(body.phone || '');
    const city = String(body.city || 'Islamabad');
    const subject = String(body.subject || 'Chauffeur & Fleet Concierge');
    const message = String(body.message || '');

    if (name.trim().length < 2 || !isValidEmail(email) || message.trim().length < 8) {
      res.status(400).json({
        error: 'Please provide your name, a valid email, and inquiry details.',
      });
      return;
    }

    const inquiry = createInquiry({ name, email, phone, city, subject, message });
    res.status(201).json({ inquiry });
  });

  // Admin authentication & first-run bootstrap
  app.get('/api/admin/status', (_req, res) => {
    res.json(getAdminAuthStatus());
  });

  app.post('/api/admin/bootstrap', (req, res) => {
    const status = getAdminAuthStatus();
    if (!status.needsSetup) {
      res.status(403).json({ error: 'Administrator credentials are already configured.' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    const passcode = String(body.passcode || '');
    if (passcode.trim().length < 6) {
      res.status(400).json({ error: 'Choose an admin passcode of at least 6 characters.' });
      return;
    }
    const ok = claimAdminPassword(passcode.trim());
    if (!ok) {
      res.status(403).json({ error: 'Administrator setup is locked.' });
      return;
    }
    const token = signToken({ sub: 'royal-drive-admin', role: 'admin' });
    res.status(201).json({ token });
  });

  app.post('/api/admin/login', (req, res) => {
    const status = getAdminAuthStatus();
    if (status.needsSetup) {
      res.status(409).json({
        error: 'Admin passcode is not initialized yet. Complete first-run setup.',
        needsSetup: true,
      });
      return;
    }
    const body = req.body as Record<string, unknown>;
    const passcode = String(body.passcode || '');
    if (!verifyAdminPasscode(passcode.trim())) {
      res.status(401).json({ error: 'Invalid administrator passcode.' });
      return;
    }
    const token = signToken({ sub: 'royal-drive-admin', role: 'admin' });
    res.json({ token });
  });

  // Protected Admin Operations
  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    const vehicles = getAllVehicles();
    const bookings = getAllBookings();
    const inquiries = getAllInquiries();

    const activeRevenuePkr = bookings
      .filter((b) => b.status !== 'cancelled')
      .reduce((sum, b) => sum + b.pricing.totalPkr, 0);

    const activeBookingsCount = bookings.filter(
      (b) => b.status === 'confirmed' || b.status === 'active' || b.status === 'pending'
    ).length;

    const availableVehiclesCount = vehicles.filter((v) => v.status === 'available').length;

    res.json({
      vehicles,
      bookings,
      inquiries,
      siteConfig: getSiteConfig(),
      metrics: {
        totalFleet: vehicles.length,
        availableVehicles: availableVehiclesCount,
        maintenanceVehicles: vehicles.length - availableVehiclesCount,
        activeBookings: activeBookingsCount,
        totalBookings: bookings.length,
        totalRevenuePkr: activeRevenuePkr,
        newInquiries: inquiries.filter((i) => i.status === 'new').length,
      },
    });
  });

  app.post('/api/admin/change-passcode', requireAdmin, (req, res) => {
    const body = req.body as Record<string, unknown>;
    const newPasscode = String(body.newPasscode || '').trim();
    if (newPasscode.length < 6) {
      res.status(400).json({ error: 'New passcode must be at least 6 characters.' });
      return;
    }
    const result = rotateAdminPasscode(newPasscode);
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.json({ updated: true });
  });

  app.patch('/api/admin/site-config', requireAdmin, (req, res) => {
    const body = req.body as Partial<SiteConfig>;
    if (typeof body.logoUrl === 'string' && !isSafeLogoUrl(body.logoUrl)) {
      res.status(400).json({
        error: 'Invalid logo image URL. Use an https:// link or upload a PNG/JPG/WebP image.',
      });
      return;
    }
    const imageFields: Array<keyof SiteConfig> = [
      'heroImage',
      'experienceMainImage',
      'experienceSecondaryImageOne',
      'experienceSecondaryImageTwo',
      'whyChooseImage',
      'aboutImage',
    ];
    for (const field of imageFields) {
      const val = body[field];
      if (typeof val === 'string' && !isSafeMediaUrl(val)) {
        res.status(400).json({ error: `Invalid image URL for ${field}.` });
        return;
      }
    }
    if (Array.isArray(body.destinations)) {
      for (const dest of body.destinations) {
        if (dest.image && !isSafeMediaUrl(dest.image)) {
          res.status(400).json({ error: 'Invalid destination image URL.' });
          return;
        }
      }
    }
    if (Array.isArray(body.services)) {
      for (const svc of body.services) {
        if (svc.image && !isSafeMediaUrl(svc.image)) {
          res.status(400).json({ error: 'Invalid service image URL.' });
          return;
        }
      }
    }
    if (Array.isArray(body.branches)) {
      for (const br of body.branches) {
        if (br.image && !isSafeMediaUrl(br.image)) {
          res.status(400).json({ error: 'Invalid branch image URL.' });
          return;
        }
      }
    }
    const updated = updateSiteConfig(body);
    res.json({ siteConfig: updated });
  });

  app.post('/api/admin/site-config/reset', requireAdmin, (_req, res) => {
    const siteConfig = resetSiteConfig();
    res.json({ siteConfig });
  });

  app.post('/api/admin/vehicles', requireAdmin, (req, res) => {
    const body = req.body as Record<string, unknown>;
    const name = String(body.name || '').trim();
    const brand = String(body.brand || '').trim();
    const category = String(body.category || 'Luxury') as VehicleCategory;
    const dailyRatePkr = Number(body.dailyRatePkr || 0);
    const monthlyRatePkr = Number(body.monthlyRatePkr || dailyRatePkr * 20);
    const chauffeurFeePerDayPkr = Number(body.chauffeurFeePerDayPkr || 12000);
    const modelYear = Number(body.modelYear || 2025);
    const seats = Number(body.seats || 4);
    const luggage = Number(body.luggage || 3);

    if (!name || !brand || dailyRatePkr < 5000) {
      res.status(400).json({ error: 'Vehicle name, brand, and valid daily rate are required.' });
      return;
    }

    const locations = Array.isArray(body.locations)
      ? body.locations.map(String)
      : ['Islamabad', 'Lahore', 'Karachi'];
    const rentalTypes = Array.isArray(body.rentalTypes)
      ? (body.rentalTypes.map(String) as RentalType[])
      : (['With Driver', 'Airport Transfer', 'Daily Rental'] as RentalType[]);

    const imageRaw = typeof body.image === 'string' ? body.image.trim() : '';
    const safeImage =
      imageRaw && isSafeMediaUrl(imageRaw)
        ? imageRaw
        : '/src/assets/images/fleet_lexus_es_1796215423089.jpg';

    const vehicle = addVehicle({
      name,
      brand,
      modelYear,
      category,
      image: safeImage,
      dailyRatePkr,
      monthlyRatePkr,
      chauffeurFeePerDayPkr,
      transmission: String(body.transmission || '8-Speed Automatic'),
      fuelType: String(body.fuelType || 'Hybrid'),
      seats,
      engine: String(body.engine || '3.0L V6 Turbo'),
      horsepower: String(body.horsepower || '350 hp'),
      luggage,
      color: String(body.color || 'Obsidian Black'),
      description: String(
        body.description || 'Executive vehicle maintained to ROYAL DRIVE concierge standards.'
      ),
      features: Array.isArray(body.features)
        ? body.features.map(String)
        : ['Nappa Leather', 'Climate Control', 'Privacy Glass'],
      locations,
      rentalTypes,
      status: 'available',
      featured: Boolean(body.featured),
    });

    res.status(201).json({ vehicle });
  });

  app.patch('/api/admin/vehicles/:id', requireAdmin, (req, res) => {
    const body = req.body as Record<string, unknown>;
    const patch: Record<string, unknown> = {};
    if (typeof body.name === 'string' && body.name.trim()) patch.name = body.name.trim();
    if (typeof body.brand === 'string' && body.brand.trim()) patch.brand = body.brand.trim();
    if (typeof body.category === 'string') patch.category = body.category as VehicleCategory;
    if (typeof body.modelYear === 'number' && body.modelYear >= 2000) {
      patch.modelYear = body.modelYear;
    }
    if (typeof body.image === 'string' && isSafeMediaUrl(body.image)) {
      patch.image = body.image.trim();
    }
    if (typeof body.engine === 'string' && body.engine.trim()) patch.engine = body.engine.trim();
    if (typeof body.horsepower === 'string' && body.horsepower.trim()) {
      patch.horsepower = body.horsepower.trim();
    }
    if (typeof body.transmission === 'string' && body.transmission.trim()) {
      patch.transmission = body.transmission.trim();
    }
    if (typeof body.fuelType === 'string' && body.fuelType.trim()) {
      patch.fuelType = body.fuelType.trim();
    }
    if (typeof body.seats === 'number' && body.seats >= 1) patch.seats = body.seats;
    if (typeof body.luggage === 'number' && body.luggage >= 0) patch.luggage = body.luggage;
    if (typeof body.color === 'string' && body.color.trim()) patch.color = body.color.trim();
    if (typeof body.description === 'string' && body.description.trim()) {
      patch.description = body.description.trim();
    }
    if (Array.isArray(body.features)) patch.features = body.features.map(String);
    if (body.status === 'available' || body.status === 'maintenance') {
      patch.status = body.status;
    }
    if (typeof body.dailyRatePkr === 'number' && body.dailyRatePkr >= 5000) {
      patch.dailyRatePkr = body.dailyRatePkr;
    }
    if (typeof body.monthlyRatePkr === 'number' && body.monthlyRatePkr >= 50000) {
      patch.monthlyRatePkr = body.monthlyRatePkr;
    }
    if (typeof body.chauffeurFeePerDayPkr === 'number' && body.chauffeurFeePerDayPkr >= 0) {
      patch.chauffeurFeePerDayPkr = body.chauffeurFeePerDayPkr;
    }
    if (typeof body.featured === 'boolean') {
      patch.featured = body.featured;
    }
    if (Array.isArray(body.locations)) {
      patch.locations = body.locations.map(String);
    }
    if (Array.isArray(body.rentalTypes)) {
      patch.rentalTypes = body.rentalTypes.map(String) as RentalType[];
    }

    const updated = updateVehicle(req.params.id, patch);
    if (!updated) {
      res.status(404).json({ error: 'Vehicle not found.' });
      return;
    }
    res.json({ vehicle: updated });
  });

  app.delete('/api/admin/vehicles/:id', requireAdmin, (req, res) => {
    const result = deleteVehicle(req.params.id);
    if (!result.ok) {
      res.status(400).json({ error: result.reason });
      return;
    }
    res.json({ deleted: true });
  });

  app.patch('/api/admin/bookings/:id', requireAdmin, (req, res) => {
    const body = req.body as Record<string, unknown>;
    const status = body.status as
      | 'pending'
      | 'confirmed'
      | 'active'
      | 'completed'
      | 'cancelled'
      | undefined;
    const assignedChauffeur =
      body.assignedChauffeur !== undefined ? String(body.assignedChauffeur) : undefined;

    const updated = updateBooking(req.params.id, { status, assignedChauffeur });
    if (!updated) {
      res.status(404).json({ error: 'Booking not found.' });
      return;
    }
    res.json({ booking: updated });
  });

  app.patch('/api/admin/inquiries/:id', requireAdmin, (req, res) => {
    const body = req.body as Record<string, unknown>;
    const status = body.status as 'new' | 'responded' | 'archived';
    if (!['new', 'responded', 'archived'].includes(status)) {
      res.status(400).json({ error: 'Invalid inquiry status.' });
      return;
    }
    const updated = updateInquiryStatus(req.params.id, status);
    if (!updated) {
      res.status(404).json({ error: 'Inquiry not found.' });
      return;
    }
    res.json({ inquiry: updated });
  });

  // Mount Vite dev middleware or static dist
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ROYAL DRIVE server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start ROYAL DRIVE server:', err);
  process.exit(1);
});
