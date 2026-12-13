import { useCallback, useEffect, useState } from 'react';
import {
  CarFront,
  CheckCircle2,
  Clock,
  LayoutDashboard,
  ShieldCheck,
  User,
  Users,
  XCircle,
} from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import PaginationBar from '../components/PaginationBar';
import ProfileManagementSection from '../components/ProfileManagementSection';
import { dashboardApi } from '../api/client';

const NAV_ITEMS = [
  { id: 'overview', label: 'Admin Overview', icon: LayoutDashboard },
  { id: 'verifications', label: 'Driver Verifications', icon: ShieldCheck },
  { id: 'users', label: 'Registered Users', icon: Users },
  { id: 'profile', label: 'Profile & Security', icon: User },
];

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('overview');
  const [data, setData] = useState(null);
  const [driverPage, setDriverPage] = useState(0);
  const [driverPageData, setDriverPageData] = useState(null);
  const [userPage, setUserPage] = useState(0);
  const [userPageData, setUserPageData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState(null);
  const [feedback, setFeedback] = useState('');

  const loadDashboard = useCallback(async () => {
    try {
      const [summary, driversRes, usersRes] = await Promise.all([
        dashboardApi.getAdminDashboard(),
        dashboardApi.getAdminDrivers(driverPage, 10),
        dashboardApi.getAdminUsers(userPage, 10),
      ]);
      setData(summary);
      setDriverPageData(driversRes);
      setUserPageData(usersRes);
    } catch (err) {
      setError(err.message || 'Failed to load admin dashboard.');
    } finally {
      setLoading(false);
    }
  }, [driverPage, userPage]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleReview = async (driverProfileId, status) => {
    let rejectionReason = null;
    if (status === 'REJECTED') {
      rejectionReason = window.prompt(
        'Enter reason for rejecting this driver application:',
        'Invalid or unreadable license/OR-CR reference.'
      );
      if (rejectionReason === null) return;
    }

    setActionId(driverProfileId);
    setFeedback('');
    setError('');
    try {
      await dashboardApi.reviewDriverVerification(driverProfileId, {
        status,
        rejectionReason,
      });
      setFeedback(`Driver status updated to ${status}.`);
      await loadDashboard();
    } catch (err) {
      setError(err.message || 'Could not update verification status.');
    } finally {
      setActionId(null);
    }
  };

  return (
    <DashboardLayout navItems={NAV_ITEMS} activeTab={activeTab} onSelectTab={setActiveTab}>
      <div className="mb-6">
        <h2 className="text-2xl font-extrabold text-slate-900">Campus Safety Admin Dashboard</h2>
        <p className="text-sm text-slate-600">
          Audit driver licenses, vehicle OR/CR submissions, and manage institutional commuter accounts.
        </p>
      </div>

      {loading && (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
          Loading administrator console...
        </div>
      )}

      {error && (
        <div className="mb-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </div>
      )}

      {feedback && (
        <div className="mb-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          {feedback}
        </div>
      )}

      {!loading && data && activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricCard label="Total Users" value={data.stats.totalUsers} icon={Users} />
            <MetricCard label="Passengers" value={data.stats.passengerCount} icon={User} />
            <MetricCard
              label="Pending Driver Audits"
              value={data.stats.pendingDriverVerifications}
              icon={Clock}
              highlight
            />
            <MetricCard
              label="Verified Drivers"
              value={data.stats.verifiedDrivers}
              icon={CheckCircle2}
            />
          </div>

          {/* Quick Pending Audit Table */}
          <DriverAuditSection
            drivers={data.driverProfiles}
            actionId={actionId}
            onReview={handleReview}
            title="Driver Credential Audit Queue"
          />
        </div>
      )}

      {!loading && data && activeTab === 'verifications' && (
        <div className="space-y-4">
          <DriverAuditSection
            drivers={driverPageData?.content || data.driverProfiles}
            actionId={actionId}
            onReview={handleReview}
            title="All Driver Verification Submissions"
          />
          <PaginationBar
            page={driverPage}
            totalPages={driverPageData?.totalPages || 0}
            totalElements={driverPageData?.totalElements || 0}
            onPageChange={setDriverPage}
          />
        </div>
      )}

      {!loading && data && activeTab === 'users' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Registered Accounts ({userPageData?.totalElements ?? data.users.length})
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-left text-xs font-bold uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Name</th>
                    <th className="px-5 py-3">Email</th>
                    <th className="px-5 py-3">Phone</th>
                    <th className="px-5 py-3">Role</th>
                    <th className="px-5 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(userPageData?.content || data.users).map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50">
                      <td className="px-5 py-3 font-semibold text-slate-900">{u.fullName}</td>
                      <td className="px-5 py-3 text-slate-700">{u.institutionalEmail}</td>
                      <td className="px-5 py-3 text-slate-600">{u.phoneNumber}</td>
                      <td className="px-5 py-3">
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-800">
                          {u.role}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            u.verified
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {u.verified ? 'Verified' : 'Pending Audit'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <PaginationBar
            page={userPage}
            totalPages={userPageData?.totalPages || 0}
            totalElements={userPageData?.totalElements || 0}
            onPageChange={setUserPage}
          />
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

function MetricCard({ label, value, icon: Icon, highlight }) {
  return (
    <div
      className={`rounded-2xl border p-5 shadow-sm ${
        highlight ? 'border-amber-300 bg-amber-50/70' : 'border-slate-200 bg-white'
      }`}
    >
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">{label}</p>
        <Icon className="h-5 w-5 text-cit-maroon" />
      </div>
      <p className="mt-2 text-3xl font-extrabold text-slate-900">{value}</p>
    </div>
  );
}

function DriverAuditSection({ drivers, actionId, onReview, title }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
        <h3 className="text-base font-bold text-slate-900">{title}</h3>
        <span className="text-xs font-semibold text-slate-500">{drivers.length} driver(s)</span>
      </div>

      {drivers.length === 0 ? (
        <div className="p-8 text-center text-sm text-slate-500">
          <CarFront className="mx-auto h-8 w-8 text-slate-400 mb-2" />
          No driver applications submitted yet. Register a Driver account to audit credentials here.
        </div>
      ) : (
        <div className="divide-y divide-slate-200">
          {drivers.map((d) => (
            <div
              key={d.id}
              className="p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-bold text-slate-900">{d.driverName}</p>
                  <StatusBadge status={d.verificationStatus} />
                </div>
                <p className="text-xs text-slate-600">
                  {d.driverEmail} · {d.driverPhone}
                </p>
                <p className="text-xs text-slate-700 pt-1">
                  <span className="font-semibold">Vehicle:</span> {d.vehicleMake} {d.vehicleModel} ({d.vehicleColor}) ·{' '}
                  <span className="font-semibold">Plate:</span> {d.plateNumber}
                </p>
                <p className="text-xs text-slate-700">
                  <span className="font-semibold">License:</span> {d.licenseNumber} ·{' '}
                  <span className="font-semibold">OR/CR:</span> {d.orCrNumber}
                </p>
                {d.rejectionReason && (
                  <p className="text-xs text-red-700 font-medium">
                    Rejection note: {d.rejectionReason}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={actionId === d.id || d.verificationStatus === 'VERIFIED'}
                  onClick={() => onReview(d.id, 'VERIFIED')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-40"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Approve
                </button>
                <button
                  type="button"
                  disabled={actionId === d.id || d.verificationStatus === 'REJECTED'}
                  onClick={() => onReview(d.id, 'REJECTED')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-red-300 bg-white px-3.5 py-2 text-xs font-bold text-red-700 hover:bg-red-50 disabled:opacity-40"
                >
                  <XCircle className="h-4 w-4" />
                  Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }) {
  const styles = {
    VERIFIED: 'bg-emerald-100 text-emerald-800',
    REJECTED: 'bg-red-100 text-red-800',
    PENDING: 'bg-amber-100 text-amber-800',
  };
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${styles[status] || styles.PENDING}`}>
      {status}
    </span>
  );
}
