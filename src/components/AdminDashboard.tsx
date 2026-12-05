import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Car,
  CheckCircle2,
  ClipboardList,
  Download,
  Edit3,
  KeyRound,
  LayoutTemplate,
  LogOut,
  Mail,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Trash2,
  Upload,
  Wrench,
  X,
} from 'lucide-react';
import { STUDIO_IMAGE_OPTIONS, type SiteConfig } from '../data/siteConfigDefault.ts';
import { formatDisplayDate, formatMoney } from '../lib/format.ts';
import { RoyalLogo } from './RoyalLogo.tsx';
import type {
  Booking,
  BookingStatus,
  CurrencyCode,
  Inquiry,
  RentalType,
  Vehicle,
  VehicleCategory,
} from '../types.ts';

interface AdminDashboardProps {
  adminToken: string;
  currency: CurrencyCode;
  locations: string[];
  rentalTypes: RentalType[];
  onBackToStore: () => void;
  onLogout: () => void;
  onFleetChanged: () => void;
  onSiteConfigChanged: (cfg: SiteConfig) => void;
}

interface AdminMetrics {
  totalFleet: number;
  availableVehicles: number;
  maintenanceVehicles: number;
  activeBookings: number;
  totalBookings: number;
  totalRevenuePkr: number;
  newInquiries: number;
}

interface ImagePickerFieldProps {
  label: string;
  value: string;
  onChange: (val: string) => void;
}

async function readResizedImageFile(
  file: File,
  maxDimension: number,
  preferPng: boolean
): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode image file.'));
      el.src = objectUrl;
    });
    const scale = Math.min(1, maxDimension / Math.max(img.width, img.height, 1));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable.');
    ctx.drawImage(img, 0, 0, width, height);
    const usePng = preferPng || file.type === 'image/png' || file.type === 'image/webp';
    return canvas.toDataURL(usePng ? 'image/png' : 'image/jpeg', usePng ? undefined : 0.88);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

const ImagePickerField: React.FC<ImagePickerFieldProps> = ({ label, value, onChange }) => {
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await readResizedImageFile(file, 1440, false);
      onChange(dataUrl);
    } catch {
      // Ignore invalid image files
    }
  };

  const isPreset = STUDIO_IMAGE_OPTIONS.some((o) => o.url === value);
  const displayValue = value.startsWith('data:image/') ? '' : value;

  return (
    <div className="space-y-1.5">
      <span className="block text-[11px] uppercase tracking-wider text-[#A7A7A7]">{label}</span>
      <div className="flex items-center gap-3">
        <img
          src={value}
          alt={label}
          referrerPolicy="no-referrer"
          className="w-16 h-12 rounded-lg object-cover border border-white/15 bg-[#090B0E] shrink-0"
        />
        <div className="flex-1 space-y-1.5 min-w-0">
          <div className="flex items-center gap-2">
            <select
              value={isPreset ? value : '__custom__'}
              onChange={(e) => {
                if (e.target.value !== '__custom__') {
                  onChange(e.target.value);
                }
              }}
              className="flex-1 min-w-0 h-9 px-2.5 rounded-lg bg-[#090B0E] border border-white/12 text-xs text-white focus:border-[#C6A15B] focus:outline-none"
            >
              {STUDIO_IMAGE_OPTIONS.map((opt) => (
                <option key={opt.url} value={opt.url}>
                  {opt.label}
                </option>
              ))}
              {!isPreset && (
                <option value="__custom__">
                  {value.startsWith('data:image/') ? 'Uploaded Custom Photo' : 'Custom Image URL'}
                </option>
              )}
            </select>
            <label className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-white/15 bg-[#090B0E] hover:border-[#C6A15B] text-[11px] font-medium text-white cursor-pointer shrink-0">
              <Upload className="w-3.5 h-3.5 text-[#C6A15B]" />
              <span>Upload</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          </div>
          <input
            type="text"
            value={displayValue}
            onChange={(e) => onChange(e.target.value)}
            placeholder={
              value.startsWith('data:image/')
                ? 'Using uploaded image (paste https:// URL to replace)'
                : 'Or paste https:// image URL...'
            }
            className="w-full h-8 px-2.5 rounded-lg bg-[#090B0E] border border-white/10 text-[11px] text-[#A7A7A7] focus:text-white focus:border-[#C6A15B] focus:outline-none"
          />
        </div>
      </div>
    </div>
  );
};

