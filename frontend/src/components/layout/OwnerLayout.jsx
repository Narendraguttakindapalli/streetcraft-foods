import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Store,
  Users,
  Coffee,
  CreditCard,
  Package,
  Receipt,
  BarChart3,
  Code2,
  LogOut,
  Menu,
  X,
  ChevronDown,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useStall } from '../../context/StallContext';

const OwnerLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const { stalls, selectedStallId, setSelectedStallId } = useStall();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const ownerInitial = user?.name?.trim()?.charAt(0)?.toUpperCase() || 'O';

  const navItems = [
    { to: '/owner/dashboard', label: 'Dashboard', icon: LayoutDashboard, active: true },
    { to: '/owner/stalls', label: 'Stalls & QR URLs', icon: Store, active: true },
    { to: '/owner/workers', label: 'Workers', icon: Users, active: true },
    { to: '/owner/menu', label: 'Menu & Categories', icon: Coffee, active: true },
    { to: '/owner/payments', label: 'Payments & Refunds', icon: CreditCard, active: true },
    { to: '/owner/inventory', label: 'Inventory', icon: Package, active: true },
    { to: '/owner/expenses', label: 'Expenses', icon: Receipt, active: true },
    { to: '/owner/analytics', label: 'Analytics & P&L', icon: BarChart3, active: true },
    { to: '/owner/about', label: 'About Team', icon: Code2, active: true },
  ];

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-slate-900 text-white">
      <div className="p-5 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500 flex items-center justify-center font-bold text-slate-950 text-lg">
            OD
          </div>
          <div>
            <h1 className="font-bold text-base tracking-tight">OwnerDesk</h1>
            <p className="text-xs text-slate-400">Owner Control Panel</p>
          </div>
        </div>
        <button
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden text-slate-400 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                  isActive
                    ? 'bg-amber-500 text-slate-950 font-semibold shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`
              }
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-800">
        <div className="px-3 py-2.5 mb-2 rounded-xl bg-slate-800/60 flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-amber-500 text-slate-950 font-black text-sm flex items-center justify-center shrink-0 shadow-xs">
            {ownerInitial}
          </div>
          <div className="min-w-0">
            <p className="text-[11px] text-slate-400 leading-tight">Owner</p>
            <p className="text-sm font-bold text-white truncate">{user?.name}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-medium text-red-300 hover:bg-red-500/10 hover:text-red-200 transition cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50">
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/60"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10">
            <SidebarContent />
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-slate-900">
                Central Business Operations
              </h2>
              <p className="text-xs text-slate-500 hidden sm:block">
                Manage both stalls, staff, menus, and profits in real time
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-500 hidden sm:inline">
              Viewing:
            </span>
            <div className="relative">
              <select
                value={selectedStallId}
                onChange={(e) => setSelectedStallId(e.target.value)}
                className="appearance-none bg-amber-50 border border-amber-200 text-amber-950 font-semibold text-xs sm:text-sm rounded-xl pl-3.5 pr-9 py-2 focus:outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer"
              >
                <option value="all">All Stalls Combined ({stalls.length})</option>
                {stalls.map((stall) => (
                  <option key={stall._id} value={stall._id}>
                    {stall.name} ({stall.stallCode})
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-amber-800 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default OwnerLayout;