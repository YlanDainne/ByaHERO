import { useEffect, useState } from 'react';
import {
  BookmarkCheck,
  CarFront,
  CheckCircle2,
  Compass,
  LayoutDashboard,
  MapPin,
  ShieldCheck,
  User,
} from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import ProfileManagementSection from '../components/ProfileManagementSection';
import { dashboardApi } from '../api/client';

const NAV_ITEMS = [
  { id: 'overview', label: 'Commuter Overview', icon: LayoutDashboard },
  { id: 'discover', label: 'Find Campus Rides', icon: Compass, badge: 'Inc. 3' },
  { id: 'bookings', label: 'My Seat Bookings', icon: BookmarkCheck, badge: 'Inc. 3' },
  { id: 'profile', label: 'Profile & Security', icon: User },
];

export default function PassengerDashboard() {
  const [activeTab, setActiveTab] = useState('overview');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    dashboardApi
      .getPassengerDashboard()
      .then(setData)
      .catch((err) => setError(err.message || 'Failed to load passenger dashboard.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout navItems={NAV_ITEMS} activeTab={activeTab} onSelectTab={setActiveTab}>
      <div className="mb-6">
        <h2 className="text-2xl font-extrabold text-slate-900">Passenger Dashboard</h2>
        <p className="text-sm text-slate-600">
          Verified CIT-U commuter workspace for route discovery and seat reservations.
        </p>
      </div>

      {loading && (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
          Loading commuter dashboard...
        </div>
      )}

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </div>
      )}

      {!loading && data && activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Status Banner */}
          <div className="rounded-2xl bg-gradient-to-r from-cit-maroon to-red-800 p-6 text-white shadow-md">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-amber-200">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Active Passenger Account
                </span>
                <h3 className="mt-2 text-xl font-bold">Welcome back, {data.user.fullName}</h3>
                <p className="mt-1 text-sm text-red-100">
                  You are authorized to discover verified campus carpools and book seats along shared corridors.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('discover')}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-slate-950 shadow hover:bg-amber-300 transition shrink-0"
              >
                <MapPin className="h-4 w-4" />
                Explore Routes
              </button>
            </div>
          </div>

          {/* Metrics Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="Verified Drivers"
              value={data.stats.verifiedDriversAvailable}
              subtitle="Audited campus vehicles"
              icon={CarFront}
            />
            <StatCard
              title="Campus Commuters"
              value={data.stats.activeCampusCommuters}
              subtitle="Registered passengers"
              icon={User}
            />
            <StatCard
              title="Active Bookings"
              value={data.stats.activeBookings}
              subtitle="Seat reservations"
              icon={BookmarkCheck}
            />
            <StatCard
              title="Completed Trips"
              value={data.stats.completedTrips}
              subtitle="Verified rides taken"
              icon={ShieldCheck}
            />
          </div>

          {/* Safety & System Notes */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h4 className="text-base font-bold text-slate-900">Campus Commuter Safeguards</h4>
              <ul className="mt-3 space-y-2.5 text-sm text-slate-700">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  Only drivers verified by Campus Safety Administrators can publish trips.
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  Session secured via HttpOnly, SameSite=Strict JWT cookies.
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  SMS waypoint arrival alerts & 4-digit boarding codes (upcoming increments).
                </li>
              </ul>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h4 className="text-base font-bold text-slate-900">Account Summary</h4>
              <dl className="mt-3 space-y-2 text-sm">
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <dt className="text-slate-500">Email</dt>
                  <dd className="font-semibold text-slate-900">{data.user.institutionalEmail}</dd>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <dt className="text-slate-500">Phone</dt>
                  <dd className="font-semibold text-slate-900">{data.user.phoneNumber}</dd>
                </div>
                <div className="flex justify-between py-1">
                  <dt className="text-slate-500">Role</dt>
                  <dd className="font-semibold text-cit-maroon">{data.user.role}</dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      )}

      {!loading && data && (activeTab === 'discover' || activeTab === 'bookings') && (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <Compass className="mx-auto h-10 w-10 text-cit-maroon" />
          <h3 className="mt-3 text-lg font-bold text-slate-900">
            {activeTab === 'discover' ? 'Interactive Route Discovery (SRS Feature 3)' : 'Seat Reservation Engine (SRS Feature 4)'}
          </h3>
          <p className="mt-1 max-w-md mx-auto text-sm text-slate-600">
            This module is scheduled for the next development increment after User Accounts, Authentication, and Role-Based Access Control.
          </p>
        </div>
      )}

      {!loading && data && activeTab === 'profile' && (
        <ProfileManagementSection
          user={data.user}
          onProfileUpdated={(updated) => setData((prev) => ({ ...prev, user: updated }))}
        />
      )}
    </DashboardLayout>
  );
}

function StatCard({ title, value, subtitle, icon: Icon }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</p>
        <Icon className="h-5 w-5 text-cit-maroon" />
      </div>
      <p className="mt-2 text-3xl font-extrabold text-slate-900">{value}</p>
      <p className="mt-1 text-xs text-slate-600">{subtitle}</p>
    </div>
  );
}
