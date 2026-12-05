export type VehicleCategory = 'Luxury' | 'SUV' | 'Executive' | 'Chauffeur';

export type RentalType =
  | 'Self Drive'
  | 'With Driver'
  | 'Airport Transfer'
  | 'Daily Rental'
  | 'Monthly Rental';

export type BookingStatus = 'pending' | 'confirmed' | 'active' | 'completed' | 'cancelled';

export type VehicleStatus = 'available' | 'maintenance';

export type CurrencyCode = 'PKR' | 'USD';

export interface Vehicle {
  id: string;
  name: string;
  brand: string;
  modelYear: number;
  category: VehicleCategory;
  image: string; // URL path or 'svg:<key>'
  dailyRatePkr: number;
  monthlyRatePkr: number;
  chauffeurFeePerDayPkr: number;
  transmission: string;
  fuelType: string;
  seats: number;
  engine: string;
  horsepower: string;
  luggage: number;
  color: string;
  description: string;
  features: string[];
  locations: string[];
  rentalTypes: RentalType[];
  status: VehicleStatus;
  featured: boolean;
}

export interface SearchCriteria {
  pickupLocation: string;
  dropoffLocation: string;
  pickupDate: string;
  pickupTime: string;
  returnDate: string;
  returnTime: string;
  rentalType: RentalType;
  category?: VehicleCategory | 'All';
}

export interface PriceBreakdown {
  days: number;
  baseRatePkr: number;
  chauffeurFeePkr: number;
  intercityFeePkr: number;
  airportFeePkr: number;
  discountPkr: number;
  totalPkr: number;
  totalUsd: number;
}

export interface AvailableVehicleResult {
  vehicle: Vehicle;
  pricing: PriceBreakdown;
}

export interface Booking {
  id: string;
  reference: string;
  vehicleId: string;
  vehicleName: string;
  vehicleCategory: VehicleCategory;
  userId?: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  customerIdNumber: string; // CNIC or Passport
  isInternational: boolean;
  pickupLocation: string;
  dropoffLocation: string;
  pickupDate: string;
  pickupTime: string;
  returnDate: string;
  returnTime: string;
  pickupISO: string;
  returnISO: string;
  rentalType: RentalType;
  flightNumber?: string;
  specialRequests?: string;
  assignedChauffeur?: string;
  pricing: PriceBreakdown;
  status: BookingStatus;
  createdAt: string;
}

export interface Inquiry {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  subject: string;
  message: string;
  status: 'new' | 'responded' | 'archived';
  createdAt: string;
}

export interface CustomerUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  isInternational: boolean;
  createdAt: string;
}
