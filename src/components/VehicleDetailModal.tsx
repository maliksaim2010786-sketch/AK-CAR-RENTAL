import React from 'react';
import { Check, MapPin, X } from 'lucide-react';
import { motion } from 'motion/react';
import { formatMoney } from '../lib/format.ts';
import type { CurrencyCode, Vehicle } from '../types.ts';
import { VehicleVisual } from './VehicleVisual.tsx';

interface VehicleDetailModalProps {
  vehicle: Vehicle | null;
  currency: CurrencyCode;
  onClose: () => void;
  onReserve: (vehicle: Vehicle) => void;
}

export const VehicleDetailModal: React.FC<VehicleDetailModalProps> = ({
  vehicle,
  currency,
  onClose,
  onReserve,
}) => {
  if (!vehicle) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={vehicle.name}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        className="relative w-full max-w-4xl bg-[#171A20] border border-white/12 rounded-2xl overflow-hidden shadow-2xl my-8"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close specifications"
          className="absolute top-4 right-4 z-20 w-10 h-10 rounded-full bg-[#090B0E]/85 border border-white/15 flex items-center justify-center text-white hover:border-[#C6A15B] transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-2 items-stretch">
          <div className="relative min-h-[260px] lg:min-h-full bg-[#090B0E]">
            <VehicleVisual
              image={vehicle.image}
              name={vehicle.name}
              brand={vehicle.brand}
              category={vehicle.category}
              className="w-full h-full object-cover"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#171A20]/80 via-transparent to-transparent" />
          </div>

          <div className="p-6 sm:p-8 flex flex-col">
            <div className="flex items-center gap-2 text-xs text-[#A7A7A7]">
              <span className="text-[#C6A15B] uppercase tracking-[0.16em] font-medium">
                {vehicle.category}
              </span>
              <span aria-hidden="true">·</span>
              <span>{vehicle.brand}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{vehicle.modelYear}</span>
            </div>

            <h2 className="font-display text-2xl sm:text-3xl text-white mt-2">
              {vehicle.name}
            </h2>

            <p className="text-sm text-[#A7A7A7] mt-3 leading-relaxed">
              {vehicle.description}
            </p>

            {/* Technical grid */}
            <div className="grid grid-cols-2 gap-3 mt-5 py-4 border-y border-white/10 text-xs">
              <div>
                <span className="text-[#A7A7A7]">Powertrain</span>
                <p className="text-white font-medium mt-0.5">{vehicle.engine}</p>
              </div>
              <div>
                <span className="text-[#A7A7A7]">Output</span>
                <p className="text-white font-medium mt-0.5 tabular-nums">{vehicle.horsepower}</p>
              </div>
              <div>
                <span className="text-[#A7A7A7]">Transmission</span>
                <p className="text-white font-medium mt-0.5">{vehicle.transmission}</p>
              </div>
              <div>
                <span className="text-[#A7A7A7]">Cabin &amp; Luggage</span>
                <p className="text-white font-medium mt-0.5 tabular-nums">
                  {vehicle.seats} Passengers · {vehicle.luggage} Cases
                </p>
              </div>
            </div>

            {/* Features */}
            <div className="mt-5">
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#C6A15B] mb-2.5">
                Bespoke Appointments
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {vehicle.features.map((feat) => (
                  <div key={feat} className="flex items-center gap-2 text-xs text-white/90">
                    <Check className="w-3.5 h-3.5 text-[#C6A15B] shrink-0" />
                    <span>{feat}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Locations & Eligibility */}
            <div className="mt-5 text-xs text-[#A7A7A7] space-y-1.5">
              <div className="flex items-start gap-2">
                <MapPin className="w-3.5 h-3.5 text-[#C6A15B] mt-0.5 shrink-0" />
                <span>Stationed in: {vehicle.locations.join(', ')}</span>
              </div>
              <p>Eligible services: {vehicle.rentalTypes.join(' · ')}</p>
            </div>

            {/* Footer Action */}
            <div className="mt-auto pt-6 flex flex-wrap items-center justify-between gap-4 border-t border-white/10">
              <div>
                <p className="text-[11px] uppercase tracking-[0.16em] text-[#A7A7A7]">
                  Daily / Monthly Rate
                </p>
                <p className="text-lg font-semibold text-white tabular-nums mt-0.5">
                  {formatMoney(vehicle.dailyRatePkr, currency)}
                  <span className="text-xs font-normal text-[#A7A7A7]"> / day</span>
                  <span className="text-xs font-normal text-[#A7A7A7] ml-2">
                    ({formatMoney(vehicle.monthlyRatePkr, currency)} / mo)
                  </span>
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onReserve(vehicle);
                }}
                className="px-6 py-3 rounded-lg bg-[#C6A15B] hover:bg-[#DEC084] text-[#090B0E] text-xs font-bold uppercase tracking-[0.16em] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Reserve Vehicle
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
