import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getDashboardRoute } from '../components/RouteGuards';

export default function UnauthorizedPage() {
  const { user } = useAuth();
  const target = user ? getDashboardRoute(user.role) : '/login';

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-lg">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-100 text-red-700">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <h1 className="mt-4 text-2xl font-extrabold text-slate-900">Access Restricted</h1>
        <p className="mt-2 text-sm text-slate-600">
          Your current role (<span className="font-bold text-cit-maroon">{user?.role || 'Guest'}</span>) does not have permission to view this page.
        </p>
        <Link
          to={target}
          className="mt-6 inline-flex items-center justify-center rounded-xl bg-cit-maroon px-5 py-2.5 text-sm font-bold text-white hover:bg-cit-maroon-dark transition"
        >
          Return to My Dashboard
        </Link>
      </div>
    </div>
  );
}
