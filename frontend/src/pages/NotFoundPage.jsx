import { Link } from 'react-router-dom';
import { MapPinOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getDashboardRoute } from '../components/RouteGuards';

export default function NotFoundPage() {
  const { user } = useAuth();
  const target = user ? getDashboardRoute(user.role) : '/login';

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-lg">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-amber-800">
          <MapPinOff className="h-7 w-7" />
        </div>
        <p className="mt-4 text-xs font-extrabold uppercase tracking-widest text-cit-maroon">
          404 — Page Not Found
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-slate-900">Route Not Found</h1>
        <p className="mt-2 text-sm text-slate-600">
          The page you requested does not exist or may have been moved.
        </p>
        <Link
          to={target}
          className="mt-6 inline-flex items-center justify-center rounded-xl bg-cit-maroon px-5 py-2.5 text-sm font-bold text-white hover:bg-cit-maroon-dark transition"
        >
          {user ? 'Return to My Dashboard' : 'Go to Sign In'}
        </Link>
      </div>
    </div>
  );
}
