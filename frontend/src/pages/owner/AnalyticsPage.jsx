import { useState, useEffect, useCallback } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  IndianRupee,
  ShoppingBag,
  Receipt,
  Clock,
  Download,
  Printer,
  Award,
  Store,
  Info,
} from 'lucide-react';
import api from '../../api/axios';
import { useStall } from '../../context/StallContext';

const formatINR = (val) => `₹${Number(val || 0).toLocaleString('en-IN')}`;

const CATEGORY_NAMES = {
  raw_materials: 'Raw Materials',
  snacks_icecream: 'Snacks & Ice Cream',
  rent: 'Rent',
  electricity: 'Electricity / Gas',
  wages: 'Worker Wages',
  maintenance: 'Maintenance',
  other: 'Other',
};

const AnalyticsPage = () => {
  const { selectedStallId, selectedStall } = useStall();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [chartPeriod, setChartPeriod] = useState('daily'); // 'daily' | 'weekly' | 'monthly'
  const [exporting, setExporting] = useState(false);

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/analytics/overview?stallId=${selectedStallId}`);
      setData(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load analytics.');
    } finally {
      setLoading(false);
    }
  }, [selectedStallId]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  const handleDownloadCSV = async () => {
    setExporting(true);
    try {
      const res = await api.get(
        `/analytics/export-csv?stallId=${selectedStallId}`,
        { responseType: 'blob' }
      );
      const blob = new Blob([res.data], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `smart-stall-report-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch {
      alert('Failed to download CSV report.');
    } finally {
      setExporting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-28 bg-white rounded-2xl border border-slate-200 animate-pulse"
            />
          ))}
        </div>
        <div className="h-72 bg-white rounded-2xl border border-slate-200 animate-pulse" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm">
        {error || 'No analytics data available.'}
      </div>
    );
  }

  const s = data.summary || {};
  const chartData =
    chartPeriod === 'daily'
      ? data.charts?.daily || []
      : chartPeriod === 'weekly'
      ? data.charts?.weekly || []
      : data.charts?.monthly || [];

  const stallComparison = data.stallComparison || [];
  const productReport = data.productReport || [];
  const expenseBreakdown = data.expenseBreakdown || [];

  return (
    <div className="space-y-6">
      {/* Header & Export Buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
            Analytics &amp; Profit/Loss Reports
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Scope:{' '}
            <strong>
              {selectedStall
                ? `${selectedStall.name} (${selectedStall.stallCode})`
                : 'All Stalls Combined'}
            </strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 print:hidden">
          <button
            onClick={handleDownloadCSV}
            disabled={exporting}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-sm cursor-pointer disabled:opacity-60"
          >
            <Download className="w-4 h-4" />
            <span>{exporting ? 'Exporting...' : 'Download CSV Report'}</span>
          </button>

          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print / PDF</span>
          </button>
        </div>
      </div>

      {/* Revenue vs Profit Explanation */}
      <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200 text-blue-950 text-xs leading-relaxed flex items-start gap-2.5">
        <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
        <span>
          <strong>Accounting Rule:</strong> Total Sales (Revenue) and Net Profit are
          calculated separately.{' '}
          <strong>Net Profit = Verified Paid Sales − Recorded Business Expenses</strong>{' '}
          (raw materials, snacks/ice cream purchases, rent, electricity, wages, etc.).
        </span>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase text-slate-500">
              Sales Today
            </span>
            <IndianRupee className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900 mt-2">
            {formatINR(s.salesToday)}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {s.ordersToday} paid orders today
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase text-slate-500">
              Sales This Week
            </span>
            <BarChart3 className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900 mt-2">
            {formatINR(s.salesThisWeek)}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {s.ordersThisWeek} orders • Week Net: {formatINR(s.netProfitThisWeek)}
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase text-slate-500">
              Sales This Month
            </span>
            <ShoppingBag className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900 mt-2">
            {formatINR(s.salesThisMonth)}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {s.ordersThisMonth} orders • All-time: {s.totalOrders} orders
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase text-slate-500">
              Pending Kitchen Orders
            </span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900 mt-2">
            {s.pendingOrders}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Currently New / Preparing / Ready
          </p>
        </div>
      </div>

      {/* Profit & Loss Summary Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200">
          <p className="text-xs font-semibold uppercase text-slate-500">
            Total Revenue (All-Time / This Month)
          </p>
          <p className="text-2xl font-black text-emerald-600 mt-2">
            {formatINR(s.totalRevenue)}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            This month: {formatINR(s.salesThisMonth)}
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase text-slate-500">
              Total Recorded Expenses
            </p>
            <Receipt className="w-4 h-4 text-red-500" />
          </div>
          <p className="text-2xl font-black text-red-600 mt-2">
            {formatINR(s.totalExpenses)}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            This month: {formatINR(s.expensesThisMonth)} • Today:{' '}
            {formatINR(s.expensesToday)}
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase text-slate-500">
              Net Profit (Revenue − Expenses)
            </p>
            {s.netProfitAllTime >= 0 ? (
              <TrendingUp className="w-4 h-4 text-emerald-600" />
            ) : (
              <TrendingDown className="w-4 h-4 text-red-600" />
            )}
          </div>
          <p
            className={`text-2xl font-black mt-2 ${
              s.netProfitAllTime >= 0 ? 'text-emerald-700' : 'text-red-600'
            }`}
          >
            {formatINR(s.netProfitAllTime)}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            This month: {formatINR(s.netProfitThisMonth)} • Today:{' '}
            {formatINR(s.netProfitToday)}
          </p>
        </div>
      </div>

      {/* Period Toggle for Graphs */}
      <div className="flex items-center justify-between flex-wrap gap-3 pt-2">
        <h2 className="text-lg font-bold text-slate-900">
          Sales &amp; Profit/Loss Graphs
        </h2>
        <div className="flex items-center gap-2 print:hidden">
          {[
            { id: 'daily', label: 'Daily (14 Days)' },
            { id: 'weekly', label: 'Weekly (8 Weeks)' },
            { id: 'monthly', label: 'Monthly (6 Months)' },
          ].map((p) => (
            <button
              key={p.id}
              onClick={() => setChartPeriod(p.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition ${
                chartPeriod === p.id
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Two Main Recharts Graphs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Sales Revenue Trend */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
          <h3 className="font-bold text-slate-900 text-sm mb-4">
            Sales Revenue Trend ({chartPeriod})
          </h3>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(val) => formatINR(val)} />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  name="Sales (₹)"
                  stroke="#f59e0b"
                  fill="#fef3c7"
                  strokeWidth={2.5}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Profit & Loss Graph */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
          <h3 className="font-bold text-slate-900 text-sm mb-4">
            Profit &amp; Loss Comparison ({chartPeriod})
          </h3>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(val) => formatINR(val)} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="revenue" name="Revenue" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="expenses" name="Expenses" fill="#ef4444" radius={[4, 4, 0, 0]} />
                <Bar dataKey="netProfit" name="Net Profit" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Stall 1 vs Stall 2 Comparison */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-bold text-slate-900 flex items-center gap-2">
              <Store className="w-4 h-4 text-amber-600" />
              <span>Stall-Wise Performance Comparison</span>
            </h3>
            <p className="text-xs text-slate-500">
              Side-by-side revenue, expenses, and net profit across all stalls
            </p>
          </div>
        </div>

        {stallComparison.length === 0 ? (
          <p className="text-sm text-slate-500">No stalls created yet.</p>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-center">
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stallComparison}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="stallCode" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(val) => formatINR(val)} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="revenue" name="Revenue" fill="#10b981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="expenses" name="Expenses" fill="#ef4444" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="netProfit" name="Net Profit" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase text-slate-500">
                    <th className="py-3 px-3.5">Stall</th>
                    <th className="py-3 px-3.5">Orders</th>
                    <th className="py-3 px-3.5">Revenue</th>
                    <th className="py-3 px-3.5">Expenses</th>
                    <th className="py-3 px-3.5">Net Profit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {stallComparison.map((st) => (
                    <tr key={st.stallId}>
                      <td className="py-3 px-3.5">
                        <p className="font-bold text-slate-900">{st.name}</p>
                        <p className="text-[11px] text-slate-500">{st.stallCode}</p>
                      </td>
                      <td className="py-3 px-3.5 font-semibold">{st.orders}</td>
                      <td className="py-3 px-3.5 font-bold text-emerald-700">
                        {formatINR(st.revenue)}
                      </td>
                      <td className="py-3 px-3.5 font-bold text-red-600">
                        {formatINR(st.expenses)}
                      </td>
                      <td
                        className={`py-3 px-3.5 font-extrabold ${
                          st.netProfit >= 0 ? 'text-slate-900' : 'text-red-600'
                        }`}
                      >
                        {formatINR(st.netProfit)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Product-Wise Sales Report + Expense Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Product-Wise Sales Report (Best-Selling First) */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="font-bold text-slate-900 flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-500" />
              <span>Product-Wise Sales &amp; Best Sellers</span>
            </h3>
            <span className="text-xs text-slate-500">
              {productReport.length} item(s) sold
            </span>
          </div>

          {productReport.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No paid product sales recorded yet for this selection.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase text-slate-500">
                    <th className="py-3 px-4">#</th>
                    <th className="py-3 px-4">Product Name</th>
                    <th className="py-3 px-4">Units Sold</th>
                    <th className="py-3 px-4 text-right">Total Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {productReport.map((prod, idx) => (
                    <tr key={prod.productId || prod.productName}>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold ${
                            idx === 0
                              ? 'bg-amber-500 text-slate-950'
                              : idx < 3
                              ? 'bg-amber-100 text-amber-900'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {idx + 1}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-900">
                        {prod.productName}
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-700">
                        {prod.totalQuantity} pcs
                      </td>
                      <td className="py-3 px-4 text-right font-extrabold text-emerald-700">
                        {formatINR(prod.totalRevenue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Expense Category Breakdown */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
          <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
            <Receipt className="w-4 h-4 text-red-500" />
            <span>Expenses by Category</span>
          </h3>

          {expenseBreakdown.length === 0 ? (
            <p className="text-sm text-slate-500">No expenses recorded yet.</p>
          ) : (
            <div className="space-y-3">
              {expenseBreakdown.map((cat) => {
                const pct =
                  s.totalExpenses > 0
                    ? Math.round((cat.total / s.totalExpenses) * 100)
                    : 0;
                return (
                  <div key={cat.category} className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-slate-700">
                        {CATEGORY_NAMES[cat.category] || cat.category}
                      </span>
                      <span className="text-slate-900">
                        {formatINR(cat.total)} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-red-500 rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AnalyticsPage;