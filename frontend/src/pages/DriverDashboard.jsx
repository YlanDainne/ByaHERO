import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CalendarPlus,
  CarFront,
  CheckCircle2,
  Clock,
  FileCheck2,
  LayoutDashboard,
  Lock,
  User,
  XCircle,
} from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import ProfileManagementSection from '../components/ProfileManagementSection';
import { dashboardApi } from '../api/client';

const NAV_ITEMS = [
  { id: 'overview', label: 'Driver Overview', icon: LayoutDashboard },
  { id: 'vehicle', label: 'Vehicle & Verification', icon: FileCheck2 },
  { id: 'routes', label: 'Publish & Manage Rides', icon: CalendarPlus, badge: 'Inc. 3' },
  { id: 'profile', label: 'Profile & Security', icon: User },
];

export default function DriverDashboard() {
  const [activeTab, setActiveTab] = useState('overview');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [vehicleForm, setVehicleForm] = useState({
    licenseNumber: '',
    orCrNumber: '',
    plateNumber: '',
    vehicleMake: '',
    vehicleModel: '',
    vehicleColor: '',
  });

  const loadDashboard = useCallback(async () => {
    try {
      const result = await dashboardApi.getDriverDashboard();
      setData(result);
      const dp = result.user?.driverProfile;
      if (dp) {
        setVehicleForm({
          licenseNumber: dp.licenseNumber || '',
          orCrNumber: dp.orCrNumber || '',
          plateNumber: dp.plateNumber || '',
          vehicleMake: dp.vehicleMake || '',
          vehicleModel: dp.vehicleModel || '',
          vehicleColor: dp.vehicleColor || '',
        });
      }
    } catch (err) {
      setError(err.message || 'Failed to load driver dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleUpdateCredentials = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaveMessage('');
    setError('');
    try {
      await dashboardApi.updateDriverProfile(vehicleForm);
      setEditing(false);
      setSaveMessage('Credentials updated and resubmitted for Campus Safety Admin review.');
      await loadDashboard();
    } catch (err) {
      setError(err.message || 'Failed to update driver credentials.');
    } finally {
      setSaving(false);
    }
  };

  const profile = data?.user?.driverProfile;
  const status = profile?.verificationStatus || 'PENDING';
  const canPublish = Boolean(data?.canPublishRides);

  return (
    <DashboardLayout navItems={NAV_ITEMS} activeTab={activeTab} onSelectTab={setActiveTab}>
      <div className="mb-6">
        <h2 className="text-2xl font-extrabold text-slate-900">Driver Dashboard</h2>
        <p className="text-sm text-slate-600">
          Manage your vehicle verification status, credentials, and campus carpool schedules.
        </p>
      </div>

      {loading && (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
          Loading driver dashboard...
        </div>
      )}

      {error && (
        <div className="mb-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </div>
      )}

      {saveMessage && (
        <div className="mb-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          {saveMessage}
        </div>
      )}

      {!loading && data && activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Verification Status Banner (SRS FR-1.3) */}
          <VerificationBanner status={status} rejectionReason={profile?.rejectionReason} />

          {/* Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Verification Status
              </p>
              <p className="mt-2 text-2xl font-extrabold text-slate-900">{status}</p>
              <p className="mt-1 text-xs text-slate-600">
                {canPublish
                  ? 'Cleared to publish rides (FR-1.3)'
                  : 'Ride posting locked until Admin approval'}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Registered Vehicle
              </p>
              <p className="mt-2 text-xl font-extrabold text-slate-900">
                {profile?.vehicleMake} {profile?.vehicleModel}
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Plate: <span className="font-bold">{profile?.plateNumber}</span> ({profile?.vehicleColor})
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Published Rides
              </p>
              <p className="mt-2 text-2xl font-extrabold text-slate-900">
                {data.stats.publishedRides}
              </p>
              <p className="mt-1 text-xs text-slate-600">
                {canPublish ? 'Ready for Increment 2 scheduling' : 'Awaiting verification'}
              </p>
            </div>
          </div>

          {/* Action Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Route Creation & Waypoint Scheduler</h3>
              <p className="text-sm text-slate-600 mt-1">
                {canPublish
                  ? 'Your driver profile is verified! Route publishing unlocks in Increment 2.'
                  : 'Per SRS FR-1.3, you cannot post rides until a Campus Safety Administrator marks your status as VERIFIED.'}
              </p>
            </div>
            <button
              type="button"
              disabled={!canPublish}
              onClick={() => setActiveTab('routes')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition shrink-0 ${
                canPublish
                  ? 'bg-cit-maroon text-white hover:bg-cit-maroon-dark'
                  : 'bg-slate-100 text-slate-400 cursor-not-allowed'
              }`}
            >
              {!canPublish && <Lock className="h-4 w-4" />}
              Schedule Ride
            </button>
          </div>
        </div>
      )}

      {!loading && data && activeTab === 'vehicle' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm max-w-2xl">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-bold text-slate-900">Submitted Driver & Vehicle Credentials</h3>
              <p className="text-xs text-slate-600">
                License and OR/CR values are encrypted at rest with AES-256-GCM.
              </p>
            </div>
            {!editing && (
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                Update / Resubmit
              </button>
            )}
          </div>

          {!editing ? (
            <dl className="divide-y divide-slate-100 text-sm">
              <DetailRow label="Driver's License Number" value={profile?.licenseNumber} />
              <DetailRow label="Vehicle OR/CR Number" value={profile?.orCrNumber} />
              <DetailRow label="Plate Number" value={profile?.plateNumber} />
              <DetailRow label="Vehicle Make" value={profile?.vehicleMake} />
              <DetailRow label="Vehicle Model" value={profile?.vehicleModel} />
              <DetailRow label="Vehicle Color" value={profile?.vehicleColor} />
              <DetailRow label="Audit Status" value={status} />
            </dl>
          ) : (
            <form onSubmit={handleUpdateCredentials} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <InputField
                  label="Driver's License Number"
                  value={vehicleForm.licenseNumber}
                  onChange={(v) => setVehicleForm((p) => ({ ...p, licenseNumber: v }))}
                />
                <InputField
                  label="OR/CR Reference"
                  value={vehicleForm.orCrNumber}
                  onChange={(v) => setVehicleForm((p) => ({ ...p, orCrNumber: v }))}
                />
                <InputField
                  label="Plate Number"
                  value={vehicleForm.plateNumber}
                  onChange={(v) => setVehicleForm((p) => ({ ...p, plateNumber: v }))}
                />
                <InputField
                  label="Vehicle Make"
                  value={vehicleForm.vehicleMake}
                  onChange={(v) => setVehicleForm((p) => ({ ...p, vehicleMake: v }))}
                />
                <InputField
                  label="Vehicle Model"
                  value={vehicleForm.vehicleModel}
                  onChange={(v) => setVehicleForm((p) => ({ ...p, vehicleModel: v }))}
                />
                <InputField
                  label="Vehicle Color"
                  value={vehicleForm.vehicleColor}
                  onChange={(v) => setVehicleForm((p) => ({ ...p, vehicleColor: v }))}
                />
              </div>
              <div className="flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-cit-maroon px-4 py-2.5 text-sm font-bold text-white hover:bg-cit-maroon-dark disabled:opacity-60"
                >
                  {saving ? 'Submitting...' : 'Save & Resubmit for Audit'}
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {!loading && data && activeTab === 'routes' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <CarFront className="mx-auto h-10 w-10 text-cit-maroon" />
          <h3 className="mt-3 text-lg font-bold text-slate-900">
            Route Creation & Waypoint Scheduling (SRS Feature 2)
          </h3>
          <p className="mt-1 max-w-md mx-auto text-sm text-slate-600">
            {canPublish
              ? 'Your account is VERIFIED. Interactive map route creation and waypoint scheduling will be added in Increment 2.'
              : 'Your driver status is currently ' + status + '. Ride publishing remains locked until verified by an Admin.'}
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

function VerificationBanner({ status, rejectionReason }) {
  if (status === 'VERIFIED') {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 flex items-start gap-3.5">
        <CheckCircle2 className="h-6 w-6 text-emerald-700 shrink-0 mt-0.5" />
        <div>
          <h3 className="text-base font-bold text-emerald-950">Driver Credentials Verified</h3>
          <p className="text-sm text-emerald-800 mt-0.5">
            Campus Safety Administration has approved your license and vehicle OR/CR. You are cleared to publish carpool routes.
          </p>
        </div>
      </div>
    );
  }
  if (status === 'REJECTED') {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-5 flex items-start gap-3.5">
        <XCircle className="h-6 w-6 text-red-700 shrink-0 mt-0.5" />
        <div>
          <h3 className="text-base font-bold text-red-950">Verification Rejected</h3>
          <p className="text-sm text-red-800 mt-0.5">
            {rejectionReason || 'Your submitted credentials could not be verified.'} Please update and resubmit your details under Vehicle & Verification.
          </p>
        </div>
      </div>
    );
  }
  return (
    <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 flex items-start gap-3.5">
      <Clock className="h-6 w-6 text-amber-700 shrink-0 mt-0.5" />
      <div>
        <h3 className="text-base font-bold text-amber-950">Pending Campus Safety Audit (SRS FR-1.3)</h3>
        <p className="text-sm text-amber-900 mt-0.5">
          Your driver&apos;s license and vehicle OR/CR are awaiting review by a Campus Safety Administrator. Ride posting is locked until approved.
        </p>
      </div>
    </div>
  );
}

function DetailRow({ label, value }) {
  return (
    <div className="py-3 flex justify-between gap-4">
      <dt className="text-slate-500">{label}</dt>
      <dd className="font-semibold text-slate-900 text-right">{value}</dd>
    </div>
  );
}

function InputField({ label, value, onChange }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-slate-700">{label}</label>
      <input
        type="text"
        required
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-cit-maroon focus:outline-none focus:ring-2 focus:ring-cit-maroon/20"
      />
    </div>
  );
}
