import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, KeyRound, Mail } from 'lucide-react';
import { authApi } from '../api/client';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setResult(null);

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await authApi.forgotPassword({ email: email.trim() });
      setResult(data);
    } catch (err) {
      setError(err.message || 'Unable to process password reset request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-red-50/40 to-amber-50/50 flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-cit-maroon text-white shadow-lg">
          <KeyRound className="h-7 w-7 text-amber-300" />
        </div>
        <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900">
          Reset Your Password
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Request a secure, single-use recovery token (expires in 15 minutes).
        </p>
      </div>

      <div className="mt-7 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 shadow-xl shadow-slate-200/70 rounded-2xl border border-slate-200 sm:px-9">
          {error && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800"
            >
              <AlertCircle className="h-5 w-5 shrink-0 text-red-600 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {result && (
            <div className="mb-5 space-y-3">
              <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-900">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700 mt-0.5" />
                <div>
                  <p className="font-semibold">{result.message}</p>
                  <p className="text-xs text-emerald-800 mt-0.5">
                    Valid for {result.expiresInMinutes} minutes and single-use only.
                  </p>
                </div>
              </div>

              {result.demoResetPath && (
                <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950 space-y-2">
                  <p className="font-bold uppercase tracking-wide text-amber-900">
                    Demo Recovery Link (Local Preview)
                  </p>
                  <p className="text-amber-900">
                    Because external SMTP email is not configured in this environment, use the single-use recovery link below:
                  </p>
                  <Link
                    to={result.demoResetPath}
                    className="inline-flex w-full items-center justify-center rounded-lg bg-cit-maroon px-3.5 py-2 text-xs font-bold text-white hover:bg-cit-maroon-dark transition"
                  >
                    Proceed to Reset Password
                  </Link>
                </div>
              )}
            </div>
          )}

          <form className="space-y-4" onSubmit={handleSubmit} noValidate>
            <div>
              <label htmlFor="reset-email" className="block text-sm font-semibold text-slate-800">
                Registered Email Address
              </label>
              <div className="relative mt-1.5">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  id="reset-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="juan.delacruz@cit.edu"
                  className="block w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-cit-maroon focus:outline-none focus:ring-2 focus:ring-cit-maroon/20"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-cit-maroon px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-cit-maroon-dark focus:outline-none focus:ring-2 focus:ring-cit-maroon focus:ring-offset-2 transition disabled:opacity-60"
            >
              {submitting ? 'Generating Reset Link...' : 'Send Reset Link'}
            </button>
          </form>

          <div className="mt-6 border-t border-slate-200 pt-5 text-center">
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-cit-maroon hover:underline"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
