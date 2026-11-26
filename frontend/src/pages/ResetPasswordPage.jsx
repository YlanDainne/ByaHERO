import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import { authApi } from '../api/client';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const initialToken = searchParams.get('token') || '';

  const [token, setToken] = useState(initialToken);
  const [tokenMeta, setTokenMeta] = useState(null);
  const [tokenError, setTokenError] = useState('');
  const [validating, setValidating] = useState(Boolean(initialToken));

  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!initialToken) return;
    setValidating(true);
    authApi
      .validateResetToken(initialToken)
      .then((res) => {
        setTokenMeta(res);
        setTokenError('');
      })
      .catch((err) => {
        setTokenMeta(null);
        setTokenError(err.message || 'Invalid or expired reset token.');
      })
      .finally(() => setValidating(false));
  }, [initialToken]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    const errors = {};

    if (!token.trim()) {
      errors.token = 'Reset token is required.';
    }
    if (newPassword.length < 8) {
      errors.newPassword = 'New password must be at least 8 characters.';
    }
    if (newPassword !== confirmNewPassword) {
      errors.confirmNewPassword = 'Passwords do not match.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      const res = await authApi.resetPassword({
        token: token.trim(),
        newPassword,
        confirmNewPassword,
      });
      setSuccessMessage(res.message || 'Password reset successful.');
      setTokenError('');
    } catch (err) {
      setFieldErrors(err.fieldErrors || {});
      setSubmitError(err.message || 'Could not reset password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-red-50/40 to-amber-50/50 flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-cit-maroon text-white shadow-lg">
          <ShieldCheck className="h-7 w-7 text-amber-300" />
        </div>
        <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900">
          Set a New Password
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Enter a strong password to secure your ByaHERO account.
        </p>
      </div>

      <div className="mt-7 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 shadow-xl shadow-slate-200/70 rounded-2xl border border-slate-200 sm:px-9">
          {validating && (
            <p className="text-center text-sm text-slate-600 py-4">
              Verifying password reset token...
            </p>
          )}

          {!validating && successMessage && (
            <div className="space-y-5 text-center">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
                <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-700 mb-2" />
                <p className="font-bold">{successMessage}</p>
              </div>
              <Link
                to="/login"
                className="inline-flex w-full items-center justify-center rounded-xl bg-cit-maroon px-4 py-3 text-sm font-bold text-white hover:bg-cit-maroon-dark transition"
              >
                Sign In with New Password
              </Link>
            </div>
          )}

          {!validating && !successMessage && (
            <>
              {(tokenError || submitError) && (
                <div
                  role="alert"
                  className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800"
                >
                  <AlertCircle className="h-5 w-5 shrink-0 text-red-600 mt-0.5" />
                  <span>{tokenError || submitError}</span>
                </div>
              )}

              {tokenMeta?.valid && (
                <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900">
                  Verified reset token for <span className="font-bold">{tokenMeta.maskedEmail}</span>.
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                {!initialToken && (
                  <div>
                    <label htmlFor="reset-token" className="block text-sm font-semibold text-slate-800">
                      Reset Token
                    </label>
                    <input
                      id="reset-token"
                      type="text"
                      value={token}
                      onChange={(e) => setToken(e.target.value)}
                      placeholder="Paste your reset token"
                      className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-cit-maroon focus:outline-none focus:ring-2 focus:ring-cit-maroon/20"
                    />
                    {fieldErrors.token && (
                      <p className="mt-1 text-xs font-medium text-red-700">{fieldErrors.token}</p>
                    )}
                  </div>
                )}

                <div>
                  <label htmlFor="new-password" className="block text-sm font-semibold text-slate-800">
                    New Password
                  </label>
                  <div className="relative mt-1.5">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      id="new-password"
                      type={showPassword ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimum 8 characters"
                      className="block w-full rounded-xl border border-slate-300 pl-10 pr-10 py-2.5 text-sm focus:border-cit-maroon focus:outline-none focus:ring-2 focus:ring-cit-maroon/20"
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
                  {fieldErrors.newPassword && (
                    <p className="mt-1 text-xs font-medium text-red-700">{fieldErrors.newPassword}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="confirm-new-password" className="block text-sm font-semibold text-slate-800">
                    Confirm New Password
                  </label>
                  <div className="relative mt-1.5">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      id="confirm-new-password"
                      type={showPassword ? 'text' : 'password'}
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      placeholder="Re-enter new password"
                      className="block w-full rounded-xl border border-slate-300 pl-10 pr-3.5 py-2.5 text-sm focus:border-cit-maroon focus:outline-none focus:ring-2 focus:ring-cit-maroon/20"
                    />
                  </div>
                  {fieldErrors.confirmNewPassword && (
                    <p className="mt-1 text-xs font-medium text-red-700">{fieldErrors.confirmNewPassword}</p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={submitting || Boolean(tokenError)}
                  className="w-full rounded-xl bg-cit-maroon px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-cit-maroon-dark focus:outline-none focus:ring-2 focus:ring-cit-maroon focus:ring-offset-2 transition disabled:opacity-50"
                >
                  {submitting ? 'Updating Password...' : 'Reset Password'}
                </button>
              </form>

              <div className="mt-6 border-t border-slate-200 pt-5 flex items-center justify-between text-xs font-bold">
                <Link to="/forgot-password" className="text-slate-600 hover:text-slate-900">
                  Request a new token
                </Link>
                <Link to="/login" className="inline-flex items-center gap-1 text-cit-maroon hover:underline">
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Sign In
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
