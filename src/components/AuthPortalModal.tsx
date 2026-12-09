import React, { useEffect, useState } from 'react';
import type { User as FirebaseUser } from 'firebase/auth';
import { CheckCircle2, Cloud, KeyRound, Search, ShieldCheck, User, X } from 'lucide-react';
import { motion } from 'motion/react';
import { signInAdminWithGoogle } from '../firebase.ts';
import { formatDisplayDate, formatMoney } from '../lib/format.ts';
import type { Booking, CurrencyCode, CustomerUser } from '../types.ts';

interface AuthPortalModalProps {
  isOpen: boolean;
  initialTab: 'account' | 'track' | 'admin';
  currency: CurrencyCode;
  currentUser: CustomerUser | null;
  authToken: string | null;
  isAdmin: boolean;
  hasCloudAdmin?: boolean;
  onClose: () => void;
  onCustomerAuthenticated: (token: string, user: CustomerUser, bookings: Booking[]) => void;
  onCustomerLogout: () => void;
  onAdminAuthenticated: (token: string) => void;
  onCloudAdminAuthenticated?: (user: FirebaseUser) => void;
  onOpenAdminDashboard: () => void;
}

export const AuthPortalModal: React.FC<AuthPortalModalProps> = ({
  isOpen,
  initialTab,
  currency,
  currentUser,
  authToken,
  isAdmin,
  hasCloudAdmin = false,
  onClose,
  onCustomerAuthenticated,
  onCustomerLogout,
  onAdminAuthenticated,
  onCloudAdminAuthenticated,
  onOpenAdminDashboard,
}) => {
  const [tab, setTab] = useState<'account' | 'track' | 'admin'>(initialTab);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');

  // Customer Login/Register state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Islamabad');
  const [password, setPassword] = useState('');
  const [isInternational, setIsInternational] = useState(false);
  const [myBookings, setMyBookings] = useState<Booking[]>([]);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  // Track Reservation state
  const [trackRef, setTrackRef] = useState('');
  const [trackEmail, setTrackEmail] = useState('');
  const [trackedBooking, setTrackedBooking] = useState<Booking | null>(null);
  const [trackError, setTrackError] = useState<string | null>(null);
  const [trackLoading, setTrackLoading] = useState(false);

  // Admin state
  const [adminStatus, setAdminStatus] = useState<{
    needsSetup: boolean;
    envManaged: boolean;
  } | null>(null);
  const [adminPasscode, setAdminPasscode] = useState('');
  const [adminConfirmPasscode, setAdminConfirmPasscode] = useState('');
  const [adminError, setAdminError] = useState<string | null>(null);
  const [adminLoading, setAdminLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setTab(initialTab);
      setAuthError(null);
      setTrackError(null);
      setAdminError(null);
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (isOpen && authToken && currentUser) {
      fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${authToken}` },
      })
        .then((r) => r.json())
        .then((data: { bookings?: Booking[] }) => {
          if (data.bookings) setMyBookings(data.bookings);
        })
        .catch(() => {});
    }
  }, [isOpen, authToken, currentUser]);

  useEffect(() => {
    if (isOpen && tab === 'admin') {
      fetch('/api/admin/status')
        .then((r) => r.json())
        .then((data: { needsSetup: boolean; envManaged: boolean }) => setAdminStatus(data))
        .catch(() => {});
    }
  }, [isOpen, tab]);

  if (!isOpen) return null;

  const handleCustomerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const endpoint = authMode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload =
        authMode === 'login'
          ? { email, password }
          : { name, email, phone, city, password, isInternational };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        token?: string;
        user?: CustomerUser;
        error?: string;
      };
      if (!res.ok || !data.token || !data.user) {
        setAuthError(data.error || 'Authentication failed.');
        return;
      }

      const meRes = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${data.token}` },
      });
      const meData = (await meRes.json()) as { bookings?: Booking[] };
      const bookings = meData.bookings || [];
      setMyBookings(bookings);
      onCustomerAuthenticated(data.token, data.user, bookings);
      setPassword('');
    } catch {
      setAuthError('Unable to reach authentication service.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleCancelBooking = async (bookingId: string) => {
    if (!authToken) return;
    const res = await fetch(`/api/my-bookings/${bookingId}/cancel`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (res.ok) {
      const data = (await res.json()) as { booking: Booking };
      setMyBookings((prev) => prev.map((b) => (b.id === bookingId ? data.booking : b)));
    }
  };

  const handleTrackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTrackError(null);
    setTrackedBooking(null);
    setTrackLoading(true);
    try {
      const res = await fetch(
        `/api/bookings/track?reference=${encodeURIComponent(trackRef)}&email=${encodeURIComponent(
          trackEmail
        )}`
      );
      const data = (await res.json()) as { booking?: Booking; error?: string };
      if (!res.ok || !data.booking) {
        setTrackError(data.error || 'Reservation not found.');
        return;
      }
      setTrackedBooking(data.booking);
    } catch {
      setTrackError('Network error while checking reservation.');
    } finally {
      setTrackLoading(false);
    }
  };

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminError(null);

    if (adminStatus?.needsSetup) {
      if (adminPasscode.trim().length < 6) {
        setAdminError('Choose an admin passcode of at least 6 characters.');
        return;
      }
      if (adminPasscode !== adminConfirmPasscode) {
        setAdminError('Passcodes do not match.');
        return;
      }
    }

    setAdminLoading(true);
    try {
      const endpoint = adminStatus?.needsSetup ? '/api/admin/bootstrap' : '/api/admin/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: adminPasscode }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAdminError(data.error || 'Access denied.');
        return;
      }
      setAdminPasscode('');
      setAdminConfirmPasscode('');
      onAdminAuthenticated(data.token);
      onClose();
      onOpenAdminDashboard();
    } catch {
      setAdminError('Network error while verifying administrator access.');
    } finally {
      setAdminLoading(false);
    }
  };

  const handleGoogleAdminSignIn = async () => {
    setAdminError(null);
    setAdminLoading(true);
    try {
      const user = await signInAdminWithGoogle();
      onCloudAdminAuthenticated?.(user);
      onClose();
      onOpenAdminDashboard();
    } catch (err) {
      setAdminError(
        err instanceof Error ? err.message : 'Google Cloud Sync sign-in failed.'
      );
    } finally {
      setAdminLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Client & Admin Portal"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        className="relative w-full max-w-2xl bg-[#171A20] border border-white/12 rounded-2xl overflow-hidden shadow-2xl my-8"
      >
        <div className="flex items-center justify-between px-6 py-4 bg-[#090B0E] border-b border-white/10">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('account')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                tab === 'account'
                  ? 'bg-[#C6A15B] text-[#090B0E] font-semibold'
                  : 'text-[#A7A7A7] hover:text-white'
              }`}
            >
              Client Account
            </button>
            <button
              type="button"
              onClick={() => setTab('track')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                tab === 'track'
                  ? 'bg-[#C6A15B] text-[#090B0E] font-semibold'
                  : 'text-[#A7A7A7] hover:text-white'
              }`}
            >
              Track Booking
            </button>
            <button
              type="button"
              onClick={() => setTab('admin')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                tab === 'admin'
                  ? 'bg-[#C6A15B] text-[#090B0E] font-semibold'
                  : 'text-[#A7A7A7] hover:text-white'
              }`}
            >
              Website Studio
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close portal"
            className="w-8 h-8 rounded-full border border-white/15 flex items-center justify-center text-white hover:border-[#C6A15B] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 sm:p-8">
          {/* TAB 1: Customer Account */}
          {tab === 'account' && (
            <>
              {currentUser ? (
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-white/10">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-full bg-[#C6A15B]/15 border border-[#C6A15B] flex items-center justify-center text-[#C6A15B]">
                        <User className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-display text-xl text-white">{currentUser.name}</h3>
                        <p className="text-xs text-[#A7A7A7]">
                          {currentUser.email} · {currentUser.city}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={onCustomerLogout}
                      className="px-4 py-2 rounded-lg border border-white/15 text-xs text-[#A7A7A7] hover:text-white cursor-pointer"
                    >
                      Sign Out
                    </button>
                  </div>

                  <div className="mt-5">
                    <h4 className="text-xs uppercase tracking-[0.2em] text-[#C6A15B] mb-3">
                      Your Reservations ({myBookings.length})
                    </h4>
                    {myBookings.length === 0 ? (
                      <p className="text-sm text-[#A7A7A7] py-6 text-center bg-[#090B0E] rounded-xl border border-white/10">
                        No reservations linked to this profile yet.
                      </p>
                    ) : (
                      <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
                        {myBookings.map((b) => (
                          <div
                            key={b.id}
                            className="p-4 rounded-xl bg-[#090B0E] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div>
                              <div className="flex items-center gap-2 text-xs text-[#A7A7A7]">
                                <span className="font-mono text-[#C6A15B]">{b.reference}</span>
                                <span aria-hidden="true">·</span>
                                <span className="capitalize text-white">{b.status}</span>
                              </div>
                              <p className="font-medium text-white mt-1">{b.vehicleName}</p>
                              <p className="text-xs text-[#A7A7A7] mt-0.5 tabular-nums">
                                {b.pickupLocation} → {b.dropoffLocation} ·{' '}
                                {formatDisplayDate(b.pickupDate)} to{' '}
                                {formatDisplayDate(b.returnDate)}
                              </p>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className="text-sm font-semibold text-white tabular-nums">
                                {formatMoney(b.pricing.totalPkr, currency)}
                              </span>
                              {(b.status === 'pending' || b.status === 'confirmed') && (
                                <button
                                  type="button"
                                  onClick={() => handleCancelBooking(b.id)}
                                  className="px-3 py-1.5 rounded border border-rose-500/40 text-xs text-rose-300 hover:bg-rose-500/10 cursor-pointer"
                                >
                                  Cancel
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <form onSubmit={handleCustomerSubmit} className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-display text-2xl text-white">
                        {authMode === 'login' ? 'Client Sign In' : 'Create Client Profile'}
                      </h3>
                      <p className="text-xs text-[#A7A7A7] mt-1">
                        Access your active itineraries, chauffeur assignments, and priority dispatch.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode((m) => (m === 'login' ? 'register' : 'login'));
                        setAuthError(null);
                      }}
                      className="text-xs text-[#C6A15B] hover:underline cursor-pointer"
                    >
                      {authMode === 'login' ? 'Create Account' : 'Already Registered?'}
                    </button>
                  </div>

                  {authMode === 'register' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        placeholder="Full Name *"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="h-10 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-sm text-white focus:border-[#C6A15B] focus:outline-none"
                        required
                      />
                      <input
                        type="tel"
                        placeholder="Phone / WhatsApp *"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="h-10 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-sm text-white focus:border-[#C6A15B] focus:outline-none"
                        required
                      />
                      <input
                        type="text"
                        placeholder="Primary City (e.g. Islamabad)"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="h-10 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-sm text-white focus:border-[#C6A15B] focus:outline-none"
                      />
                      <label className="flex items-center gap-2 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-xs text-[#A7A7A7] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isInternational}
                          onChange={(e) => setIsInternational(e.target.checked)}
                          className="accent-[#C6A15B]"
                        />
                        International Client (Passport)
                      </label>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="email"
                      placeholder="Email Address *"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="h-10 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-sm text-white focus:border-[#C6A15B] focus:outline-none"
                      required
                    />
                    <input
                      type="password"
                      placeholder="Password (min 6 chars) *"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="h-10 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-sm text-white focus:border-[#C6A15B] focus:outline-none"
                      required
                    />
                  </div>

                  {authError && <p className="text-xs text-rose-400">{authError}</p>}

                  <button
                    type="submit"
                    disabled={authLoading}
                    className="w-full py-3 rounded-lg bg-[#C6A15B] hover:bg-[#DEC084] text-[#090B0E] text-xs font-bold uppercase tracking-[0.16em] transition-colors cursor-pointer"
                  >
                    {authLoading
                      ? 'Authenticating...'
                      : authMode === 'login'
                        ? 'Sign In'
                        : 'Register Account'}
                  </button>
                </form>
              )}
            </>
          )}

          {/* TAB 2: Guest Booking Tracker */}
          {tab === 'track' && (
            <div className="space-y-5">
              <div>
                <h3 className="font-display text-2xl text-white">Track Your Reservation</h3>
                <p className="text-xs text-[#A7A7A7] mt-1">
                  Enter your ROYAL DRIVE reference code (e.g. RD-2026-1041) and booking email.
                </p>
              </div>

              <form onSubmit={handleTrackSubmit} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  placeholder="Reference (RD-2026-...)"
                  value={trackRef}
                  onChange={(e) => setTrackRef(e.target.value)}
                  className="h-10 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-sm text-white font-mono focus:border-[#C6A15B] focus:outline-none"
                  required
                />
                <input
                  type="email"
                  placeholder="Booking Email"
                  value={trackEmail}
                  onChange={(e) => setTrackEmail(e.target.value)}
                  className="h-10 px-3 rounded-lg bg-[#090B0E] border border-white/12 text-sm text-white focus:border-[#C6A15B] focus:outline-none"
                  required
                />
                <button
                  type="submit"
                  disabled={trackLoading}
                  className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg bg-[#C6A15B] hover:bg-[#DEC084] text-[#090B0E] text-xs font-bold uppercase tracking-wider cursor-pointer"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>{trackLoading ? 'Locating...' : 'Lookup'}</span>
                </button>
              </form>

              {trackError && <p className="text-xs text-rose-400">{trackError}</p>}

              {trackedBooking && (
                <div className="p-5 rounded-xl bg-[#090B0E] border border-[#C6A15B]/40 space-y-2.5 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[#C6A15B] font-semibold">
                      {trackedBooking.reference}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-wider text-emerald-400">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {trackedBooking.status}
                    </span>
                  </div>
                  <p className="font-display text-xl text-white">{trackedBooking.vehicleName}</p>
                  <p className="text-xs text-[#A7A7A7]">
                    {trackedBooking.rentalType} · {trackedBooking.pickupLocation} →{' '}
                    {trackedBooking.dropoffLocation}
                  </p>
                  <p className="text-xs text-white tabular-nums">
                    {formatDisplayDate(trackedBooking.pickupDate)} ({trackedBooking.pickupTime}) –{' '}
                    {formatDisplayDate(trackedBooking.returnDate)} ({trackedBooking.returnTime})
                  </p>
                  {trackedBooking.assignedChauffeur && (
                    <p className="text-xs text-[#C6A15B] pt-1">
                      Assigned Chauffeur: {trackedBooking.assignedChauffeur}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: Website Studio & Admin Operations Access */}
          {tab === 'admin' && (
            <div>
              {isAdmin ? (
                <div className="text-center py-4 space-y-4">
                  <ShieldCheck className="w-10 h-10 text-[#C6A15B] mx-auto" />
                  <h3 className="font-display text-2xl text-white">
                    Website Studio Session Active
                  </h3>
                  <p className="text-xs text-[#A7A7A7]">
                    Edit website headlines, images, themes, vehicles, reservations, and concierge inquiries.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAdminDashboard();
                    }}
                    className="px-7 py-3 rounded-lg bg-[#C6A15B] hover:bg-[#DEC084] text-[#090B0E] text-xs font-bold uppercase tracking-[0.16em] cursor-pointer"
                  >
                    Open Website Studio &amp; Admin
                  </button>
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="p-4 rounded-xl bg-[#090B0E] border border-[#C6A15B]/35 space-y-3">
                    <div className="flex items-start gap-3">
                      <div className="w-9 h-9 rounded-lg bg-[#C6A15B]/15 border border-[#C6A15B]/40 flex items-center justify-center text-[#C6A15B] shrink-0">
                        <Cloud className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="font-display text-lg text-white">
                          Live Cloud Sync (AI Studio + Vercel)
                        </h3>
                        <p className="text-xs text-[#A7A7A7] mt-0.5 leading-relaxed">
                          Sign in with your Google owner account so edits publish instantly to both
                          AI Studio and your Vercel link without redeploying.
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleGoogleAdminSignIn}
                      disabled={adminLoading}
                      className="w-full py-3 rounded-lg bg-[#C6A15B] hover:bg-[#DEC084] text-[#090B0E] text-xs font-bold uppercase tracking-[0.14em] transition-colors cursor-pointer"
                    >
                      {hasCloudAdmin
                        ? 'Cloud Sync Connected — Open Studio'
                        : adminLoading
                          ? 'Connecting...'
                          : 'Continue with Google (Live Sync)'}
                    </button>
                  </div>

                  <form onSubmit={handleAdminSubmit} className="space-y-4 pt-2 border-t border-white/10">
                    <div className="flex items-start gap-3">
                      <div className="w-9 h-9 rounded-lg bg-white/5 border border-white/15 flex items-center justify-center text-[#C6A15B] shrink-0">
                        <KeyRound className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="font-display text-lg text-white">
                          {adminStatus?.needsSetup
                            ? 'Or Set Studio Passcode'
                            : 'Or Unlock with Studio Passcode'}
                        </h4>
                        <p className="text-xs text-[#A7A7A7] mt-0.5">
                          {adminStatus?.needsSetup
                            ? 'First-run setup: choose your local studio passcode.'
                            : 'Enter your studio passcode for bookings, fleet, and site editing.'}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <input
                        type="password"
                        placeholder={
                          adminStatus?.needsSetup
                            ? 'Set Studio Passcode (min 6 chars)'
                            : 'Enter Studio Passcode'
                        }
                        value={adminPasscode}
                        onChange={(e) => setAdminPasscode(e.target.value)}
                        className="w-full h-11 px-3.5 rounded-lg bg-[#090B0E] border border-white/12 text-sm text-white focus:border-[#C6A15B] focus:outline-none"
                        required
                      />
                      {adminStatus?.needsSetup && (
                        <input
                          type="password"
                          placeholder="Confirm Studio Passcode"
                          value={adminConfirmPasscode}
                          onChange={(e) => setAdminConfirmPasscode(e.target.value)}
                          className="w-full h-11 px-3.5 rounded-lg bg-[#090B0E] border border-white/12 text-sm text-white focus:border-[#C6A15B] focus:outline-none"
                          required
                        />
                      )}
                    </div>

                    {adminError && <p className="text-xs text-rose-400 leading-relaxed">{adminError}</p>}

                    <button
                      type="submit"
                      disabled={adminLoading}
                      className="w-full py-3 rounded-lg border border-white/20 hover:border-[#C6A15B] text-white text-xs font-bold uppercase tracking-[0.16em] transition-colors cursor-pointer"
                    >
                      {adminLoading
                        ? 'Verifying...'
                        : adminStatus?.needsSetup
                          ? 'Save Passcode & Open Studio'
                          : 'Unlock with Passcode'}
                    </button>
                  </form>
                </div>
              )}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};
