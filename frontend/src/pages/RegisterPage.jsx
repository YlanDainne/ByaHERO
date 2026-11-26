import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CarFront,
  CheckCircle2,
  Eye,
  EyeOff,
  Info,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getDashboardRoute } from '../components/RouteGuards';

const INITIAL_FORM = {
  fullName: '',
  institutionalEmail: '',
  phoneNumber: '',
  password: '',
  confirmPassword: '',
  role: 'PASSENGER',
  licenseNumber: '',
  orCrNumber: '',
  plateNumber: '',
  vehicleMake: '',
  vehicleModel: '',
  vehicleColor: '',
};

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState(INITIAL_FORM);
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isDriver = form.role === 'DRIVER';
  const emailLower = form.institutionalEmail.trim().toLowerCase();
  const isRecommendedDomain = emailLower.endsWith('@cit.edu') || emailLower.endsWith('.edu.ph');

  const updateField = (name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const validateClient = () => {
    const errors = {};
    if (!form.fullName.trim() || form.fullName.trim().length < 2) {
      errors.fullName = 'Full name must be at least 2 characters.';
    }
    if (!form.institutionalEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.institutionalEmail.trim())) {
      errors.institutionalEmail = 'Please enter a valid email address.';
    }
    if (!form.phoneNumber.trim()) {
      errors.phoneNumber = 'Phone number is required for SMS trip alerts.';
    }
    if (form.password.length < 8) {
      errors.password = 'Password must be at least 8 characters long.';
    }
    if (form.password !== form.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match.';
    }
    if (isDriver) {
      if (!form.licenseNumber.trim()) errors.licenseNumber = "Driver's license number is required.";
      if (!form.orCrNumber.trim()) errors.orCrNumber = 'OR/CR reference number is required.';
      if (!form.plateNumber.trim()) errors.plateNumber = 'Plate number is required.';
      if (!form.vehicleMake.trim()) errors.vehicleMake = 'Vehicle make is required.';
      if (!form.vehicleModel.trim()) errors.vehicleModel = 'Vehicle model is required.';
      if (!form.vehicleColor.trim()) errors.vehicleColor = 'Vehicle color is required.';
    }
    return errors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setGeneralError('');
    const clientErrors = validateClient();
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      setGeneralError('Please fix the highlighted fields.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        fullName: form.fullName.trim(),
        institutionalEmail: form.institutionalEmail.trim(),
        phoneNumber: form.phoneNumber.trim(),
        password: form.password,
        role: form.role,
        ...(isDriver
          ? {
              licenseNumber: form.licenseNumber.trim(),
              orCrNumber: form.orCrNumber.trim(),
              plateNumber: form.plateNumber.trim(),
              vehicleMake: form.vehicleMake.trim(),
              vehicleModel: form.vehicleModel.trim(),
              vehicleColor: form.vehicleColor.trim(),
            }
          : {}),
      };

      const user = await register(payload);
      navigate(getDashboardRoute(user.role), { replace: true });
    } catch (err) {
      setFieldErrors(err.fieldErrors || {});
      setGeneralError(err.message || 'Registration failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const renderError = (field) =>
    fieldErrors[field] ? (
      <p className="mt-1 text-xs font-medium text-red-700">{fieldErrors[field]}</p>
    ) : null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-red-50/40 to-amber-50/50 py-10 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl">
        <div className="text-center mb-7">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-cit-maroon text-white shadow-md">
            <CarFront className="h-7 w-7 text-amber-300" />
          </div>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">
            Create your Bya<span className="text-cit-maroon">HERO</span> Account
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Join the CIT-U campus carpooling and commuter coordination network.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-xl shadow-slate-200/70 p-6 sm:p-8">
          {generalError && (
            <div
              role="alert"
              className="mb-6 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              <AlertCircle className="h-5 w-5 shrink-0 text-red-600 mt-0.5" />
              <span>{generalError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6" noValidate>
            {/* Role Selection */}
            <div>
              <label className="block text-sm font-bold text-slate-800 mb-2">
                Select Account Role
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => updateField('role', 'PASSENGER')}
                  className={`flex items-start gap-3 rounded-xl border-2 p-4 text-left transition ${
                    form.role === 'PASSENGER'
                      ? 'border-cit-maroon bg-red-50/60'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <UserCheck
                    className={`h-5 w-5 shrink-0 mt-0.5 ${
                      form.role === 'PASSENGER' ? 'text-cit-maroon' : 'text-slate-500'
                    }`}
                  />
                  <div>
                    <p className="text-sm font-bold text-slate-900">Passenger</p>
                    <p className="text-xs text-slate-600">
                      Student or faculty seeking shared campus rides.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => updateField('role', 'DRIVER')}
                  className={`flex items-start gap-3 rounded-xl border-2 p-4 text-left transition ${
                    form.role === 'DRIVER'
                      ? 'border-cit-maroon bg-red-50/60'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <CarFront
                    className={`h-5 w-5 shrink-0 mt-0.5 ${
                      form.role === 'DRIVER' ? 'text-cit-maroon' : 'text-slate-500'
                    }`}
                  />
                  <div>
                    <p className="text-sm font-bold text-slate-900">Driver</p>
                    <p className="text-xs text-slate-600">
                      Vehicle owner offering spare seats (requires Admin audit).
                    </p>
                  </div>
                </button>
              </div>
            </div>

            {/* Core User Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label htmlFor="fullName" className="block text-sm font-semibold text-slate-800">
                  Full Name
                </label>
                <input
                  id="fullName"
                  type="text"
                  value={form.fullName}
                  onChange={(e) => updateField('fullName', e.target.value)}
                  placeholder="Serge Ylan M. Soldano"
                  className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-cit-maroon focus:outline-none focus:ring-2 focus:ring-cit-maroon/20"
                />
                {renderError('fullName')}
              </div>

              <div>
                <label htmlFor="institutionalEmail" className="block text-sm font-semibold text-slate-800">
                  Email Address
                </label>
                <input
                  id="institutionalEmail"
                  type="email"
                  value={form.institutionalEmail}
                  onChange={(e) => updateField('institutionalEmail', e.target.value)}
                  placeholder="name@cit.edu"
                  className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-cit-maroon focus:outline-none focus:ring-2 focus:ring-cit-maroon/20"
                />
                <div className="mt-1.5 flex items-center gap-1.5 text-xs">
                  {form.institutionalEmail && isRecommendedDomain ? (
                    <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Institutional domain verified (@cit.edu / .edu.ph)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-amber-800">
                      <Info className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        <strong>@cit.edu</strong> institutional email is recommended (any valid email accepted).
                      </span>
                    </span>
                  )}
                </div>
                {renderError('institutionalEmail')}
              </div>

              <div>
                <label htmlFor="phoneNumber" className="block text-sm font-semibold text-slate-800">
                  Mobile Number
                </label>
                <input
                  id="phoneNumber"
                  type="tel"
                  value={form.phoneNumber}
                  onChange={(e) => updateField('phoneNumber', e.target.value)}
                  placeholder="09171234567"
                  className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-cit-maroon focus:outline-none focus:ring-2 focus:ring-cit-maroon/20"
                />
                {renderError('phoneNumber')}
              </div>

              <div>
                <label htmlFor="password" className="block text-sm font-semibold text-slate-800">
                  Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={form.password}
                    onChange={(e) => updateField('password', e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="block w-full rounded-xl border border-slate-300 pl-3.5 pr-10 py-2.5 text-sm focus:border-cit-maroon focus:outline-none focus:ring-2 focus:ring-cit-maroon/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-700"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {renderError('password')}
              </div>

              <div>
                <label htmlFor="confirmPassword" className="block text-sm font-semibold text-slate-800">
                  Confirm Password
                </label>
                <input
                  id="confirmPassword"
                  type={showPassword ? 'text' : 'password'}
                  value={form.confirmPassword}
                  onChange={(e) => updateField('confirmPassword', e.target.value)}
                  placeholder="Re-enter password"
                  className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-cit-maroon focus:outline-none focus:ring-2 focus:ring-cit-maroon/20"
                />
                {renderError('confirmPassword')}
              </div>
            </div>

            {/* Driver Verification Fields (SRS FR-1.2) */}
            {isDriver && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 sm:p-5 space-y-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Driver & Vehicle Verification Details (SRS FR-1.2)
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    License and OR/CR credentials are encrypted at rest and audited by Campus Safety Administrators before you can publish rides.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="licenseNumber" className="block text-xs font-semibold text-slate-800">
                      Driver&apos;s License Number
                    </label>
                    <input
                      id="licenseNumber"
                      type="text"
                      value={form.licenseNumber}
                      onChange={(e) => updateField('licenseNumber', e.target.value)}
                      placeholder="G01-22-001234"
                      className="mt-1 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-cit-maroon focus:outline-none focus:ring-2 focus:ring-cit-maroon/20"
                    />
                    {renderError('licenseNumber')}
                  </div>

                  <div>
                    <label htmlFor="orCrNumber" className="block text-xs font-semibold text-slate-800">
                      Vehicle OR/CR Number
                    </label>
                    <input
                      id="orCrNumber"
                      type="text"
                      value={form.orCrNumber}
                      onChange={(e) => updateField('orCrNumber', e.target.value)}
                      placeholder="ORCR-2026-0091"
                      className="mt-1 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-cit-maroon focus:outline-none focus:ring-2 focus:ring-cit-maroon/20"
                    />
                    {renderError('orCrNumber')}
                  </div>

                  <div>
                    <label htmlFor="plateNumber" className="block text-xs font-semibold text-slate-800">
                      Plate Number
                    </label>
                    <input
                      id="plateNumber"
                      type="text"
                      value={form.plateNumber}
                      onChange={(e) => updateField('plateNumber', e.target.value)}
                      placeholder="GAA 1234"
                      className="mt-1 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm uppercase focus:border-cit-maroon focus:outline-none focus:ring-2 focus:ring-cit-maroon/20"
                    />
                    {renderError('plateNumber')}
                  </div>

                  <div>
                    <label htmlFor="vehicleMake" className="block text-xs font-semibold text-slate-800">
                      Vehicle Make
                    </label>
                    <input
                      id="vehicleMake"
                      type="text"
                      value={form.vehicleMake}
                      onChange={(e) => updateField('vehicleMake', e.target.value)}
                      placeholder="Toyota"
                      className="mt-1 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-cit-maroon focus:outline-none focus:ring-2 focus:ring-cit-maroon/20"
                    />
                    {renderError('vehicleMake')}
                  </div>

                  <div>
                    <label htmlFor="vehicleModel" className="block text-xs font-semibold text-slate-800">
                      Vehicle Model
                    </label>
                    <input
                      id="vehicleModel"
                      type="text"
                      value={form.vehicleModel}
                      onChange={(e) => updateField('vehicleModel', e.target.value)}
                      placeholder="Vios"
                      className="mt-1 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-cit-maroon focus:outline-none focus:ring-2 focus:ring-cit-maroon/20"
                    />
                    {renderError('vehicleModel')}
                  </div>

                  <div>
                    <label htmlFor="vehicleColor" className="block text-xs font-semibold text-slate-800">
                      Vehicle Color
                    </label>
                    <input
                      id="vehicleColor"
                      type="text"
                      value={form.vehicleColor}
                      onChange={(e) => updateField('vehicleColor', e.target.value)}
                      placeholder="Silver"
                      className="mt-1 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-cit-maroon focus:outline-none focus:ring-2 focus:ring-cit-maroon/20"
                    />
                    {renderError('vehicleColor')}
                  </div>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-cit-maroon px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-cit-maroon-dark focus:outline-none focus:ring-2 focus:ring-cit-maroon focus:ring-offset-2 transition disabled:opacity-60"
            >
              {submitting ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>

          <div className="mt-6 border-t border-slate-200 pt-5 text-center text-sm text-slate-600">
            Already have an account?{' '}
            <Link to="/login" className="font-bold text-cit-maroon hover:underline">
              Sign in here
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