const ACCENT_PRESETS = [
  { name: 'Royal Gold', hex: '#C6A15B' },
  { name: 'Platinum Silver', hex: '#D4D4D8' },
  { name: 'Champagne Bronze', hex: '#D19A66' },
  { name: 'Emerald Jade', hex: '#34D399' },
];

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  adminToken,
  currency,
  locations,
  rentalTypes,
  onBackToStore,
  onLogout,
  onFleetChanged,
  onSiteConfigChanged,
}) => {
  const [section, setSection] = useState<
    'studio' | 'bookings' | 'fleet' | 'inquiries' | 'security'
  >('studio');
  const [studioTab, setStudioTab] = useState<
    'brand' | 'hero' | 'experience' | 'destinations' | 'reviews' | 'pages'
  >('brand');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [metrics, setMetrics] = useState<AdminMetrics | null>(null);
  const [siteDraft, setSiteDraft] = useState<SiteConfig | null>(null);
  const [savingSite, setSavingSite] = useState(false);

  // Filters
  const [bookingSearch, setBookingSearch] = useState('');
  const [bookingStatusFilter, setBookingStatusFilter] = useState<BookingStatus | 'all'>('all');
  const [chauffeurDrafts, setChauffeurDrafts] = useState<Record<string, string>>({});

  // Add / Edit Vehicle state
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [newVehicle, setNewVehicle] = useState({
    name: '',
    brand: '',
    category: 'Luxury' as VehicleCategory,
    modelYear: 2025,
    image: '/src/assets/images/fleet_lexus_es_1796215423089.jpg',
    dailyRatePkr: 95000,
    monthlyRatePkr: 1950000,
    chauffeurFeePerDayPkr: 12000,
    engine: '3.0L V6 Turbo',
    horsepower: '360 hp',
    seats: 5,
    transmission: '8-Speed Automatic',
    fuelType: 'Hybrid',
    description: '',
    locations: ['Islamabad', 'Lahore', 'Karachi'],
    rentalTypes: ['Self Drive', 'With Driver', 'Airport Transfer', 'Daily Rental'] as RentalType[],
  });

  // Security / passcode rotation
  const [newPasscode, setNewPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');

  const showToast = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 3500);
  };

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/overview', {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.status === 401) {
        onLogout();
        return;
      }
      const data = (await res.json()) as {
        vehicles: Vehicle[];
        bookings: Booking[];
        inquiries: Inquiry[];
        siteConfig: SiteConfig;
        metrics: AdminMetrics;
        error?: string;
      };
      if (!res.ok) {
        setError(data.error || 'Failed to load operations overview.');
        return;
      }
      setVehicles(data.vehicles);
      setBookings(data.bookings);
      setInquiries(data.inquiries);
      setSiteDraft(data.siteConfig);
      setMetrics(data.metrics);
    } catch {
      setError('Network error loading operations dashboard.');
    } finally {
      setLoading(false);
    }
  }, [adminToken, onLogout]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const filteredBookings = useMemo(() => {
    const q = bookingSearch.trim().toLowerCase();
    return bookings.filter((b) => {
      if (bookingStatusFilter !== 'all' && b.status !== bookingStatusFilter) return false;
      if (!q) return true;
      return (
        b.reference.toLowerCase().includes(q) ||
        b.customerName.toLowerCase().includes(q) ||
        b.vehicleName.toLowerCase().includes(q) ||
        b.pickupLocation.toLowerCase().includes(q)
      );
    });
  }, [bookings, bookingSearch, bookingStatusFilter]);

  const handleSaveSiteConfig = async () => {
    if (!siteDraft) return;
    setSavingSite(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/site-config', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(siteDraft),
      });
      const data = (await res.json()) as { siteConfig?: SiteConfig; error?: string };
      if (!res.ok || !data.siteConfig) {
        setError(data.error || 'Failed to publish website changes.');
        return;
      }
      setSiteDraft(data.siteConfig);
      onSiteConfigChanged(data.siteConfig);
      showToast('Website changes published live across all pages.');
    } catch {
      setError('Network error while saving website configuration.');
    } finally {
      setSavingSite(false);
    }
  };

  const handleResetSiteConfig = async () => {
    setError(null);
    const res = await fetch('/api/admin/site-config/reset', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const data = (await res.json()) as { siteConfig?: SiteConfig };
    if (res.ok && data.siteConfig) {
      setSiteDraft(data.siteConfig);
      onSiteConfigChanged(data.siteConfig);
      showToast('Restored default brand copy and imagery.');
    }
  };

  const handleExportSiteConfig = () => {
    if (!siteDraft) return;
    const blob = new Blob([JSON.stringify(siteDraft, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'site-config.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast('Exported site-config.json.');
  };

  const handleImportSiteConfig = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !siteDraft) return;
    setError(null);
    setSavingSite(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<SiteConfig>;
      const merged: SiteConfig = { ...siteDraft, ...parsed };
      const res = await fetch('/api/admin/site-config', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(merged),
      });
      const data = (await res.json()) as { siteConfig?: SiteConfig; error?: string };
      if (!res.ok || !data.siteConfig) {
        setError(data.error || 'Could not import website configuration.');
        return;
      }
      setSiteDraft(data.siteConfig);
      onSiteConfigChanged(data.siteConfig);
      showToast('Imported and published site configuration.');
    } catch {
      setError('Invalid site-config.json file.');
    } finally {
      setSavingSite(false);
    }
  };

  const handleUpdateBooking = async (
    id: string,
    patch: { status?: BookingStatus; assignedChauffeur?: string }
  ) => {
    const res = await fetch(`/api/admin/bookings/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      await loadOverview();
      showToast('Reservation updated.');
    }
  };

  const handleToggleVehicleStatus = async (vehicle: Vehicle) => {
    const nextStatus = vehicle.status === 'available' ? 'maintenance' : 'available';
    const res = await fetch(`/api/admin/vehicles/${vehicle.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      await loadOverview();
      onFleetChanged();
    }
  };

  const handleSaveEditedVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingVehicle) return;
    setError(null);
    const res = await fetch(`/api/admin/vehicles/${editingVehicle.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify(editingVehicle),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setError(data.error || 'Could not save vehicle changes.');
      return;
    }
    setEditingVehicle(null);
    await loadOverview();
    onFleetChanged();
    showToast('Vehicle details saved live.');
  };

  const handleDeleteVehicle = async (id: string) => {
    setError(null);
    const res = await fetch(`/api/admin/vehicles/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setError(data.error || 'Could not remove vehicle.');
      return;
    }
    await loadOverview();
    onFleetChanged();
    showToast('Vehicle removed from fleet.');
  };

  const handleAddVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await fetch('/api/admin/vehicles', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify(newVehicle),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setError(data.error || 'Failed to add vehicle.');
      return;
    }
    setShowAddForm(false);
    setNewVehicle((prev) => ({ ...prev, name: '', brand: '', description: '' }));
    await loadOverview();
    onFleetChanged();
    showToast('New vehicle added to fleet.');
  };

  const handleUpdateInquiry = async (id: string, status: Inquiry['status']) => {
    const res = await fetch(`/api/admin/inquiries/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await loadOverview();
    }
  };

  const handleRotatePasscode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newPasscode.trim().length < 6) {
      setError('Passcode must be at least 6 characters.');
      return;
    }
    if (newPasscode !== confirmPasscode) {
      setError('Passcodes do not match.');
      return;
    }
    const res = await fetch('/api/admin/change-passcode', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ newPasscode }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setError(data.error || 'Could not update passcode.');
      return;
    }
    setNewPasscode('');
    setConfirmPasscode('');
    showToast('Backend studio passcode updated.');
  };

  return (
    <div className="min-h-screen bg-[#090B0E] text-white flex flex-col lg:flex-row">
      {/* Left Sidebar */}
      <aside className="w-full lg:w-64 shrink-0 bg-[#111419] border-b lg:border-b-0 lg:border-r border-white/10 p-5 flex flex-col">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#C6A15B]">
            Website &amp; Fleet Studio
          </p>
          <h1 className="font-display text-xl text-white mt-1">
            {siteDraft?.brandName || 'ROYAL DRIVE'}
          </h1>
        </div>

        <nav className="mt-7 flex lg:flex-col gap-1.5 overflow-x-auto">
          <button
            type="button"
            onClick={() => setSection('studio')}
            className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
              section === 'studio'
                ? 'bg-[#C6A15B] text-[#090B0E] font-semibold'
                : 'text-[#A7A7A7] hover:text-white hover:bg-white/5'
            }`}
          >
            <LayoutTemplate className="w-4 h-4" />
            <span>Website Editor</span>
          </button>

          <button
            type="button"
            onClick={() => setSection('fleet')}
            className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
              section === 'fleet'
                ? 'bg-[#C6A15B] text-[#090B0E] font-semibold'
                : 'text-[#A7A7A7] hover:text-white hover:bg-white/5'
            }`}
          >
            <Car className="w-4 h-4" />
            <span>Fleet Inventory ({vehicles.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setSection('bookings')}
            className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
              section === 'bookings'
                ? 'bg-[#C6A15B] text-[#090B0E] font-semibold'
                : 'text-[#A7A7A7] hover:text-white hover:bg-white/5'
            }`}
          >
            <ClipboardList className="w-4 h-4" />
            <span>Reservations ({bookings.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setSection('inquiries')}
            className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
              section === 'inquiries'
                ? 'bg-[#C6A15B] text-[#090B0E] font-semibold'
                : 'text-[#A7A7A7] hover:text-white hover:bg-white/5'
            }`}
          >
            <Mail className="w-4 h-4" />
            <span>Concierge Desk ({inquiries.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setSection('security')}
            className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
              section === 'security'
                ? 'bg-[#C6A15B] text-[#090B0E] font-semibold'
                : 'text-[#A7A7A7] hover:text-white hover:bg-white/5'
            }`}
          >
            <KeyRound className="w-4 h-4" />
            <span>Access Passcode</span>
          </button>
        </nav>

        <div className="mt-6 lg:mt-auto pt-5 border-t border-white/10 flex lg:flex-col gap-2">
          <button
            type="button"
            onClick={onBackToStore}
            className="flex items-center justify-center lg:justify-start gap-2 px-3.5 py-2.5 rounded-lg border border-white/15 text-xs text-white hover:border-[#C6A15B] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>View Live Website</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="flex items-center justify-center lg:justify-start gap-2 px-3.5 py-2.5 rounded-lg text-xs text-[#A7A7A7] hover:text-rose-300 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Lock Studio</span>
          </button>
        </div>
      </aside>

      {/* Main Content Viewport */}
      <main className="flex-1 p-5 sm:p-8 max-w-7xl w-full">
        {/* Top Breadcrumb Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-white/10">
          <div className="text-xs text-[#A7A7A7]">
            <span>{siteDraft?.brandName || 'ROYAL DRIVE'}</span>
            <span className="mx-2">/</span>
            <span className="text-white capitalize">{section} Studio</span>
          </div>

          <div className="flex items-center gap-2.5">
            {section === 'studio' && siteDraft && (
              <button
                type="button"
                onClick={handleSaveSiteConfig}
                disabled={savingSite}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[#C6A15B] hover:bg-[#DEC084] text-[#090B0E] text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{savingSite ? 'Publishing...' : 'Publish Website Changes'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={loadOverview}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-white/15 text-xs text-white hover:border-[#C6A15B] cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Sync</span>
            </button>
          </div>
        </div>

        {/* Metrics Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
          <div className="p-4 rounded-xl bg-[#171A20] border border-white/10">
            <p className="text-[11px] uppercase tracking-[0.16em] text-[#A7A7A7]">
              Booked Revenue
            </p>
            <p className="text-xl font-semibold text-[#C6A15B] tabular-nums mt-1">
              {metrics ? formatMoney(metrics.totalRevenuePkr, currency) : '—'}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#171A20] border border-white/10">
            <p className="text-[11px] uppercase tracking-[0.16em] text-[#A7A7A7]">
              Active Reservations
            </p>
            <p className="text-xl font-semibold text-white tabular-nums mt-1">
              {metrics?.activeBookings ?? '—'}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#171A20] border border-white/10">
            <p className="text-[11px] uppercase tracking-[0.16em] text-[#A7A7A7]">
              Dispatch-Ready Fleet
            </p>
            <p className="text-xl font-semibold text-white tabular-nums mt-1">
              {metrics ? `${metrics.availableVehicles} / ${metrics.totalFleet}` : '—'}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#171A20] border border-white/10">
            <p className="text-[11px] uppercase tracking-[0.16em] text-[#A7A7A7]">
              Open Inquiries
            </p>
            <p className="text-xl font-semibold text-white tabular-nums mt-1">
              {metrics?.newInquiries ?? '—'}
            </p>
          </div>
        </div>

        {notice && (
          <div className="mt-5 p-3.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        {error && (
          <div className="mt-5 p-3.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
            {error}
          </div>
        )}

        {/* WEBSITE STUDIO CMS */}
        {section === 'studio' && siteDraft && (
          <section className="mt-7 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#171A20] border border-white/10">
                {(
                  [
                    ['brand', 'Brand & Contact'],
                    ['hero', 'Hero & Banner'],
                    ['experience', 'Experience & Why Us'],
                    ['destinations', 'Destinations'],
                    ['reviews', 'Customer Reviews'],
                    ['pages', 'Services, About & Hubs'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setStudioTab(id)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      studioTab === id
                        ? 'bg-[#C6A15B] text-[#090B0E] font-semibold'
                        : 'text-[#A7A7A7] hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportSiteConfig}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/15 text-xs text-white hover:border-[#C6A15B] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-[#C6A15B]" />
                  <span>Export JSON</span>
                </button>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/15 text-xs text-white hover:border-[#C6A15B] cursor-pointer">
                  <Upload className="w-3.5 h-3.5 text-[#C6A15B]" />
                  <span>Import JSON</span>
                  <input
                    type="file"
                    accept="application/json,.json"
                    onChange={handleImportSiteConfig}
                    className="hidden"
                  />
                </label>
                <button
                  type="button"
                  onClick={handleResetSiteConfig}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/15 text-xs text-[#A7A7A7] hover:text-white cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Restore Defaults</span>
                </button>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#171A20] border border-[#C6A15B]/25 text-xs text-[#A7A7A7] leading-relaxed">
              Changes published here save directly to the active host server. Because AI Studio and
              your Vercel link run on separate servers, use <strong className="text-white">Export JSON</strong>{' '}
              and <strong className="text-white">Import JSON</strong> (or redeploy updated code) to
              sync edits between them.
            </div>

            {/* 1. Brand & Contact */}
            {studioTab === 'brand' && (
              <div className="p-6 rounded-2xl bg-[#171A20] border border-white/10 space-y-6">
                <h2 className="font-display text-2xl text-white">
                  Website Logo, Brand Identity &amp; Contact Desk
                </h2>

                {/* Website Logo Studio */}
                <div className="p-5 rounded-xl bg-[#090B0E] border border-white/10 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="text-xs uppercase tracking-[0.18em] text-[#C6A15B]">
                        Website Logo
                      </p>
                      <p className="text-xs text-[#A7A7A7] mt-0.5">
                        Upload your own PNG/JPG/WebP logo or paste an image URL. Appears in the
                        navbar, footer, and opening intro.
                      </p>
                    </div>
                    <div className="px-4 py-2.5 rounded-lg bg-[#171A20] border border-white/10">
                      <RoyalLogo
                        size="md"
                        brandName={siteDraft.brandName}
                        logoUrl={siteDraft.logoUrl}
                        showLogoText={siteDraft.showLogoText}
                        accentColor={siteDraft.accentColor}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                    <div className="md:col-span-6">
                      <input
                        type="text"
                        value={
                          siteDraft.logoUrl.startsWith('data:image/') ? '' : siteDraft.logoUrl
                        }
                        onChange={(e) =>
                          setSiteDraft((p) => (p ? { ...p, logoUrl: e.target.value } : p))
                        }
                        placeholder={
                          siteDraft.logoUrl.startsWith('data:image/')
                            ? 'Using uploaded logo file (paste https:// URL to replace)'
                            : 'Paste https:// logo image URL (leave empty for Royal Crest)'
                        }
                        className="w-full h-10 px-3 rounded-lg bg-[#171A20] border border-white/12 text-xs text-white focus:border-[#C6A15B] focus:outline-none"
                      />
                    </div>

                    <div className="md:col-span-6 flex flex-wrap items-center gap-2.5">
                      <label className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-[#C6A15B] hover:bg-[#DEC084] text-[#090B0E] text-xs font-bold uppercase tracking-wider cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload Logo Image</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            e.target.value = '';
                            if (!file) return;
                            try {
                              const dataUrl = await readResizedImageFile(file, 560, true);
                              setSiteDraft((p) => (p ? { ...p, logoUrl: dataUrl } : p));
                              showToast(
                                'Logo loaded into preview. Click "Publish Website Changes" to save live.'
                              );
                            } catch {
                              setError('Could not process selected logo image.');
                            }
                          }}
                          className="hidden"
                        />
                      </label>

                      {siteDraft.logoUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setSiteDraft((p) => (p ? { ...p, logoUrl: '' } : p))
                          }
                          className="h-10 px-3.5 rounded-lg border border-white/15 text-xs text-[#A7A7A7] hover:text-white cursor-pointer"
                        >
                          Use Default Crest
                        </button>
                      )}

                      <label className="inline-flex items-center gap-2 text-xs text-[#A7A7A7] ml-auto cursor-pointer">
                        <input
                          type="checkbox"
                          checked={siteDraft.showLogoText}
                          onChange={(e) =>
                            setSiteDraft((p) =>
                              p ? { ...p, showLogoText: e.target.checked } : p
                            )
                          }
                          className="accent-[#C6A15B]"
                        />
                        <span>Show Brand Text</span>
                      </label>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="flex flex-col gap-1.5 text-xs">
                    <span className="text-[#A7A7A7] uppercase tracking-wider">Brand Name</span>
                    <input
                      type="text"
                      value={siteDraft.brandName}
                      onChange={(e) =>
                        setSiteDraft((p) => (p ? { ...p, brandName: e.target.value } : p))
                      }
                      className="h-10 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-white"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5 text-xs">
                    <span className="text-[#A7A7A7] uppercase tracking-wider">Brand Tagline</span>
                    <input
                      type="text"
                      value={siteDraft.tagline}
                      onChange={(e) =>
                        setSiteDraft((p) => (p ? { ...p, tagline: e.target.value } : p))
                      }
                      className="h-10 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-white"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5 text-xs">
                    <span className="text-[#A7A7A7] uppercase tracking-wider">
                      WhatsApp Digits (e.g. 923001117692)
                    </span>
                    <input
                      type="text"
                      value={siteDraft.whatsappNumber}
                      onChange={(e) =>
                        setSiteDraft((p) => (p ? { ...p, whatsappNumber: e.target.value } : p))
                      }
                      className="h-10 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-white font-mono"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5 text-xs">
                    <span className="text-[#A7A7A7] uppercase tracking-wider">
                      Support Phone Display
                    </span>
                    <input
                      type="text"
                      value={siteDraft.contactPhone}
                      onChange={(e) =>
                        setSiteDraft((p) => (p ? { ...p, contactPhone: e.target.value } : p))
                      }
                      className="h-10 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-white"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5 text-xs">
                    <span className="text-[#A7A7A7] uppercase tracking-wider">Concierge Email</span>
                    <input
                      type="email"
                      value={siteDraft.contactEmail}
                      onChange={(e) =>
                        setSiteDraft((p) => (p ? { ...p, contactEmail: e.target.value } : p))
                      }
                      className="h-10 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-white"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5 text-xs">
                    <span className="text-[#A7A7A7] uppercase tracking-wider">
                      Headquarters Address
                    </span>
                    <input
                      type="text"
                      value={siteDraft.headquartersAddress}
                      onChange={(e) =>
                        setSiteDraft((p) =>
                          p ? { ...p, headquartersAddress: e.target.value } : p
                        )
                      }
                      className="h-10 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-white"
                    />
                  </label>
                </div>

                {/* Accent Color Picker & Intro Toggle */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-white/10">
                  <div className="space-y-2">
                    <span className="block text-xs text-[#A7A7A7] uppercase tracking-wider">
                      Luxury Accent Color
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      {ACCENT_PRESETS.map((preset) => (
                        <button
                          key={preset.hex}
                          type="button"
                          onClick={() =>
                            setSiteDraft((p) => (p ? { ...p, accentColor: preset.hex } : p))
                          }
                          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs cursor-pointer ${
                            siteDraft.accentColor.toLowerCase() === preset.hex.toLowerCase()
                              ? 'border-white bg-white/10 text-white'
                              : 'border-white/12 text-[#A7A7A7]'
                          }`}
                        >
                          <span
                            className="w-3 h-3 rounded-full"
                            style={{ backgroundColor: preset.hex }}
                          />
                          <span>{preset.name}</span>
                        </button>
                      ))}
                      <input
                        type="color"
                        value={siteDraft.accentColor}
                        onChange={(e) =>
                          setSiteDraft((p) => (p ? { ...p, accentColor: e.target.value } : p))
                        }
                        className="w-9 h-8 rounded bg-transparent cursor-pointer"
                        title="Custom accent color"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-4 rounded-xl bg-[#090B0E] border border-white/10">
                    <div>
                      <p className="text-xs font-medium text-white">Cinematic Opening Intro</p>
                      <p className="text-[11px] text-[#A7A7A7]">
                        Play 2.5s branded reveal once per visitor session
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={siteDraft.showIntroAnimation}
                      onChange={(e) =>
                        setSiteDraft((p) =>
                          p ? { ...p, showIntroAnimation: e.target.checked } : p
                        )
                      }
                      className="w-4 h-4 accent-[#C6A15B] cursor-pointer"
                    />
                  </div>
                </div>

                <label className="flex flex-col gap-1.5 text-xs">
                  <span className="text-[#A7A7A7] uppercase tracking-wider">Footer Summary</span>
                  <textarea
                    rows={2}
                    value={siteDraft.footerSummary}
                    onChange={(e) =>
                      setSiteDraft((p) => (p ? { ...p, footerSummary: e.target.value } : p))
                    }
                    className="p-3 rounded-lg bg-[#090B0E] border border-white/12 text-white resize-none"
                  />
                </label>
              </div>
            )}

            {/* 2. Hero & Banner */}
            {studioTab === 'hero' && (
              <div className="p-6 rounded-2xl bg-[#171A20] border border-white/10 space-y-5">
                <h2 className="font-display text-2xl text-white">Hero Showcase &amp; Fleet Header</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="flex flex-col gap-1.5 text-xs sm:col-span-2">
                    <span className="text-[#A7A7A7] uppercase tracking-wider">Hero Eyebrow Kicker</span>
                    <input
                      type="text"
                      value={siteDraft.heroKicker}
                      onChange={(e) =>
                        setSiteDraft((p) => (p ? { ...p, heroKicker: e.target.value } : p))
                      }
                      className="h-10 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-white"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5 text-xs sm:col-span-2">
                    <span className="text-[#A7A7A7] uppercase tracking-wider">
                      Main Hero Heading (Word-by-Word Animated)
                    </span>
                    <input
                      type="text"
                      value={siteDraft.heroTitle}
                      onChange={(e) =>
                        setSiteDraft((p) => (p ? { ...p, heroTitle: e.target.value } : p))
                      }
                      className="h-10 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-white"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5 text-xs sm:col-span-2">
                    <span className="text-[#A7A7A7] uppercase tracking-wider">Hero Description</span>
                    <textarea
                      rows={2}
                      value={siteDraft.heroDescription}
                      onChange={(e) =>
                        setSiteDraft((p) => (p ? { ...p, heroDescription: e.target.value } : p))
                      }
                      className="p-3 rounded-lg bg-[#090B0E] border border-white/12 text-white resize-none"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5 text-xs">
                    <span className="text-[#A7A7A7] uppercase tracking-wider">Primary CTA Label</span>
                    <input
                      type="text"
                      value={siteDraft.heroPrimaryCta}
                      onChange={(e) =>
                        setSiteDraft((p) => (p ? { ...p, heroPrimaryCta: e.target.value } : p))
                      }
                      className="h-10 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-white"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5 text-xs">
                    <span className="text-[#A7A7A7] uppercase tracking-wider">
                      Secondary CTA Label
                    </span>
                    <input
                      type="text"
                      value={siteDraft.heroSecondaryCta}
                      onChange={(e) =>
                        setSiteDraft((p) => (p ? { ...p, heroSecondaryCta: e.target.value } : p))
                      }
                      className="h-10 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-white"
                    />
                  </label>
                  <div className="sm:col-span-2">
                    <ImagePickerField
                      label="Hero Background Photograph"
                      value={siteDraft.heroImage}
                      onChange={(val) =>
                        setSiteDraft((p) => (p ? { ...p, heroImage: val } : p))
                      }
                    />
                  </div>
                  <label className="flex flex-col gap-1.5 text-xs">
                    <span className="text-[#A7A7A7] uppercase tracking-wider">Metric 1 Value</span>
                    <input
                      type="text"
                      value={siteDraft.heroMetricOneValue}
                      onChange={(e) =>
                        setSiteDraft((p) =>
                          p ? { ...p, heroMetricOneValue: e.target.value } : p
                        )
                      }
                      className="h-10 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-white"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5 text-xs">
                    <span className="text-[#A7A7A7] uppercase tracking-wider">Metric 1 Subtitle</span>
                    <input
                      type="text"
                      value={siteDraft.heroMetricOneLabel}
                      onChange={(e) =>
                        setSiteDraft((p) =>
                          p ? { ...p, heroMetricOneLabel: e.target.value } : p
                        )
                      }
                      className="h-10 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-white"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5 text-xs">
                    <span className="text-[#A7A7A7] uppercase tracking-wider">Metric 2 Value</span>
                    <input
                      type="text"
                      value={siteDraft.heroMetricTwoValue}
                      onChange={(e) =>
                        setSiteDraft((p) =>
                          p ? { ...p, heroMetricTwoValue: e.target.value } : p
                        )
                      }
                      className="h-10 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-white"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5 text-xs">
                    <span className="text-[#A7A7A7] uppercase tracking-wider">Metric 2 Subtitle</span>
                    <input
                      type="text"
                      value={siteDraft.heroMetricTwoLabel}
                      onChange={(e) =>
                        setSiteDraft((p) =>
                          p ? { ...p, heroMetricTwoLabel: e.target.value } : p
                        )
                      }
                      className="h-10 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-white"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5 text-xs">
                    <span className="text-[#A7A7A7] uppercase tracking-wider">
                      Fleet Section Kicker
                    </span>
                    <input
                      type="text"
                      value={siteDraft.fleetSectionKicker}
                      onChange={(e) =>
                        setSiteDraft((p) =>
                          p ? { ...p, fleetSectionKicker: e.target.value } : p
                        )
                      }
                      className="h-10 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-white"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5 text-xs">
                    <span className="text-[#A7A7A7] uppercase tracking-wider">
                      Fleet Section Heading
                    </span>
                    <input
                      type="text"
                      value={siteDraft.fleetSectionTitle}
                      onChange={(e) =>
                        setSiteDraft((p) =>
                          p ? { ...p, fleetSectionTitle: e.target.value } : p
                        )
                      }
                      className="h-10 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-white"
                    />
                  </label>
                </div>
              </div>
            )}

            {/* 3. Experience & Why Choose Us */}
            {studioTab === 'experience' && (
              <div className="space-y-6">
                <div className="p-6 rounded-2xl bg-[#171A20] border border-white/10 space-y-4">
                  <h2 className="font-display text-2xl text-white">
                    Chauffeur &amp; Luxury Experience Section
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="flex flex-col gap-1 text-xs">
                      <span className="text-[#A7A7A7]">Section Kicker</span>
                      <input
                        type="text"
                        value={siteDraft.experienceKicker}
                        onChange={(e) =>
                          setSiteDraft((p) =>
                            p ? { ...p, experienceKicker: e.target.value } : p
                          )
                        }
                        className="h-10 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-white"
                      />
                    </label>
                    <label className="flex flex-col gap-1 text-xs">
                      <span className="text-[#A7A7A7]">Section Heading</span>
                      <input
                        type="text"
                        value={siteDraft.experienceTitle}
                        onChange={(e) =>
                          setSiteDraft((p) =>
                            p ? { ...p, experienceTitle: e.target.value } : p
                          )
                        }
                        className="h-10 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-white"
                      />
                    </label>
                  </div>
                  <textarea
                    rows={3}
                    value={siteDraft.experienceDescription}
                    onChange={(e) =>
                      setSiteDraft((p) =>
                        p ? { ...p, experienceDescription: e.target.value } : p
                      )
                    }
                    className="w-full p-3 rounded-lg bg-[#090B0E] border border-white/12 text-xs text-white resize-none"
                  />
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <ImagePickerField
                      label="Main Concierge Photo"
                      value={siteDraft.experienceMainImage}
                      onChange={(val) =>
                        setSiteDraft((p) => (p ? { ...p, experienceMainImage: val } : p))
                      }
                    />
                    <ImagePickerField
                      label="Gallery Card 1"
                      value={siteDraft.experienceSecondaryImageOne}
                      onChange={(val) =>
                        setSiteDraft((p) =>
                          p ? { ...p, experienceSecondaryImageOne: val } : p
                        )
                      }
                    />
                    <ImagePickerField
                      label="Gallery Card 2"
                      value={siteDraft.experienceSecondaryImageTwo}
                      onChange={(val) =>
                        setSiteDraft((p) =>
                          p ? { ...p, experienceSecondaryImageTwo: val } : p
                        )
                      }
                    />
                  </div>
                  <div className="space-y-3 pt-2">
                    {siteDraft.experiencePoints.map((pt, idx) => (
                      <div
                        key={idx}
                        className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 rounded-xl bg-[#090B0E] border border-white/10"
                      >
                        <input
                          type="text"
                          value={pt.title}
                          onChange={(e) => {
                            const next = [...siteDraft.experiencePoints];
                            next[idx] = { ...next[idx], title: e.target.value };
                            setSiteDraft((p) => (p ? { ...p, experiencePoints: next } : p));
                          }}
                          className="h-9 px-3 rounded bg-[#171A20] border border-white/10 text-xs text-white"
                        />
                        <input
                          type="text"
                          value={pt.body}
                          onChange={(e) => {
                            const next = [...siteDraft.experiencePoints];
                            next[idx] = { ...next[idx], body: e.target.value };
                            setSiteDraft((p) => (p ? { ...p, experiencePoints: next } : p));
                          }}
                          className="sm:col-span-2 h-9 px-3 rounded bg-[#171A20] border border-white/10 text-xs text-white"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-6 rounded-2xl bg-[#171A20] border border-white/10 space-y-4">
                  <h2 className="font-display text-2xl text-white">Why Choose Us Section</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <input
                      type="text"
                      value={siteDraft.whyChooseTitle}
                      onChange={(e) =>
                        setSiteDraft((p) => (p ? { ...p, whyChooseTitle: e.target.value } : p))
                      }
                      className="h-10 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-xs text-white"
                    />
                    <input
                      type="text"
                      value={siteDraft.whyChooseSubtext}
                      onChange={(e) =>
                        setSiteDraft((p) => (p ? { ...p, whyChooseSubtext: e.target.value } : p))
                      }
                      className="h-10 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-xs text-white"
                    />
                  </div>
                  <ImagePickerField
                    label="Why Choose Us Spotlight Image"
                    value={siteDraft.whyChooseImage}
                    onChange={(val) =>
                      setSiteDraft((p) => (p ? { ...p, whyChooseImage: val } : p))
                    }
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {siteDraft.whyChoosePillars.map((pillar, idx) => (
                      <div
                        key={pillar.index}
                        className="p-3 rounded-xl bg-[#090B0E] border border-white/10 space-y-2"
                      >
                        <input
                          type="text"
                          value={pillar.title}
                          onChange={(e) => {
                            const next = [...siteDraft.whyChoosePillars];
                            next[idx] = { ...next[idx], title: e.target.value };
                            setSiteDraft((p) => (p ? { ...p, whyChoosePillars: next } : p));
                          }}
                          className="w-full h-9 px-3 rounded bg-[#171A20] border border-white/10 text-xs text-white"
                        />
                        <textarea
                          rows={2}
                          value={pillar.body}
                          onChange={(e) => {
                            const next = [...siteDraft.whyChoosePillars];
                            next[idx] = { ...next[idx], body: e.target.value };
                            setSiteDraft((p) => (p ? { ...p, whyChoosePillars: next } : p));
                          }}
                          className="w-full p-2.5 rounded bg-[#171A20] border border-white/10 text-xs text-white resize-none"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 4. Destinations */}
            {studioTab === 'destinations' && (
              <div className="p-6 rounded-2xl bg-[#171A20] border border-white/10 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <h2 className="font-display text-2xl text-white">Popular Destinations Cards</h2>
                  <button
                    type="button"
                    onClick={() =>
                      setSiteDraft((p) =>
                        p
                          ? {
                              ...p,
                              destinations: [
                                ...p.destinations,
                                {
                                  city: 'Multan',
                                  subtitle: 'Executive & Corporate Corridor',
                                  detail: 'Chauffeur and SUV dispatch on advance reservation.',
                                  image: '/src/assets/images/fleet_land_cruiser_1796214913231.jpg',
                                },
                              ],
                            }
                          : p
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#C6A15B] text-[#090B0E] text-xs font-bold uppercase cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Destination
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {siteDraft.destinations.map((dest, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-xl bg-[#090B0E] border border-white/10 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-mono text-[#C6A15B]">
                          Destination #{idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setSiteDraft((p) =>
                              p
                                ? {
                                    ...p,
                                    destinations: p.destinations.filter((_, i) => i !== idx),
                                  }
                                : p
                            )
                          }
                          className="text-xs text-rose-400 hover:underline cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                      <input
                        type="text"
                        value={dest.city}
                        onChange={(e) => {
                          const next = [...siteDraft.destinations];
                          next[idx] = { ...next[idx], city: e.target.value };
                          setSiteDraft((p) => (p ? { ...p, destinations: next } : p));
                        }}
                        placeholder="City Name"
                        className="w-full h-9 px-3 rounded bg-[#171A20] border border-white/10 text-xs text-white"
                      />
                      <input
                        type="text"
                        value={dest.subtitle}
                        onChange={(e) => {
                          const next = [...siteDraft.destinations];
                          next[idx] = { ...next[idx], subtitle: e.target.value };
                          setSiteDraft((p) => (p ? { ...p, destinations: next } : p));
                        }}
                        placeholder="Subtitle"
                        className="w-full h-9 px-3 rounded bg-[#171A20] border border-white/10 text-xs text-white"
                      />
                      <textarea
                        rows={2}
                        value={dest.detail}
                        onChange={(e) => {
                          const next = [...siteDraft.destinations];
                          next[idx] = { ...next[idx], detail: e.target.value };
                          setSiteDraft((p) => (p ? { ...p, destinations: next } : p));
                        }}
                        className="w-full p-2.5 rounded bg-[#171A20] border border-white/10 text-xs text-white resize-none"
                      />
                      <ImagePickerField
                        label="Destination Photo"
                        value={dest.image}
                        onChange={(val) => {
                          const next = [...siteDraft.destinations];
                          next[idx] = { ...next[idx], image: val };
                          setSiteDraft((p) => (p ? { ...p, destinations: next } : p));
                        }}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 5. Customer Reviews */}
            {studioTab === 'reviews' && (
              <div className="p-6 rounded-2xl bg-[#171A20] border border-white/10 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <h2 className="font-display text-2xl text-white">Customer Reviews Manager</h2>
                  <button
                    type="button"
                    onClick={() =>
                      setSiteDraft((p) =>
                        p
                          ? {
                              ...p,
                              testimonials: [
                                ...p.testimonials,
                                {
                                  quote:
                                    'Immaculate vehicle preparation and punctual airport reception.',
                                  name: 'Client Name',
                                  role: 'Executive Role',
                                  route: 'Islamabad Airport Transfer',
                                },
                              ],
                            }
                          : p
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#C6A15B] text-[#090B0E] text-xs font-bold uppercase cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Review
                  </button>
                </div>

                <div className="space-y-4">
                  {siteDraft.testimonials.map((t, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-xl bg-[#090B0E] border border-white/10 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-mono text-[#C6A15B]">Review #{idx + 1}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setSiteDraft((p) =>
                              p
                                ? {
                                    ...p,
                                    testimonials: p.testimonials.filter((_, i) => i !== idx),
                                  }
                                : p
                            )
                          }
                          className="text-xs text-rose-400 hover:underline cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                      <textarea
                        rows={2}
                        value={t.quote}
                        onChange={(e) => {
                          const next = [...siteDraft.testimonials];
                          next[idx] = { ...next[idx], quote: e.target.value };
                          setSiteDraft((p) => (p ? { ...p, testimonials: next } : p));
                        }}
                        className="w-full p-2.5 rounded bg-[#171A20] border border-white/10 text-xs text-white resize-none"
                      />
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <input
                          type="text"
                          value={t.name}
                          onChange={(e) => {
                            const next = [...siteDraft.testimonials];
                            next[idx] = { ...next[idx], name: e.target.value };
                            setSiteDraft((p) => (p ? { ...p, testimonials: next } : p));
                          }}
                          placeholder="Client Name"
                          className="h-9 px-3 rounded bg-[#171A20] border border-white/10 text-xs text-white"
                        />
                        <input
                          type="text"
                          value={t.role}
                          onChange={(e) => {
                            const next = [...siteDraft.testimonials];
                            next[idx] = { ...next[idx], role: e.target.value };
                            setSiteDraft((p) => (p ? { ...p, testimonials: next } : p));
                          }}
                          placeholder="Role / Company"
                          className="h-9 px-3 rounded bg-[#171A20] border border-white/10 text-xs text-white"
                        />
                        <input
                          type="text"
                          value={t.route}
                          onChange={(e) => {
                            const next = [...siteDraft.testimonials];
                            next[idx] = { ...next[idx], route: e.target.value };
                            setSiteDraft((p) => (p ? { ...p, testimonials: next } : p));
                          }}
                          placeholder="Route"
                          className="h-9 px-3 rounded bg-[#171A20] border border-white/10 text-xs text-white"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 6. Services, About & Locations Pages */}
            {studioTab === 'pages' && (
              <div className="space-y-6">
                <div className="p-6 rounded-2xl bg-[#171A20] border border-white/10 space-y-4">
                  <h2 className="font-display text-2xl text-white">About Us Page Content</h2>
                  <input
                    type="text"
                    value={siteDraft.aboutTitle}
                    onChange={(e) =>
                      setSiteDraft((p) => (p ? { ...p, aboutTitle: e.target.value } : p))
                    }
                    className="w-full h-10 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-xs text-white"
                  />
                  <textarea
                    rows={2}
                    value={siteDraft.aboutLead}
                    onChange={(e) =>
                      setSiteDraft((p) => (p ? { ...p, aboutLead: e.target.value } : p))
                    }
                    className="w-full p-3 rounded-lg bg-[#090B0E] border border-white/12 text-xs text-white resize-none"
                  />
                  <textarea
                    rows={2}
                    value={siteDraft.aboutBodyOne}
                    onChange={(e) =>
                      setSiteDraft((p) => (p ? { ...p, aboutBodyOne: e.target.value } : p))
                    }
                    className="w-full p-3 rounded-lg bg-[#090B0E] border border-white/12 text-xs text-white resize-none"
                  />
                  <ImagePickerField
                    label="About Us Showcase Photo"
                    value={siteDraft.aboutImage}
                    onChange={(val) =>
                      setSiteDraft((p) => (p ? { ...p, aboutImage: val } : p))
                    }
                  />
                </div>

                <div className="p-6 rounded-2xl bg-[#171A20] border border-white/10 space-y-4">
                  <h2 className="font-display text-2xl text-white">Services Page Cards</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {siteDraft.services.map((svc, idx) => (
                      <div
                        key={idx}
                        className="p-4 rounded-xl bg-[#090B0E] border border-white/10 space-y-2.5"
                      >
                        <input
                          type="text"
                          value={svc.title}
                          onChange={(e) => {
                            const next = [...siteDraft.services];
                            next[idx] = { ...next[idx], title: e.target.value };
                            setSiteDraft((p) => (p ? { ...p, services: next } : p));
                          }}
                          className="w-full h-9 px-3 rounded bg-[#171A20] border border-white/10 text-xs text-white"
                        />
                        <textarea
                          rows={2}
                          value={svc.desc}
                          onChange={(e) => {
                            const next = [...siteDraft.services];
                            next[idx] = { ...next[idx], desc: e.target.value };
                            setSiteDraft((p) => (p ? { ...p, services: next } : p));
                          }}
                          className="w-full p-2.5 rounded bg-[#171A20] border border-white/10 text-xs text-white resize-none"
                        />
                        <ImagePickerField
                          label="Service Photo"
                          value={svc.image}
                          onChange={(val) => {
                            const next = [...siteDraft.services];
                            next[idx] = { ...next[idx], image: val };
                            setSiteDraft((p) => (p ? { ...p, services: next } : p));
                          }}
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-6 rounded-2xl bg-[#171A20] border border-white/10 space-y-4">
                  <h2 className="font-display text-2xl text-white">Branch Hubs &amp; Locations</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {siteDraft.branches.map((br, idx) => (
                      <div
                        key={idx}
                        className="p-4 rounded-xl bg-[#090B0E] border border-white/10 space-y-2.5"
                      >
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={br.city}
                            onChange={(e) => {
                              const next = [...siteDraft.branches];
                              next[idx] = { ...next[idx], city: e.target.value };
                              setSiteDraft((p) => (p ? { ...p, branches: next } : p));
                            }}
                            className="h-9 px-3 rounded bg-[#171A20] border border-white/10 text-xs text-white"
                          />
                          <input
                            type="text"
                            value={br.phone}
                            onChange={(e) => {
                              const next = [...siteDraft.branches];
                              next[idx] = { ...next[idx], phone: e.target.value };
                              setSiteDraft((p) => (p ? { ...p, branches: next } : p));
                            }}
                            className="h-9 px-3 rounded bg-[#171A20] border border-white/10 text-xs text-white"
                          />
                        </div>
                        <input
                          type="text"
                          value={br.address}
                          onChange={(e) => {
                            const next = [...siteDraft.branches];
                            next[idx] = { ...next[idx], address: e.target.value };
                            setSiteDraft((p) => (p ? { ...p, branches: next } : p));
                          }}
                          className="w-full h-9 px-3 rounded bg-[#171A20] border border-white/10 text-xs text-white"
                        />
                        <ImagePickerField
                          label="Branch Photo"
                          value={br.image}
                          onChange={(val) => {
                            const next = [...siteDraft.branches];
                            next[idx] = { ...next[idx], image: val };
                            setSiteDraft((p) => (p ? { ...p, branches: next } : p));
                          }}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </section>
        )}

        {/* BOOKINGS VIEW */}
        {section === 'bookings' && (
          <section className="mt-7">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="relative flex-1 min-w-[220px] max-w-sm">
                <Search className="w-4 h-4 text-[#A7A7A7] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search reference, client, vehicle, city..."
                  value={bookingSearch}
                  onChange={(e) => setBookingSearch(e.target.value)}
                  className="w-full h-10 pl-9 pr-3 rounded-lg bg-[#171A20] border border-white/10 text-xs text-white focus:border-[#C6A15B] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#171A20] border border-white/10">
                {(['all', 'confirmed', 'active', 'pending', 'completed', 'cancelled'] as const).map(
                  (st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setBookingStatusFilter(st)}
                      className={`px-3 py-1 rounded text-xs capitalize cursor-pointer ${
                        bookingStatusFilter === st
                          ? 'bg-[#C6A15B] text-[#090B0E] font-semibold'
                          : 'text-[#A7A7A7] hover:text-white'
                      }`}
                    >
                      {st}
                    </button>
                  )
                )}
              </div>
            </div>

            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((k) => (
                  <div key={k} className="h-20 rounded-xl bg-[#171A20] animate-pulse" />
                ))}
              </div>
            ) : filteredBookings.length === 0 ? (
              <div className="p-10 rounded-xl bg-[#171A20] border border-white/10 text-center text-sm text-[#A7A7A7]">
                No reservations match the current filter.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#171A20]">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-white/10 text-[#A7A7A7] uppercase tracking-wider">
                      <th className="py-3.5 px-4">Reference</th>
                      <th className="py-3.5 px-4">Client</th>
                      <th className="py-3.5 px-4">Vehicle &amp; Mode</th>
                      <th className="py-3.5 px-4">Itinerary</th>
                      <th className="py-3.5 px-4">Chauffeur</th>
                      <th className="py-3.5 px-4 text-right">Tariff</th>
                      <th className="py-3.5 px-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/8">
                    {filteredBookings.map((b) => (
                      <tr key={b.id} className="hover:bg-white/[0.02]">
                        <td className="py-3.5 px-4 font-mono text-[#C6A15B] tabular-nums whitespace-nowrap">
                          {b.reference}
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-medium text-white">{b.customerName}</p>
                          <p className="text-[#A7A7A7]">{b.customerPhone}</p>
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="text-white">{b.vehicleName}</p>
                          <p className="text-[#A7A7A7]">{b.rentalType}</p>
                        </td>
                        <td className="py-3.5 px-4 tabular-nums">
                          <p className="text-white">
                            {b.pickupLocation} → {b.dropoffLocation}
                          </p>
                          <p className="text-[#A7A7A7]">
                            {formatDisplayDate(b.pickupDate)} – {formatDisplayDate(b.returnDate)}
                          </p>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              placeholder="Assign chauffeur..."
                              value={
                                chauffeurDrafts[b.id] !== undefined
                                  ? chauffeurDrafts[b.id]
                                  : b.assignedChauffeur || ''
                              }
                              onChange={(e) =>
                                setChauffeurDrafts((p) => ({ ...p, [b.id]: e.target.value }))
                              }
                              className="w-36 h-8 px-2 rounded bg-[#090B0E] border border-white/10 text-xs text-white focus:border-[#C6A15B] focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateBooking(b.id, {
                                  assignedChauffeur:
                                    chauffeurDrafts[b.id] ?? b.assignedChauffeur ?? '',
                                })
                              }
                              className="px-2 py-1.5 rounded bg-white/10 hover:bg-[#C6A15B] hover:text-[#090B0E] text-[11px] font-medium cursor-pointer"
                            >
                              Save
                            </button>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right font-semibold text-white tabular-nums whitespace-nowrap">
                          {formatMoney(b.pricing.totalPkr, currency)}
                        </td>
                        <td className="py-3.5 px-4">
                          <select
                            value={b.status}
                            onChange={(e) =>
                              handleUpdateBooking(b.id, {
                                status: e.target.value as BookingStatus,
                              })
                            }
                            className="h-8 px-2 rounded bg-[#090B0E] border border-white/12 text-xs text-white capitalize focus:border-[#C6A15B] focus:outline-none"
                          >
                            <option value="pending">pending</option>
                            <option value="confirmed">confirmed</option>
                            <option value="active">active</option>
                            <option value="completed">completed</option>
                            <option value="cancelled">cancelled</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* FLEET MANAGEMENT VIEW */}
        {section === 'fleet' && (
          <section className="mt-7 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl text-white">Fleet Registry</h2>
              <button
                type="button"
                onClick={() => {
                  setEditingVehicle(null);
                  setShowAddForm((v) => !v);
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#C6A15B] hover:bg-[#DEC084] text-[#090B0E] text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{showAddForm ? 'Cancel' : 'Add Vehicle'}</span>
              </button>
            </div>

            {/* Edit Vehicle Modal/Panel */}
            {editingVehicle && (
              <form
                onSubmit={handleSaveEditedVehicle}
                className="p-6 rounded-xl bg-[#171A20] border border-[#C6A15B]/50 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <p className="text-xs uppercase tracking-[0.18em] text-[#C6A15B]">
                    Editing: {editingVehicle.name}
                  </p>
                  <button
                    type="button"
                    onClick={() => setEditingVehicle(null)}
                    className="text-xs text-[#A7A7A7] hover:text-white inline-flex items-center gap-1 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" /> Close
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    value={editingVehicle.name}
                    onChange={(e) =>
                      setEditingVehicle((v) => (v ? { ...v, name: e.target.value } : v))
                    }
                    placeholder="Vehicle Model"
                    className="h-10 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-xs text-white"
                    required
                  />
                  <input
                    type="text"
                    value={editingVehicle.brand}
                    onChange={(e) =>
                      setEditingVehicle((v) => (v ? { ...v, brand: e.target.value } : v))
                    }
                    placeholder="Brand"
                    className="h-10 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-xs text-white"
                    required
                  />
                  <select
                    value={editingVehicle.category}
                    onChange={(e) =>
                      setEditingVehicle((v) =>
                        v ? { ...v, category: e.target.value as VehicleCategory } : v
                      )
                    }
                    className="h-10 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-xs text-white"
                  >
                    <option value="Luxury">Luxury</option>
                    <option value="SUV">SUV</option>
                    <option value="Executive">Executive</option>
                    <option value="Chauffeur">Chauffeur</option>
                  </select>
                  <input
                    type="number"
                    value={editingVehicle.dailyRatePkr}
                    onChange={(e) =>
                      setEditingVehicle((v) =>
                        v ? { ...v, dailyRatePkr: Number(e.target.value) } : v
                      )
                    }
                    placeholder="Daily Rate PKR"
                    className="h-10 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-xs text-white tabular-nums"
                  />
                  <input
                    type="number"
                    value={editingVehicle.monthlyRatePkr}
                    onChange={(e) =>
                      setEditingVehicle((v) =>
                        v ? { ...v, monthlyRatePkr: Number(e.target.value) } : v
                      )
                    }
                    placeholder="Monthly Rate PKR"
                    className="h-10 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-xs text-white tabular-nums"
                  />
                  <input
                    type="number"
                    value={editingVehicle.chauffeurFeePerDayPkr}
                    onChange={(e) =>
                      setEditingVehicle((v) =>
                        v ? { ...v, chauffeurFeePerDayPkr: Number(e.target.value) } : v
                      )
                    }
                    placeholder="Chauffeur Fee PKR/Day"
                    className="h-10 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-xs text-white tabular-nums"
                  />
                  <input
                    type="text"
                    value={editingVehicle.engine}
                    onChange={(e) =>
                      setEditingVehicle((v) => (v ? { ...v, engine: e.target.value } : v))
                    }
                    placeholder="Engine"
                    className="h-10 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-xs text-white"
                  />
                  <input
                    type="text"
                    value={editingVehicle.horsepower}
                    onChange={(e) =>
                      setEditingVehicle((v) => (v ? { ...v, horsepower: e.target.value } : v))
                    }
                    placeholder="Horsepower"
                    className="h-10 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-xs text-white"
                  />
                  <input
                    type="number"
                    value={editingVehicle.seats}
                    onChange={(e) =>
                      setEditingVehicle((v) => (v ? { ...v, seats: Number(e.target.value) } : v))
                    }
                    placeholder="Seats"
                    className="h-10 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-xs text-white"
                  />
                </div>

                <textarea
                  rows={2}
                  value={editingVehicle.description}
                  onChange={(e) =>
                    setEditingVehicle((v) => (v ? { ...v, description: e.target.value } : v))
                  }
                  className="w-full p-3 rounded-lg bg-[#090B0E] border border-white/12 text-xs text-white resize-none"
                />

                <ImagePickerField
                  label="Vehicle Studio Photo"
                  value={editingVehicle.image}
                  onChange={(val) =>
                    setEditingVehicle((v) => (v ? { ...v, image: val } : v))
                  }
                />

                <div className="space-y-2 text-xs">
                  <span className="text-[#A7A7A7] uppercase tracking-wider block">
                    Stationed Cities
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {locations.map((loc) => {
                      const checked = editingVehicle.locations.includes(loc);
                      return (
                        <label
                          key={loc}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#090B0E] border border-white/10 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setEditingVehicle((v) =>
                                v
                                  ? {
                                      ...v,
                                      locations: checked
                                        ? v.locations.filter((l) => l !== loc)
                                        : [...v.locations, loc],
                                    }
                                  : v
                              )
                            }
                            className="accent-[#C6A15B]"
                          />
                          <span>{loc}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2 text-xs">
                  <span className="text-[#A7A7A7] uppercase tracking-wider block">
                    Eligible Rental Modes
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {rentalTypes.map((rt) => {
                      const checked = editingVehicle.rentalTypes.includes(rt);
                      return (
                        <label
                          key={rt}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#090B0E] border border-white/10 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setEditingVehicle((v) =>
                                v
                                  ? {
                                      ...v,
                                      rentalTypes: checked
                                        ? v.rentalTypes.filter((r) => r !== rt)
                                        : [...v.rentalTypes, rt],
                                    }
                                  : v
                              )
                            }
                            className="accent-[#C6A15B]"
                          />
                          <span>{rt}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-lg bg-[#C6A15B] text-[#090B0E] text-xs font-bold uppercase tracking-wider cursor-pointer"
                >
                  Save Vehicle Changes
                </button>
              </form>
            )}

            {showAddForm && (
              <form
                onSubmit={handleAddVehicle}
                className="p-6 rounded-xl bg-[#171A20] border border-[#C6A15B]/40 space-y-4"
              >
                <p className="text-xs uppercase tracking-[0.18em] text-[#C6A15B]">
                  Register New Fleet Unit
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    placeholder="Vehicle Model Name *"
                    value={newVehicle.name}
                    onChange={(e) => setNewVehicle((p) => ({ ...p, name: e.target.value }))}
                    className="h-10 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-xs text-white"
                    required
                  />
                  <input
                    type="text"
                    placeholder="Brand (e.g. Porsche) *"
                    value={newVehicle.brand}
                    onChange={(e) => setNewVehicle((p) => ({ ...p, brand: e.target.value }))}
                    className="h-10 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-xs text-white"
                    required
                  />
                  <select
                    value={newVehicle.category}
                    onChange={(e) =>
                      setNewVehicle((p) => ({
                        ...p,
                        category: e.target.value as VehicleCategory,
                      }))
                    }
                    className="h-10 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-xs text-white"
                  >
                    <option value="Luxury">Luxury</option>
                    <option value="SUV">SUV</option>
                    <option value="Executive">Executive</option>
                    <option value="Chauffeur">Chauffeur</option>
                  </select>
                  <input
                    type="number"
                    placeholder="Daily Rate PKR *"
                    value={newVehicle.dailyRatePkr}
                    onChange={(e) =>
                      setNewVehicle((p) => ({ ...p, dailyRatePkr: Number(e.target.value) }))
                    }
                    className="h-10 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-xs text-white tabular-nums"
                    required
                  />
                  <input
                    type="number"
                    placeholder="Monthly Rate PKR"
                    value={newVehicle.monthlyRatePkr}
                    onChange={(e) =>
                      setNewVehicle((p) => ({ ...p, monthlyRatePkr: Number(e.target.value) }))
                    }
                    className="h-10 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-xs text-white tabular-nums"
                  />
                  <input
                    type="text"
                    placeholder="Engine (e.g. 4.0L V8)"
                    value={newVehicle.engine}
                    onChange={(e) => setNewVehicle((p) => ({ ...p, engine: e.target.value }))}
                    className="h-10 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-xs text-white"
                  />
                </div>
                <textarea
                  rows={2}
                  placeholder="Vehicle description..."
                  value={newVehicle.description}
                  onChange={(e) => setNewVehicle((p) => ({ ...p, description: e.target.value }))}
                  className="w-full p-3 rounded-lg bg-[#090B0E] border border-white/12 text-xs text-white resize-none"
                />
                <ImagePickerField
                  label="Vehicle Studio Photo"
                  value={newVehicle.image}
                  onChange={(val) => setNewVehicle((p) => ({ ...p, image: val }))}
                />
                <div className="flex flex-wrap gap-2 text-xs">
                  {locations.map((loc) => {
                    const checked = newVehicle.locations.includes(loc);
                    return (
                      <label
                        key={loc}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#090B0E] border border-white/10 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setNewVehicle((p) => ({
                              ...p,
                              locations: checked
                                ? p.locations.filter((l) => l !== loc)
                                : [...p.locations, loc],
                            }))
                          }
                          className="accent-[#C6A15B]"
                        />
                        <span>{loc}</span>
                      </label>
                    );
                  })}
                </div>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-lg bg-[#C6A15B] text-[#090B0E] text-xs font-bold uppercase tracking-wider cursor-pointer"
                >
                  Save Vehicle to Live Fleet
                </button>
              </form>
            )}

            <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#171A20]">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-[#A7A7A7] uppercase tracking-wider">
                    <th className="py-3.5 px-4">Vehicle</th>
                    <th className="py-3.5 px-4">Category</th>
                    <th className="py-3.5 px-4">Cities</th>
                    <th className="py-3.5 px-4 text-right">Daily Tariff</th>
                    <th className="py-3.5 px-4">Dispatch Status</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/8">
                  {vehicles.map((v) => (
                    <tr key={v.id} className="hover:bg-white/[0.02]">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={v.image}
                            alt={v.name}
                            referrerPolicy="no-referrer"
                            className="w-12 h-9 rounded object-cover border border-white/10 shrink-0"
                          />
                          <div>
                            <p className="font-medium text-white">{v.name}</p>
                            <p className="text-[#A7A7A7]">
                              {v.modelYear} · {v.engine}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-[#C6A15B]">{v.category}</td>
                      <td className="py-3.5 px-4 text-[#A7A7A7] max-w-[220px] truncate">
                        {v.locations.join(', ')}
                      </td>
                      <td className="py-3.5 px-4 text-right font-semibold text-white tabular-nums">
                        {formatMoney(v.dailyRatePkr, currency)}
                      </td>
                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          onClick={() => handleToggleVehicleStatus(v)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer ${
                            v.status === 'available'
                              ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                              : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                          }`}
                        >
                          <Wrench className="w-3 h-3" />
                          <span className="capitalize">{v.status}</span>
                        </button>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setShowAddForm(false);
                              setEditingVehicle(v);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-white/15 text-white hover:border-[#C6A15B] cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteVehicle(v.id)}
                            aria-label={`Delete ${v.name}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-white/10 text-[#A7A7A7] hover:text-rose-300 hover:border-rose-500/40 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Remove</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* INQUIRIES VIEW */}
        {section === 'inquiries' && (
          <section className="mt-7 space-y-4">
            <h2 className="font-display text-2xl text-white">Concierge Inquiries</h2>
            {inquiries.length === 0 ? (
              <div className="p-10 rounded-xl bg-[#171A20] border border-white/10 text-center text-sm text-[#A7A7A7]">
                No client inquiries logged yet.
              </div>
            ) : (
              <div className="space-y-3">
                {inquiries.map((inq) => (
                  <div
                    key={inq.id}
                    className="p-5 rounded-xl bg-[#171A20] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center gap-2 text-xs text-[#A7A7A7]">
                        <span className="text-[#C6A15B] font-medium">{inq.city}</span>
                        <span aria-hidden="true">·</span>
                        <span>{inq.subject}</span>
                        <span aria-hidden="true">·</span>
                        <span className="capitalize text-white">{inq.status}</span>
                      </div>
                      <p className="font-medium text-white mt-1">
                        {inq.name} ({inq.phone} · {inq.email})
                      </p>
                      <p className="text-sm text-[#A7A7A7] mt-1.5">{inq.message}</p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleUpdateInquiry(inq.id, 'responded')}
                        className="px-3 py-1.5 rounded-lg bg-[#C6A15B]/15 border border-[#C6A15B]/40 text-xs text-[#C6A15B] hover:bg-[#C6A15B] hover:text-[#090B0E] cursor-pointer"
                      >
                        Mark Responded
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUpdateInquiry(inq.id, 'archived')}
                        className="px-3 py-1.5 rounded-lg border border-white/15 text-xs text-[#A7A7A7] hover:text-white cursor-pointer"
                      >
                        Archive
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* ACCESS PASSCODE VIEW */}
        {section === 'security' && (
          <section className="mt-7 max-w-lg">
            <form
              onSubmit={handleRotatePasscode}
              className="p-6 rounded-2xl bg-[#171A20] border border-white/10 space-y-4"
            >
              <h2 className="font-display text-2xl text-white">Update Studio Passcode</h2>
              <p className="text-xs text-[#A7A7A7] leading-relaxed">
                Change the administrator passcode used to unlock this Website Studio &amp; Fleet
                backend. Passcodes are salted and hashed with scrypt on the server.
              </p>
              <input
                type="password"
                placeholder="New Passcode (min 6 characters)"
                value={newPasscode}
                onChange={(e) => setNewPasscode(e.target.value)}
                className="w-full h-11 px-3.5 rounded-lg bg-[#090B0E] border border-white/12 text-sm text-white"
                required
              />
              <input
                type="password"
                placeholder="Confirm New Passcode"
                value={confirmPasscode}
                onChange={(e) => setConfirmPasscode(e.target.value)}
                className="w-full h-11 px-3.5 rounded-lg bg-[#090B0E] border border-white/12 text-sm text-white"
                required
              />
              <button
                type="submit"
                className="px-6 py-3 rounded-lg bg-[#C6A15B] hover:bg-[#DEC084] text-[#090B0E] text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                Update Passcode
              </button>
            </form>
          </section>
        )}
      </main>
    </div>
  );
};
