import React, { useMemo, useState } from 'react';
import { CheckCircle2, Globe2, ShieldCheck, X } from 'lucide-react';
import { motion } from 'motion/react';
import { formatDisplayDate, formatMoney, PKR_PER_USD } from '../lib/format.ts';
import type {
  Booking,
  CurrencyCode,
  CustomerUser,
  RentalType,
  SearchCriteria,
  Vehicle,
} from '../types.ts';
import { VehicleVisual } from './VehicleVisual.tsx';

interface BookingModalProps {
  isOpen: boolean;
  vehicles: Vehicle[];
  selectedVehicle: Vehicle | null;
  locations: string[];
  initialCriteria: SearchCriteria;
  currency: CurrencyCode;
  currentUser: CustomerUser | null;
  authToken: string | null;
  onClose: () => void;
  onBookingCreated: (booking: Booking) => void;
}

export const BookingModal: React.FC<BookingModalProps> = ({
  isOpen,
  vehicles,
  selectedVehicle,
  locations,
  initialCriteria,
  currency,
  currentUser,
  authToken,
  onClose,
  onBookingCreated,
}) => {
  const defaultVehicle =
    selectedVehicle || vehicles.find((v) => v.status === 'available') || vehicles[0];

  const [vehicleId, setVehicleId] = useState(defaultVehicle?.id || '');
  const [pickupLocation, setPickupLocation] = useState(initialCriteria.pickupLocation);
  const [dropoffLocation, setDropoffLocation] = useState(initialCriteria.dropoffLocation);
  const [pickupDate, setPickupDate] = useState(initialCriteria.pickupDate);
  const [pickupTime, setPickupTime] = useState(initialCriteria.pickupTime);
  const [returnDate, setReturnDate] = useState(initialCriteria.returnDate);
  const [returnTime, setReturnTime] = useState(initialCriteria.returnTime);
  const [rentalType, setRentalType] = useState<RentalType>(initialCriteria.rentalType);

  const [customerName, setCustomerName] = useState(currentUser?.name || '');
  const [customerEmail, setCustomerEmail] = useState(currentUser?.email || '');
  const [customerPhone, setCustomerPhone] = useState(currentUser?.phone || '');
  const [isInternational, setIsInternational] = useState(currentUser?.isInternational || false);
  const [customerIdNumber, setCustomerIdNumber] = useState('');
  const [flightNumber, setFlightNumber] = useState('');
  const [specialRequests, setSpecialRequests] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);

  // Keep synced when modal opens with a specific car
  React.useEffect(() => {
    if (isOpen) {
      const target = selectedVehicle || vehicles.find((v) => v.status === 'available') || vehicles[0];
      if (target) {
        setVehicleId(target.id);
        if (!target.rentalTypes.includes(initialCriteria.rentalType)) {
          setRentalType(target.rentalTypes[0] || 'With Driver');
        } else {
          setRentalType(initialCriteria.rentalType);
        }
        if (!target.locations.includes(initialCriteria.pickupLocation)) {
          setPickupLocation(target.locations[0] || locations[0]);
        } else {
          setPickupLocation(initialCriteria.pickupLocation);
        }
      }
      setDropoffLocation(initialCriteria.dropoffLocation);
      setPickupDate(initialCriteria.pickupDate);
      setPickupTime(initialCriteria.pickupTime);
      setReturnDate(initialCriteria.returnDate);
      setReturnTime(initialCriteria.returnTime);
      setError(null);
      setConfirmedBooking(null);
      if (currentUser) {
        setCustomerName(currentUser.name);
        setCustomerEmail(currentUser.email);
        setCustomerPhone(currentUser.phone);
        setIsInternational(currentUser.isInternational);
      }
    }
  }, [isOpen, selectedVehicle, vehicles, initialCriteria, locations, currentUser]);

  const activeVehicle = useMemo(
    () => vehicles.find((v) => v.id === vehicleId) || defaultVehicle,
    [vehicles, vehicleId, defaultVehicle]
  );

  // Live preview estimate matching server formula
  const estimate = useMemo(() => {
    if (!activeVehicle || !pickupDate || !returnDate) return null;
    const startMs = Date.parse(`${pickupDate}T${pickupTime || '10:00'}:00`);
    const endMs = Date.parse(`${returnDate}T${returnTime || '10:00'}:00`);
    if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs <= startMs) return null;

    const rawHours = Math.max(1, (endMs - startMs) / 3600000);
    const days =
      rentalType === 'Monthly Rental'
        ? Math.max(30, Math.ceil(rawHours / 24))
        : Math.max(1, Math.ceil(rawHours / 24));

    let baseRatePkr = 0;
    let discountPkr = 0;
    if (rentalType === 'Monthly Rental' || days >= 28) {
      baseRatePkr = activeVehicle.monthlyRatePkr * Math.max(1, Math.ceil(days / 30));
    } else {
      baseRatePkr = activeVehicle.dailyRatePkr * days;
      if (days >= 7) discountPkr = Math.round(baseRatePkr * 0.12);
      else if (days >= 3) discountPkr = Math.round(baseRatePkr * 0.05);
    }

    const chauffeurFeePkr =
      rentalType === 'With Driver' || rentalType === 'Airport Transfer'
        ? activeVehicle.chauffeurFeePerDayPkr * days
        : 0;
    const intercityFeePkr =
      dropoffLocation && pickupLocation && dropoffLocation !== pickupLocation ? 25000 : 0;
    const airportFeePkr = rentalType === 'Airport Transfer' ? 8000 : 0;
    const totalPkr = Math.max(
      0,
      baseRatePkr - discountPkr + chauffeurFeePkr + intercityFeePkr + airportFeePkr
    );
    return {
      days,
      baseRatePkr,
      discountPkr,
      chauffeurFeePkr,
      intercityFeePkr,
      airportFeePkr,
      totalPkr,
      totalUsd: Math.round(totalPkr / PKR_PER_USD),
    };
  }, [activeVehicle, pickupDate, pickupTime, returnDate, returnTime, rentalType, pickupLocation, dropoffLocation]);

  if (!isOpen || !activeVehicle) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (authToken) {
        headers.Authorization = `Bearer ${authToken}`;
      }
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          vehicleId: activeVehicle.id,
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
          flightNumber: flightNumber || undefined,
          specialRequests: specialRequests || undefined,
        }),
      });
      const data = (await res.json()) as { booking?: Booking; error?: string };
      if (!res.ok || !data.booking) {
        setError(data.error || 'Could not confirm booking. Please verify your dates.');
        return;
      }
      setConfirmedBooking(data.booking);
      onBookingCreated(data.booking);
    } catch {
      setError('Network error while confirming reservation. Please retry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Vehicle Reservation"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        className="relative w-full max-w-5xl bg-[#171A20] border border-white/12 rounded-2xl overflow-hidden shadow-2xl my-8"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close booking dialog"
          className="absolute top-4 right-4 z-20 w-10 h-10 rounded-full bg-[#090B0E]/90 border border-white/15 flex items-center justify-center text-white hover:border-[#C6A15B] transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {confirmedBooking ? (
          <div className="p-8 sm:p-12 text-center max-w-2xl mx-auto">
            <div className="w-14 h-14 rounded-full bg-[#C6A15B]/15 border border-[#C6A15B] flex items-center justify-center mx-auto text-[#C6A15B]">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <p className="text-xs uppercase tracking-[0.25em] text-[#C6A15B] mt-5">
              Reservation Confirmed
            </p>
            <h2 className="font-display text-3xl text-white mt-2">
              {confirmedBooking.vehicleName}
            </h2>
            <p className="text-sm text-[#A7A7A7] mt-2">
              Your itinerary has been locked in our live fleet ledger. Present your reference code at dispatch or airport meet-and-greet.
            </p>

            <div className="mt-7 bg-[#090B0E] border border-white/12 rounded-xl p-6 text-left space-y-3 text-sm">
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <span className="text-[#A7A7A7]">Booking Reference</span>
                <span className="font-mono text-base font-semibold text-[#C6A15B] tabular-nums">
                  {confirmedBooking.reference}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#A7A7A7]">Service Type</span>
                <span className="text-white font-medium">{confirmedBooking.rentalType}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#A7A7A7]">Route</span>
                <span className="text-white">
                  {confirmedBooking.pickupLocation} → {confirmedBooking.dropoffLocation}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#A7A7A7]">Schedule</span>
                <span className="text-white tabular-nums">
                  {formatDisplayDate(confirmedBooking.pickupDate)} ({confirmedBooking.pickupTime}) –{' '}
                  {formatDisplayDate(confirmedBooking.returnDate)} ({confirmedBooking.returnTime})
                </span>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-white/10">
                <span className="text-[#A7A7A7]">Total Tariff</span>
                <span className="text-lg font-semibold text-white tabular-nums">
                  {formatMoney(confirmedBooking.pricing.totalPkr, currency)}{' '}
                  <span className="text-xs text-[#A7A7A7] font-normal">
                    (${confirmedBooking.pricing.totalUsd.toLocaleString()} USD)
                  </span>
                </span>
              </div>
            </div>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <a
                href={`https://wa.me/923001117692?text=${encodeURIComponent(
                  `Hello ROYAL DRIVE Concierge, I have confirmed reservation ${confirmedBooking.reference} for ${confirmedBooking.vehicleName} (${confirmedBooking.pickupDate}).`
                )}`}
                target="_blank"
                rel="noreferrer"
                className="px-6 py-3 rounded-lg border border-white/20 text-white text-xs font-semibold uppercase tracking-[0.14em] hover:border-[#C6A15B] transition-colors"
              >
                Message WhatsApp Concierge
              </a>
              <button
                type="button"
                onClick={onClose}
                className="px-7 py-3 rounded-lg bg-[#C6A15B] hover:bg-[#DEC084] text-[#090B0E] text-xs font-bold uppercase tracking-[0.16em] transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left Summary Column */}
            <div className="lg:col-span-5 bg-[#090B0E] p-6 sm:p-8 border-b lg:border-b-0 lg:border-r border-white/10 flex flex-col">
              <p className="text-[11px] uppercase tracking-[0.22em] text-[#C6A15B]">
                Selected Vehicle
              </p>
              <select
                value={activeVehicle.id}
                onChange={(e) => {
                  const next = vehicles.find((v) => v.id === e.target.value);
                  setVehicleId(e.target.value);
                  if (next) {
                    if (!next.rentalTypes.includes(rentalType)) {
                      setRentalType(next.rentalTypes[0]);
                    }
                    if (!next.locations.includes(pickupLocation)) {
                      setPickupLocation(next.locations[0]);
                    }
                  }
                }}
                className="mt-2 h-11 px-3 rounded-lg bg-[#171A20] border border-white/12 text-sm text-white focus:border-[#C6A15B] focus:outline-none"
              >
                {vehicles
                  .filter((v) => v.status === 'available')
                  .map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} — {formatMoney(v.dailyRatePkr, currency)}/day
                    </option>
                  ))}
              </select>

              <div className="relative aspect-[16/10] w-full rounded-xl overflow-hidden mt-4 border border-white/10">
                <VehicleVisual
                  image={activeVehicle.image}
                  name={activeVehicle.name}
                  brand={activeVehicle.brand}
                  category={activeVehicle.category}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="mt-5 space-y-2.5 text-xs">
                <div className="flex justify-between text-[#A7A7A7]">
                  <span>Category &amp; Powertrain</span>
                  <span className="text-white">
                    {activeVehicle.category} · {activeVehicle.engine}
                  </span>
                </div>
                <div className="flex justify-between text-[#A7A7A7]">
                  <span>Stationed Cities</span>
                  <span className="text-white text-right max-w-[60%]">
                    {activeVehicle.locations.join(', ')}
                  </span>
                </div>
              </div>

              {/* Price Breakdown */}
              <div className="mt-auto pt-6 border-t border-white/10 space-y-2.5 text-sm">
                <p className="text-[11px] uppercase tracking-[0.2em] text-[#C6A15B]">
                  Tariff Breakdown
                </p>
                {estimate ? (
                  <>
                    <div className="flex justify-between text-[#A7A7A7]">
                      <span>
                        Vehicle Base ({estimate.days} {estimate.days === 1 ? 'day' : 'days'})
                      </span>
                      <span className="text-white tabular-nums">
                        {formatMoney(estimate.baseRatePkr, currency)}
                      </span>
                    </div>
                    {estimate.discountPkr > 0 && (
                      <div className="flex justify-between text-emerald-400">
                        <span>Multi-Day Privilege Discount</span>
                        <span className="tabular-nums">
                          -{formatMoney(estimate.discountPkr, currency)}
                        </span>
                      </div>
                    )}
                    {estimate.chauffeurFeePkr > 0 && (
                      <div className="flex justify-between text-[#A7A7A7]">
                        <span>Executive Chauffeur Service</span>
                        <span className="text-white tabular-nums">
                          {formatMoney(estimate.chauffeurFeePkr, currency)}
                        </span>
                      </div>
                    )}
                    {estimate.intercityFeePkr > 0 && (
                      <div className="flex justify-between text-[#A7A7A7]">
                        <span>Intercity Repositioning</span>
                        <span className="text-white tabular-nums">
                          {formatMoney(estimate.intercityFeePkr, currency)}
                        </span>
                      </div>
                    )}
                    {estimate.airportFeePkr > 0 && (
                      <div className="flex justify-between text-[#A7A7A7]">
                        <span>Airport Meet &amp; Greet Concierge</span>
                        <span className="text-white tabular-nums">
                          {formatMoney(estimate.airportFeePkr, currency)}
                        </span>
                      </div>
                    )}
                    <div className="pt-3 border-t border-white/10 flex items-baseline justify-between">
                      <span className="font-medium text-white">Total Estimated Tariff</span>
                      <div className="text-right">
                        <p className="text-xl font-semibold text-[#C6A15B] tabular-nums">
                          {formatMoney(estimate.totalPkr, currency)}
                        </p>
                        <p className="text-[11px] text-[#A7A7A7] tabular-nums">
                          ≈ ${estimate.totalUsd.toLocaleString()} USD
                        </p>
                      </div>
                    </div>
                  </>
                ) : (
                  <p className="text-xs text-rose-400">
                    Return date and time must be after pickup.
                  </p>
                )}
              </div>
            </div>

            {/* Right Form Column */}
            <form onSubmit={handleSubmit} className="lg:col-span-7 p-6 sm:p-8 space-y-5">
              <div>
                <h2 className="font-display text-2xl text-white">Complete Reservation</h2>
                <p className="text-xs text-[#A7A7A7] mt-1">
                  Instant server-verified dispatch across Pakistan &amp; international arrivals.
                </p>
              </div>

              {/* Itinerary */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] uppercase tracking-wider text-[#A7A7A7]">
                    Service Mode
                  </span>
                  <select
                    value={rentalType}
                    onChange={(e) => setRentalType(e.target.value as RentalType)}
                    className="h-10 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-xs text-white focus:border-[#C6A15B] focus:outline-none"
                  >
                    {activeVehicle.rentalTypes.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-[11px] uppercase tracking-wider text-[#A7A7A7]">
                    Pickup City
                  </span>
                  <select
                    value={pickupLocation}
                    onChange={(e) => setPickupLocation(e.target.value)}
                    className="h-10 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-xs text-white focus:border-[#C6A15B] focus:outline-none"
                  >
                    {activeVehicle.locations.map((loc) => (
                      <option key={loc} value={loc}>
                        {loc}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-[11px] uppercase tracking-wider text-[#A7A7A7]">
                    Drop-off City
                  </span>
                  <select
                    value={dropoffLocation}
                    onChange={(e) => setDropoffLocation(e.target.value)}
                    className="h-10 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-xs text-white focus:border-[#C6A15B] focus:outline-none"
                  >
                    {locations.map((loc) => (
                      <option key={loc} value={loc}>
                        {loc}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] uppercase tracking-wider text-[#A7A7A7]">
                    Pickup Date
                  </span>
                  <input
                    type="date"
                    value={pickupDate}
                    min={new Date().toISOString().slice(0, 10)}
                    onChange={(e) => setPickupDate(e.target.value)}
                    className="h-10 px-2.5 rounded-lg bg-[#090B0E] border border-white/12 text-xs text-white tabular-nums focus:border-[#C6A15B] focus:outline-none"
                    required
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] uppercase tracking-wider text-[#A7A7A7]">
                    Pickup Time
                  </span>
                  <input
                    type="time"
                    value={pickupTime}
                    onChange={(e) => setPickupTime(e.target.value)}
                    className="h-10 px-2.5 rounded-lg bg-[#090B0E] border border-white/12 text-xs text-white tabular-nums focus:border-[#C6A15B] focus:outline-none"
                    required
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] uppercase tracking-wider text-[#A7A7A7]">
                    Return Date
                  </span>
                  <input
                    type="date"
                    value={returnDate}
                    min={pickupDate}
                    onChange={(e) => setReturnDate(e.target.value)}
                    className="h-10 px-2.5 rounded-lg bg-[#090B0E] border border-white/12 text-xs text-white tabular-nums focus:border-[#C6A15B] focus:outline-none"
                    required
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] uppercase tracking-wider text-[#A7A7A7]">
                    Return Time
                  </span>
                  <input
                    type="time"
                    value={returnTime}
                    onChange={(e) => setReturnTime(e.target.value)}
                    className="h-10 px-2.5 rounded-lg bg-[#090B0E] border border-white/12 text-xs text-white tabular-nums focus:border-[#C6A15B] focus:outline-none"
                    required
                  />
                </label>
              </div>

              {/* Guest / Resident toggle */}
              <div className="flex items-center justify-between gap-4 p-3 rounded-lg bg-[#090B0E] border border-white/10">
                <div className="flex items-center gap-2 text-xs text-white">
                  <Globe2 className="w-4 h-4 text-[#C6A15B]" />
                  <span>International Traveler (Passport / IDP Support)</span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={isInternational}
                  onClick={() => setIsInternational((v) => !v)}
                  className={`px-3 py-1 rounded text-xs font-medium transition-colors cursor-pointer ${
                    isInternational
                      ? 'bg-[#C6A15B] text-[#090B0E]'
                      : 'bg-white/10 text-[#A7A7A7]'
                  }`}
                >
                  {isInternational ? 'International' : 'Pakistan Resident'}
                </button>
              </div>

              {/* Traveler Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] uppercase tracking-wider text-[#A7A7A7]">
                    Full Name *
                  </span>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Saad Bin Tariq"
                    className="h-10 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-sm text-white focus:border-[#C6A15B] focus:outline-none"
                    required
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] uppercase tracking-wider text-[#A7A7A7]">
                    Email Address *
                  </span>
                  <input
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="name@company.com"
                    className="h-10 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-sm text-white focus:border-[#C6A15B] focus:outline-none"
                    required
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] uppercase tracking-wider text-[#A7A7A7]">
                    Mobile / WhatsApp *
                  </span>
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder={isInternational ? '+44 7700 900077' : '+92 300 1234567'}
                    className="h-10 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-sm text-white focus:border-[#C6A15B] focus:outline-none"
                    required
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] uppercase tracking-wider text-[#A7A7A7]">
                    {isInternational ? 'Passport Number *' : 'CNIC Number *'}
                  </span>
                  <input
                    type="text"
                    value={customerIdNumber}
                    onChange={(e) => setCustomerIdNumber(e.target.value)}
                    placeholder={isInternational ? 'Passport No.' : '61101-XXXXXXX-X'}
                    className="h-10 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-sm text-white focus:border-[#C6A15B] focus:outline-none"
                    required
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] uppercase tracking-wider text-[#A7A7A7]">
                    Flight Number (Optional)
                  </span>
                  <input
                    type="text"
                    value={flightNumber}
                    onChange={(e) => setFlightNumber(e.target.value)}
                    placeholder="e.g. EK 614 / QR 632"
                    className="h-10 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-sm text-white focus:border-[#C6A15B] focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] uppercase tracking-wider text-[#A7A7A7]">
                    Concierge Preferences
                  </span>
                  <input
                    type="text"
                    value={specialRequests}
                    onChange={(e) => setSpecialRequests(e.target.value)}
                    placeholder="Protocol pass, child seat, Wi-Fi..."
                    className="h-10 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-sm text-white focus:border-[#C6A15B] focus:outline-none"
                  />
                </label>
              </div>

              {error && (
                <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
                  {error}
                </div>
              )}

              <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
                <span className="inline-flex items-center gap-1.5 text-xs text-[#A7A7A7]">
                  <ShieldCheck className="w-4 h-4 text-[#C6A15B]" />
                  Comprehensive insurance &amp; 24/7 roadside dispatch included
                </span>

                <button
                  type="submit"
                  disabled={submitting || !estimate}
                  className="px-7 py-3.5 rounded-lg bg-[#C6A15B] hover:bg-[#DEC084] disabled:opacity-50 text-[#090B0E] text-xs font-bold uppercase tracking-[0.16em] transition-colors cursor-pointer"
                >
                  {submitting ? 'Confirming Dispatch...' : 'Confirm Reservation'}
                </button>
              </div>
            </form>
          </div>
        )}
      </motion.div>
    </div>
  );
};
