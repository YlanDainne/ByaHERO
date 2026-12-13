import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Eye, EyeOff, KeyRound, Save, User } from 'lucide-react';
import { authApi, profileApi } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function ProfileManagementSection({ user, onProfileUpdated }) {
  const { refreshUser } = useAuth();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phoneNumber, setPhoneNumber] = useState(user?.phoneNumber || '');

  useEffect(() => {
    if (user) {
      setFullName(user.fullName || '');
      setPhoneNumber(user.phoneNumber || '');
    }
  }, [user]);
  const [profileErrors, setProfileErrors] = useState({});
  const [profileMessage, setProfileMessage] = useState('');
  const [profileError, setProfileError] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordErrors, setPasswordErrors] = useState({});
  const [passwordMessage, setPasswordMessage] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setProfileMessage('');
    setProfileError('');

    const errors = {};
    if (!fullName.trim() || fullName.trim().length < 2) {
      errors.fullName = 'Full name must be at least 2 characters.';
    }
    if (!phoneNumber.trim()) {
      errors.phoneNumber = 'Phone number is required.';
    }

    if (Object.keys(errors).length > 0) {
      setProfileErrors(errors);
      return;
    }

    setProfileErrors({});
    setSavingProfile(true);
    try {
      const updated = await profileApi.updateOwnProfile({
        fullName: fullName.trim(),
        phoneNumber: phoneNumber.trim(),
      });
      await refreshUser();
      if (onProfileUpdated) {
        onProfileUpdated(updated);
      }
      setProfileMessage('Profile details updated successfully.');
    } catch (err) {
      setProfileErrors(err.fieldErrors || {});
      setProfileError(err.message || 'Unable to save profile changes.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordMessage('');
    setPasswordError('');

    const errors = {};
    if (!currentPassword) {
      errors.currentPassword = 'Current password is required.';
    }
    if (newPassword.length < 8) {
      errors.newPassword = 'New password must be at least 8 characters.';
    }
    if (newPassword !== confirmNewPassword) {
      errors.confirmNewPassword = 'New passwords do not match.';
    }

    if (Object.keys(errors).length > 0) {
      setPasswordErrors(errors);
      return;
    }

    setPasswordErrors({});
    setSavingPassword(true);
    try {
      const res = await authApi.changePassword({
        currentPassword,
        newPassword,
        confirmNewPassword,
      });
      setPasswordMessage(res.message || 'Password changed successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
    } catch (err) {
      setPasswordErrors(err.fieldErrors || {});
      setPasswordError(err.message || 'Failed to change password.');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Personal Profile Form */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2.5 mb-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-50 text-cit-maroon">
            <User className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">Edit Profile Information</h3>
            <p className="text-xs text-slate-600">Keep your commuter contact details up to date.</p>
          </div>
        </div>

        {profileMessage && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{profileMessage}</span>
          </div>
        )}

        {profileError && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-800">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{profileError}</span>
          </div>
        )}

        <form onSubmit={handleProfileSave} className="space-y-4" noValidate>
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Institutional / Registered Email
            </label>
            <input
              type="email"
              value={user?.institutionalEmail || ''}
              disabled
              className="mt-1 block w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm text-slate-600 cursor-not-allowed"
            />
          </div>

          <div>
            <label htmlFor="profile-fullname" className="block text-xs font-semibold text-slate-700">
              Full Name
            </label>
            <input
              id="profile-fullname"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="mt-1 block w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-cit-maroon focus:outline-none focus:ring-2 focus:ring-cit-maroon/20"
            />
            {profileErrors.fullName && (
              <p className="mt-1 text-xs font-medium text-red-700">{profileErrors.fullName}</p>
            )}
          </div>

          <div>
            <label htmlFor="profile-phone" className="block text-xs font-semibold text-slate-700">
              Mobile Number
            </label>
            <input
              id="profile-phone"
              type="tel"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              className="mt-1 block w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-cit-maroon focus:outline-none focus:ring-2 focus:ring-cit-maroon/20"
            />
            {profileErrors.phoneNumber && (
              <p className="mt-1 text-xs font-medium text-red-700">{profileErrors.phoneNumber}</p>
            )}
          </div>

          <div className="flex items-center justify-between pt-1 text-xs text-slate-500">
            <span>
              Assigned Role: <strong className="text-cit-maroon">{user?.role}</strong>
            </span>
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-cit-maroon px-4 py-2.5 text-sm font-bold text-white hover:bg-cit-maroon-dark transition disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {savingProfile ? 'Saving Changes...' : 'Save Profile Changes'}
          </button>
        </form>
      </section>

      {/* Change Password Form */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-800">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Change Password</h3>
              <p className="text-xs text-slate-600">Verify your current password to set a new one.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowPasswords((v) => !v)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900"
          >
            {showPasswords ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            {showPasswords ? 'Hide' : 'Show'}
          </button>
        </div>

        {passwordMessage && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{passwordMessage}</span>
          </div>
        )}

        {passwordError && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-800">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{passwordError}</span>
          </div>
        )}

        <form onSubmit={handleChangePassword} className="space-y-4" noValidate>
          <div>
            <label htmlFor="current-password" className="block text-xs font-semibold text-slate-700">
              Current Password
            </label>
            <input
              id="current-password"
              type={showPasswords ? 'text' : 'password'}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Enter current password"
              className="mt-1 block w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-cit-maroon focus:outline-none focus:ring-2 focus:ring-cit-maroon/20"
            />
            {passwordErrors.currentPassword && (
              <p className="mt-1 text-xs font-medium text-red-700">{passwordErrors.currentPassword}</p>
            )}
          </div>

          <div>
            <label htmlFor="new-account-password" className="block text-xs font-semibold text-slate-700">
              New Password
            </label>
            <input
              id="new-account-password"
              type={showPasswords ? 'text' : 'password'}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className="mt-1 block w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-cit-maroon focus:outline-none focus:ring-2 focus:ring-cit-maroon/20"
            />
            {passwordErrors.newPassword && (
              <p className="mt-1 text-xs font-medium text-red-700">{passwordErrors.newPassword}</p>
            )}
          </div>

          <div>
            <label htmlFor="confirm-account-password" className="block text-xs font-semibold text-slate-700">
              Confirm New Password
            </label>
            <input
              id="confirm-account-password"
              type={showPasswords ? 'text' : 'password'}
              value={confirmNewPassword}
              onChange={(e) => setConfirmNewPassword(e.target.value)}
              placeholder="Re-enter new password"
              className="mt-1 block w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-cit-maroon focus:outline-none focus:ring-2 focus:ring-cit-maroon/20"
            />
            {passwordErrors.confirmNewPassword && (
              <p className="mt-1 text-xs font-medium text-red-700">
                {passwordErrors.confirmNewPassword}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={savingPassword}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-cit-maroon bg-white px-4 py-2.5 text-sm font-bold text-cit-maroon hover:bg-red-50 transition disabled:opacity-60"
          >
            <KeyRound className="h-4 w-4" />
            {savingPassword ? 'Updating Password...' : 'Update Password'}
          </button>
        </form>
      </section>
    </div>
  );
}
