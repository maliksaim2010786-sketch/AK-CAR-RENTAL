import React, { useState } from 'react';
import { Calendar, Clock, MapPin, Search, Shield } from 'lucide-react';
import type { RentalType, SearchCriteria } from '../types.ts';

interface BookingSearchPanelProps {
  locations: string[];
  rentalTypes: RentalType[];
  initialCriteria: SearchCriteria;
  onSearch: (criteria: SearchCriteria) => void;
  searching: boolean;
  errorMessage?: string | null;
}

export const BookingSearchPanel: React.FC<BookingSearchPanelProps> = ({
  locations,
  rentalTypes,
  initialCriteria,
  onSearch,
  searching,
  errorMessage,
}) => {
  const [form, setForm] = useState<SearchCriteria>(initialCriteria);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch(form);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full bg-[#171A20]/95 backdrop-blur-xl border border-white/12 rounded-2xl p-5 sm:p-7 shadow-[0_28px_70px_rgba(0,0,0,0.65)]"
      aria-label="Vehicle Availability Search"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 mb-5 border-b border-white/10">
        <div>
          <p className="text-[11px] uppercase tracking-[0.24em] text-[#C6A15B]">
            Real-Time Fleet Dispatch
          </p>
          <h2 className="font-display text-xl sm:text-2xl text-white mt-0.5">
            Reserve Your Chauffeur or Self-Drive Vehicle
          </h2>
        </div>

        {/* Rental Type Selector */}
        <div className="flex flex-wrap items-center gap-1.5 bg-[#090B0E] p-1 rounded-xl border border-white/10">
          {rentalTypes.map((type) => {
            const active = form.rentalType === type;
            return (
              <button
                key={type}
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, rentalType: type }))}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#C6A15B] text-[#090B0E] font-semibold'
                    : 'text-[#A7A7A7] hover:text-white'
                }`}
              >
                {type}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
        {/* Pickup Location */}
        <label className="flex flex-col gap-1.5">
          <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] text-[#A7A7A7]">
            <MapPin className="w-3.5 h-3.5 text-[#C6A15B]" />
            Pickup Location
          </span>
          <select
            value={form.pickupLocation}
            onChange={(e) => setForm((prev) => ({ ...prev, pickupLocation: e.target.value }))}
            className="h-11 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-sm text-white focus:border-[#C6A15B] focus:outline-none"
          >
            {locations.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>
        </label>

        {/* Drop-off Location */}
        <label className="flex flex-col gap-1.5">
          <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] text-[#A7A7A7]">
            <MapPin className="w-3.5 h-3.5 text-[#C6A15B]" />
            Drop-off Location
          </span>
          <select
            value={form.dropoffLocation}
            onChange={(e) => setForm((prev) => ({ ...prev, dropoffLocation: e.target.value }))}
            className="h-11 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-sm text-white focus:border-[#C6A15B] focus:outline-none"
          >
            {locations.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>
        </label>

        {/* Pickup Date */}
        <label className="flex flex-col gap-1.5">
          <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] text-[#A7A7A7]">
            <Calendar className="w-3.5 h-3.5 text-[#C6A15B]" />
            Pickup Date
          </span>
          <input
            type="date"
            value={form.pickupDate}
            min={new Date().toISOString().slice(0, 10)}
            onChange={(e) => setForm((prev) => ({ ...prev, pickupDate: e.target.value }))}
            className="h-11 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-sm text-white tabular-nums focus:border-[#C6A15B] focus:outline-none"
            required
          />
        </label>

        {/* Pickup Time */}
        <label className="flex flex-col gap-1.5">
          <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] text-[#A7A7A7]">
            <Clock className="w-3.5 h-3.5 text-[#C6A15B]" />
            Pickup Time
          </span>
          <input
            type="time"
            value={form.pickupTime}
            onChange={(e) => setForm((prev) => ({ ...prev, pickupTime: e.target.value }))}
            className="h-11 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-sm text-white tabular-nums focus:border-[#C6A15B] focus:outline-none"
            required
          />
        </label>

        {/* Return Date */}
        <label className="flex flex-col gap-1.5">
          <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] text-[#A7A7A7]">
            <Calendar className="w-3.5 h-3.5 text-[#C6A15B]" />
            Return Date
          </span>
          <input
            type="date"
            value={form.returnDate}
            min={form.pickupDate}
            onChange={(e) => setForm((prev) => ({ ...prev, returnDate: e.target.value }))}
            className="h-11 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-sm text-white tabular-nums focus:border-[#C6A15B] focus:outline-none"
            required
          />
        </label>

        {/* Return Time */}
        <label className="flex flex-col gap-1.5">
          <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] text-[#A7A7A7]">
            <Clock className="w-3.5 h-3.5 text-[#C6A15B]" />
            Return Time
          </span>
          <input
            type="time"
            value={form.returnTime}
            onChange={(e) => setForm((prev) => ({ ...prev, returnTime: e.target.value }))}
            className="h-11 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-sm text-white tabular-nums focus:border-[#C6A15B] focus:outline-none"
            required
          />
        </label>
      </div>

      <div className="mt-5 pt-4 border-t border-white/8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-xs text-[#A7A7A7]">
          <Shield className="w-4 h-4 text-[#C6A15B] shrink-0" />
          <span>
            Live server-verified inventory · Unavailable &amp; conflicting vehicles automatically excluded
          </span>
        </div>

        <button
          type="submit"
          disabled={searching}
          className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-lg bg-[#C6A15B] hover:bg-[#DEC084] disabled:opacity-60 text-[#090B0E] text-xs font-bold tracking-[0.18em] uppercase transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Search className="w-4 h-4" />
          <span>{searching ? 'Checking Availability...' : 'Search Available Cars'}</span>
        </button>
      </div>

      {errorMessage && (
        <p className="mt-3 text-xs text-rose-400" role="alert">
          {errorMessage}
        </p>
      )}
    </form>
  );
};
