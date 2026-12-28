import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Store,
  Users,
  IndianRupee,
  ShoppingBag,
  TrendingUp,
  TrendingDown,
  Plus,
  ArrowRight,
  MapPin,
  Clock,
  AlertTriangle,
  Award,
  BarChart3,
  Receipt,
} from 'lucide-react';
import api from '../../api/axios';
import { useStall } from '../../context/StallContext';

const formatINR = (v) => `₹${Number(v || 0).toLocaleString('en-IN')}`;

const OwnerDashboardPage = () => {
  const { selectedStallId, selectedStall } = useStall();
  const [summary, setSummary] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadDashboard = async () => {
      setLoading(true);
      setError('');
      try {
        const [sumRes, anaRes] = await Promise.all([
          api.get(`/stalls/dashboard/summary?stallId=${selectedStallId}`),
          api.get(`/analytics/overview?stallId=${selectedStallId}`),
        ]);
        setSummary(sumRes.data);
        setAnalytics(anaRes.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load dashboard data.');
      } finally {
        setLoading(false);
      }
    };
    loadDashboard();
  }, [selectedStallId]);

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-28 rounded-2xl bg-white border border-slate-200 animate-pulse"
          />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm">
        {error}
      </div>
    );
  }

  const m = summary?.metrics || {};
  const s = analytics?.summary || {};
  const stalls = summary?.stalls || [];
  const stallComparison = analytics?.stallComparison || [];
  const bestSellers = analytics?.bestSellingProducts || [];

  const perfMap = Object.fromEntries(
    stallComparison.map((st) => [st.stallId?.toString(), st])
  );

  const statCards = [
    {
      label: 'Sales Today',
      value: formatINR(s.salesToday),
      sub: `${s.ordersToday ?? 0} verified orders today`,
      icon: IndianRupee,
      color: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Sales This Week',
      value: formatINR(s.salesThisWeek),
      sub: `${s.ordersThisWeek ?? 0} orders this week`,
      icon: BarChart3,
      color: 'bg-blue-50 text-blue-600',
    },
    {
      label: 'Sales This Month',
      value: formatINR(s.salesThisMonth),
      sub: `${s.ordersThisMonth ?? 0} orders • Total: ${s.totalOrders ?? 0}`,
      icon: ShoppingBag,
      color: 'bg-amber-50 text-amber-600',
    },
    {
      label: 'Expenses (This Month)',
      value: formatINR(s.expensesThisMonth),
      sub: `Today: ${formatINR(s.expensesToday)} • All-time: ${formatINR(s.totalExpenses)}`,
      icon: Receipt,
      color: 'bg-red-50 text-red-600',
    },
    {
      label: 'Net Profit (This Month)',
      value: formatINR(s.netProfitThisMonth),
      sub: `Today Net: ${formatINR(s.netProfitToday)} (Sales − Expenses)`,
      icon: s.netProfitThisMonth >= 0 ? TrendingUp : TrendingDown,
      color:
        s.netProfitThisMonth >= 0
          ? 'bg-emerald-50 text-emerald-700'
          : 'bg-red-50 text-red-600',
    },
    {
      label: 'Pending Kitchen Orders',
      value: s.pendingOrders ?? 0,
      sub: 'Paid orders in New / Preparing / Ready',
      icon: Clock,
      color: 'bg-amber-50 text-amber-700',
    },
    {
      label: 'Active Stalls & Staff',
      value: `${m.activeStalls ?? 0} Stalls • ${m.activeWorkers ?? 0} Staff`,
      sub: `${m.totalStalls ?? 0} total stalls • ${m.totalWorkers ?? 0} staff`,
      icon: Users,
      color: 'bg-purple-50 text-purple-600',
    },
    {
      label: 'Low-Stock Alerts',
      value: m.lowStockAlerts ?? 0,
      sub: m.lowStockAlerts > 0 ? 'Tap Inventory to restock' : 'All stock healthy',
      icon: AlertTriangle,
      color:
        m.lowStockAlerts > 0
          ? 'bg-red-100 text-red-600'
          : 'bg-slate-100 text-slate-500',
      linkTo: '/owner/inventory',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
            {selectedStall ? selectedStall.name : 'All Stalls Overview'}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {selectedStall
              ? `${selectedStall.location} • Token Prefix: ${selectedStall.tokenPrefix}`
              : 'Live combined performance across your street food stalls'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/owner/analytics"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition"
          >
            <BarChart3 className="w-4 h-4 text-amber-400" />
            <span>Full Reports &amp; P&amp;L</span>
          </Link>
          <Link
            to="/owner/expenses"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-sm font-semibold transition"
          >
            <Plus className="w-4 h-4" />
            <span>Log Expense</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          const inner = (
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs h-full hover:border-amber-300 transition">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {card.label}
                </span>
                <div className={`p-2.5 rounded-xl ${card.color}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <p className="mt-3 text-xl sm:text-2xl font-extrabold text-slate-900">
                {card.value}
              </p>
              <p className="mt-1 text-xs text-slate-500">{card.sub}</p>
            </div>
          );

          return card.linkTo ? (
            <Link key={card.label} to={card.linkTo} className="block">
              {inner}
            </Link>
          ) : (
            <div key={card.label}>{inner}</div>
          );
        })}
      </div>

      {/* Stall Performance & Best Sellers */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Stall-by-Stall Performance */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="font-bold text-slate-900">Stall Performance</h2>
              <p className="text-xs text-slate-500">
                Each stall has isolated menus, QR codes, stock, and workers
              </p>
            </div>
            <Link
              to="/owner/stalls"
              className="text-xs font-semibold text-amber-600 hover:text-amber-700 inline-flex items-center gap-1"
            >
              <span>Manage Stalls</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {stalls.length === 0 ? (
            <div className="p-10 text-center">
              <Store className="w-8 h-8 text-amber-500 mx-auto mb-2" />
              <p className="font-semibold text-slate-900">No Stalls Created Yet</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200">
              {stalls.map((stall) => {
                const perf = perfMap[stall._id.toString()] || {};
                return (
                  <div key={stall._id} className="p-5 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                            {stall.stallCode} • Token: {stall.tokenPrefix}-001
                          </span>
                          <h3 className="text-base font-bold text-slate-900 mt-2">
                            {stall.name}
                          </h3>
                        </div>
                        <span
                          className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                            stall.isActive
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-red-50 text-red-700 border border-red-200'
                          }`}
                        >
                          {stall.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </div>

                      <p className="mt-2 text-xs text-slate-500 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        <span>{stall.location}</span>
                      </p>

                      <div className="mt-4 grid grid-cols-3 gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200/80 text-center">
                        <div>
                          <p className="text-[10px] font-semibold uppercase text-slate-500">
                            Revenue
                          </p>
                          <p className="text-xs sm:text-sm font-extrabold text-emerald-700">
                            {formatINR(perf.revenue)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] font-semibold uppercase text-slate-500">
                            Expenses
                          </p>
                          <p className="text-xs sm:text-sm font-extrabold text-red-600">
                            {formatINR(perf.expenses)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] font-semibold uppercase text-slate-500">
                            Net Profit
                          </p>
                          <p className="text-xs sm:text-sm font-extrabold text-slate-900">
                            {formatINR(perf.netProfit)}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Best-Selling Products */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="font-bold text-slate-900 flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-500" />
              <span>Best Sellers</span>
            </h2>
            <Link
              to="/owner/analytics"
              className="text-xs font-semibold text-amber-600 hover:text-amber-700"
            >
              All Products
            </Link>
          </div>

          {bestSellers.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              Top selling items will appear here once paid orders are placed.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {bestSellers.map((prod, idx) => (
                <div
                  key={prod.productId || prod.productName}
                  className="px-5 py-3.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-6 h-6 rounded-full bg-amber-100 text-amber-900 font-bold text-xs flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {prod.productName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {prod.totalQuantity} sold
                      </p>
                    </div>
                  </div>
                  <p className="text-sm font-extrabold text-emerald-700 shrink-0">
                    {formatINR(prod.totalRevenue)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default OwnerDashboardPage;