import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { formatMoney } from '../lib/format.ts';
import type { CurrencyCode, PriceBreakdown, Vehicle } from '../types.ts';
import { VehicleVisual } from './VehicleVisual.tsx';

interface VehicleCardProps {
  vehicle: Vehicle;
  currency: CurrencyCode;
  tripPricing?: PriceBreakdown;
  onInspect: (vehicle: Vehicle) => void;
  onReserve: (vehicle: Vehicle) => void;
}

export const VehicleCard: React.FC<VehicleCardProps> = ({
  vehicle,
  currency,
  tripPricing,
  onInspect,
  onReserve,
}) => {
  return (
    <article className="group flex flex-col bg-[#171A20] border border-white/10 rounded-xl overflow-hidden transition-transform duration-300 hover:-translate-y-0.5 hover:border-[#C6A15B]/45">
      {/* Visual container */}
      <button
        type="button"
        onClick={() => onInspect(vehicle)}
        className="relative aspect-[4/3] w-full overflow-hidden bg-[#090B0E] cursor-pointer text-left"
      >
        <VehicleVisual
          image={vehicle.image}
          name={vehicle.name}
          brand={vehicle.brand}
          category={vehicle.category}
          className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#171A20] via-transparent to-black/20 opacity-75" />
      </button>

      {/* Body */}
      <div className="flex flex-1 flex-col p-6">
        {/* Clean unboxed metadata row (zero pills) */}
        <div className="flex items-center gap-2 text-xs text-[#A7A7A7]">
          <span className="text-[#C6A15B] font-medium uppercase tracking-[0.14em]">
            {vehicle.category}
          </span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{vehicle.modelYear}</span>
          <span aria-hidden="true">·</span>
          <span className="truncate">{vehicle.locations.slice(0, 2).join(', ')}</span>
        </div>

        <h3 className="font-display text-xl font-medium text-white mt-2 leading-snug">
          {vehicle.name}
        </h3>

        <p className="text-sm text-[#A7A7A7] mt-2 line-clamp-2 leading-relaxed">
          {vehicle.description}
        </p>

        {/* Clean technical specification line */}
        <div className="mt-4 pt-4 border-t border-white/8 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#A7A7A7]">
          <span>{vehicle.seats} Seats</span>
          <span aria-hidden="true">·</span>
          <span>{vehicle.engine}</span>
          <span aria-hidden="true">·</span>
          <span>{vehicle.transmission}</span>
        </div>

        {/* Pricing + CTAs */}
        <div className="mt-auto pt-5 flex items-end justify-between gap-4">
          <div>
            {tripPricing ? (
              <>
                <p className="text-[11px] uppercase tracking-[0.16em] text-[#A7A7A7]">
                  {tripPricing.days} {tripPricing.days === 1 ? 'Day' : 'Days'} Total
                </p>
                <p className="text-lg font-semibold text-white tabular-nums mt-0.5">
                  {formatMoney(
                    currency === 'USD' ? tripPricing.totalPkr : tripPricing.totalPkr,
                    currency
                  )}
                </p>
              </>
            ) : (
              <>
                <p className="text-[11px] uppercase tracking-[0.16em] text-[#A7A7A7]">
                  Daily Tariff
                </p>
                <p className="text-lg font-semibold text-white tabular-nums mt-0.5">
                  {formatMoney(vehicle.dailyRatePkr, currency)}
                  <span className="text-xs font-normal text-[#A7A7A7]"> / day</span>
                </p>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onInspect(vehicle)}
              className="px-3.5 py-2 text-xs font-medium text-white border border-white/15 rounded-lg hover:border-[#C6A15B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Details
            </button>
            <button
              type="button"
              onClick={() => onReserve(vehicle)}
              className="inline-flex items-center gap-1 px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] bg-[#C6A15B] text-[#090B0E] rounded-lg hover:bg-[#DEC084] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Reserve</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};
