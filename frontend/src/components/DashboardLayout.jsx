import { useState } from 'react';
import { CarFront, LogOut, Menu, ShieldCheck, UserCheck, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ROLE_META = {
  PASSENGER: {
    label: 'Passenger Portal',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    icon: UserCheck,
  },
  DRIVER: {
    label: 'Driver Portal',
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-200',
    icon: CarFront,
  },
  ADMIN: {
    label: 'Campus Safety Admin',
    badgeClass: 'bg-red-100 text-red-900 border-red-200',
    icon: ShieldCheck,
  },
};

export default function DashboardLayout({
  navItems,
  activeTab,
  onSelectTab,
  children,
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const roleMeta = ROLE_META[user?.role] || ROLE_META.PASSENGER;
  const RoleIcon = roleMeta.icon;

  const handleLogout = async () => {
    setLoggingOut(true);
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between bg-cit-maroon px-4 py-3 text-white shadow-md">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/15 font-black tracking-tight">
            BH
          </div>
          <div>
            <p className="text-base font-bold leading-none">ByaHERO</p>
            <p className="text-[11px] text-amber-200">{roleMeta.label}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          className="rounded-lg p-2 hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-amber-300"
          aria-label="Toggle navigation menu"
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {/* Sidebar Navigation */}
      <aside
        className={`${
          mobileMenuOpen ? 'block' : 'hidden'
        } lg:flex lg:w-72 lg:flex-col lg:justify-between bg-white border-r border-slate-200 shadow-sm z-20`}
      >
        <div>
          {/* Brand Header (Desktop) */}
          <div className="hidden lg:flex items-center gap-3 px-6 py-5 bg-cit-maroon text-white">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500 text-slate-950 font-black text-lg shadow">
              BH
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight">ByaHERO</h1>
              <p className="text-xs text-red-100">CIT-U Campus Carpooling</p>
            </div>
          </div>

          {/* User Summary */}
          <div className="p-5 border-b border-slate-100">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-slate-900">{user?.fullName}</p>
                <p className="truncate text-xs text-slate-600">{user?.institutionalEmail}</p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${roleMeta.badgeClass}`}
              >
                <RoleIcon className="h-3.5 w-3.5" />
                {user?.role}
              </span>
              {user?.institutionalDomain && (
                <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                  Campus Domain
                </span>
              )}
            </div>
          </div>

          {/* Role-Specific Navigation */}
          <nav className="p-3 space-y-1" aria-label="Dashboard navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                    active
                      ? 'bg-cit-maroon text-white shadow-sm'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {item.badge && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        active ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-900'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Logout Footer */}
        <div className="p-4 border-t border-slate-200">
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="w-full flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-red-50 hover:text-red-800 hover:border-red-200 transition disabled:opacity-60"
          >
            <LogOut className="h-4 w-4" />
            {loggingOut ? 'Signing out...' : 'Sign Out'}
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
        {children}
      </main>
    </div>
  );
}
