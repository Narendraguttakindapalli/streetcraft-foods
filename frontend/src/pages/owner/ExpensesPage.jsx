import { useState, useEffect, useCallback } from 'react';
import {
  Receipt,
  Plus,
  Users,
  Edit3,
  Power,
  X,
  Calendar,
  Info,
  Store,
} from 'lucide-react';
import api from '../../api/axios';
import { useStall } from '../../context/StallContext';
import ConfirmDialog from '../../components/common/ConfirmDialog';

const EXPENSE_CATEGORIES = [
  { value: 'raw_materials', label: 'Raw Materials (Milk, Tea, Sugar, Coffee)' },
  { value: 'snacks_icecream', label: 'Snacks & Ice Cream Purchases' },
  { value: 'rent', label: 'Stall Rent' },
  { value: 'electricity', label: 'Electricity / Gas' },
  { value: 'wages', label: 'Worker Wages' },
  { value: 'maintenance', label: 'Repairs & Maintenance' },
  { value: 'other', label: 'Other Expenses' },
];

const getTodayISTString = () =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());

const ExpensesPage = () => {
  const { stalls, selectedStallId } = useStall();
  const [expenses, setExpenses] = useState([]);
  const [totalAmount, setTotalAmount] = useState(0);
  const [loading, setLoading] = useState(true);

  const [categoryFilter, setCategoryFilter] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Add / Edit Expense Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [form, setForm] = useState({
    stallId: '',
    category: 'raw_materials',
    title: '',
    amount: '',
    expenseDate: getTodayISTString(),
    paymentMode: 'cash',
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Quick Log Daily Worker Wages Modal
  const [wageModalOpen, setWageModalOpen] = useState(false);
  const [wageForm, setWageForm] = useState({
    stallId: '',
    expenseDate: getTodayISTString(),
    paymentMode: 'cash',
  });
  const [wageSubmitting, setWageSubmitting] = useState(false);
  const [wageError, setWageError] = useState('');

  const [confirmTarget, setConfirmTarget] = useState(null);
  const [toggling, setToggling] = useState(false);

  const fetchExpenses = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        stallId: selectedStallId,
        category: categoryFilter,
      });
      if (startDate) params.set('startDate', startDate);
      if (endDate) params.set('endDate', endDate);

      const res = await api.get(`/expenses?${params.toString()}`);
      setExpenses(res.data.expenses || []);
      setTotalAmount(res.data.totalAmount || 0);
    } catch (err) {
      console.error('Failed to load expenses:', err);
    } finally {
      setLoading(false);
    }
  }, [selectedStallId, categoryFilter, startDate, endDate]);

  useEffect(() => {
    fetchExpenses();
  }, [fetchExpenses]);

  const openCreateModal = () => {
    setEditingExpense(null);
    setForm({
      stallId: selectedStallId !== 'all' ? selectedStallId : stalls[0]?._id || '',
      category: 'raw_materials',
      title: '',
      amount: '',
      expenseDate: getTodayISTString(),
      paymentMode: 'cash',
      notes: '',
    });
    setError('');
    setModalOpen(true);
  };

  const openEditModal = (exp) => {
    setEditingExpense(exp);
    const dateStr = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
    }).format(new Date(exp.expenseDate));

    setForm({
      stallId: exp.stallId?._id || '',
      category: exp.category,
      title: exp.title,
      amount: String(exp.amount),
      expenseDate: dateStr,
      paymentMode: exp.paymentMode || 'cash',
      notes: exp.notes || '',
    });
    setError('');
    setModalOpen(true);
  };

  const handleSaveExpense = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      if (editingExpense) {
        await api.put(`/expenses/${editingExpense._id}`, {
          category: form.category,
          title: form.title,
          amount: Number(form.amount),
          expenseDate: form.expenseDate,
          paymentMode: form.paymentMode,
          notes: form.notes,
        });
      } else {
        await api.post('/expenses', {
          ...form,
          amount: Number(form.amount),
        });
      }
      await fetchExpenses();
      setModalOpen(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save expense.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogWages = async (e) => {
    e.preventDefault();
    setWageSubmitting(true);
    setWageError('');
    try {
      await api.post('/expenses/log-wages', wageForm);
      await fetchExpenses();
      setWageModalOpen(false);
    } catch (err) {
      setWageError(err.response?.data?.message || 'Failed to log daily wages.');
    } finally {
      setWageSubmitting(false);
    }
  };

  const handleArchiveToggle = async () => {
    if (!confirmTarget) return;
    setToggling(true);
    try {
      await api.patch(`/expenses/${confirmTarget._id}/status`);
      await fetchExpenses();
      setConfirmTarget(null);
    } catch (err) {
      alert(err.response?.data?.message || 'Action failed.');
    } finally {
      setToggling(false);
    }
  };

  const getCategoryLabel = (val) =>
    EXPENSE_CATEGORIES.find((c) => c.value === val)?.label.split(' (')[0] || val;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
            Business Expense Tracker
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Track raw materials, rent, electricity, worker wages, and stock purchases
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => {
              setWageForm({
                stallId:
                  selectedStallId !== 'all' ? selectedStallId : stalls[0]?._id || '',
                expenseDate: getTodayISTString(),
                paymentMode: 'cash',
              });
              setWageError('');
              setWageModalOpen(true);
            }}
            disabled={stalls.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold cursor-pointer disabled:opacity-50"
          >
            <Users className="w-4 h-4 text-amber-400" />
            <span>Log Daily Wages</span>
          </button>

          <button
            onClick={openCreateModal}
            disabled={stalls.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-sm font-semibold cursor-pointer disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            <span>Add Expense</span>
          </button>
        </div>
      </div>

      {/* Profit Accounting Assumption Banner */}
      <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200 text-blue-950 text-xs leading-relaxed flex items-start gap-2.5">
        <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
        <span>
          <strong>Net Profit Calculation Rule:</strong> SMART STALL calculates net
          profit as <strong>Verified Sales Revenue − Recorded Business Expenses</strong>.
          Log actual milk, tea, snacks, rent, electricity, and wage bills here (or
          auto-log via Inventory Purchases) so your profit stays 100% accurate with zero
          double-counting.
        </span>
      </div>

      {/* Summary & Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end bg-white p-4 rounded-2xl border border-slate-200">
        <div>
          <p className="text-xs font-semibold uppercase text-slate-500">
            Filtered Total Expenses
          </p>
          <p className="text-2xl font-black text-red-600 mt-1">
            ₹{Number(totalAmount).toLocaleString('en-IN')}
          </p>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            Category
          </label>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-slate-50"
          >
            <option value="all">All Categories</option>
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label.split(' (')[0]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            From Date
          </label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-slate-50"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            To Date
          </label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-slate-50"
          />
        </div>
      </div>

      {/* Expense Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Loading expenses...
          </div>
        ) : expenses.length === 0 ? (
          <div className="p-12 text-center">
            <Receipt className="w-10 h-10 text-amber-500 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-slate-900">No Expenses Recorded</h3>
            <p className="text-sm text-slate-500 mt-1">
              Click &ldquo;Add Expense&rdquo; to log raw material purchases, rent,
              electricity, or wages.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase text-slate-500">
                  <th className="py-3.5 px-4">Date &amp; Expense</th>
                  <th className="py-3.5 px-4">Stall</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Mode</th>
                  <th className="py-3.5 px-4">Amount</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {expenses.map((exp) => (
                  <tr key={exp._id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-slate-900">{exp.title}</p>
                      <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                        <Calendar className="w-3 h-3" />
                        {new Date(exp.expenseDate).toLocaleDateString('en-IN', {
                          timeZone: 'Asia/Kolkata',
                          dateStyle: 'medium',
                        })}
                        {exp.notes ? ` • ${exp.notes}` : ''}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-slate-900 text-white">
                        {exp.stallId?.stallCode}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-semibold text-slate-700">
                      {getCategoryLabel(exp.category)}
                    </td>
                    <td className="py-3.5 px-4 text-xs uppercase text-slate-500">
                      {exp.paymentMode}
                    </td>
                    <td className="py-3.5 px-4 font-extrabold text-red-600">
                      ₹{Number(exp.amount).toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => openEditModal(exp)}
                          title="Edit Expense"
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setConfirmTarget(exp)}
                          title="Archive Expense"
                          className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          <Power className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ADD / EDIT EXPENSE MODAL */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 my-8 border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-lg font-bold text-slate-900">
                {editingExpense ? 'Edit Expense' : 'Record Business Expense'}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveExpense} className="mt-4 space-y-3.5">
              {error && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Stall *
                </label>
                <select
                  required
                  disabled={Boolean(editingExpense)}
                  value={form.stallId}
                  onChange={(e) => setForm({ ...form, stallId: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl disabled:bg-slate-100"
                >
                  <option value="">Select Stall</option>
                  {stalls.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.name} ({s.stallCode})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Category *
                </label>
                <select
                  required
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                >
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Expense Title *
                </label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g., Daily Milk 10L, Shop Rent Dec, Electricity Bill"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Amount (₹) *
                  </label>
                  <input
                    type="number"
                    required
                    min="0.01"
                    step="0.5"
                    value={form.amount}
                    onChange={(e) => setForm({ ...form, amount: e.target.value })}
                    placeholder="500"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Payment Mode
                  </label>
                  <select
                    value={form.paymentMode}
                    onChange={(e) => setForm({ ...form, paymentMode: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                  >
                    <option value="cash">Cash</option>
                    <option value="upi">UPI</option>
                    <option value="bank">Bank Transfer</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Expense Date *
                </label>
                <input
                  type="date"
                  required
                  value={form.expenseDate}
                  onChange={(e) => setForm({ ...form, expenseDate: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Notes (optional)
                </label>
                <input
                  type="text"
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Supplier or bill reference"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>

              <div className="pt-3 flex justify-end gap-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 text-sm font-semibold text-slate-950 bg-amber-500 hover:bg-amber-600 rounded-xl cursor-pointer disabled:opacity-60"
                >
                  {submitting
                    ? 'Saving...'
                    : editingExpense
                    ? 'Update Expense'
                    : 'Save Expense'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* QUICK LOG DAILY WAGES MODAL */}
      {wageModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-lg font-bold text-slate-900">
                Log Daily Worker Wages
              </h3>
              <button
                onClick={() => setWageModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleLogWages} className="mt-4 space-y-3.5">
              {wageError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                  {wageError}
                </div>
              )}

              <p className="text-xs text-slate-500 leading-relaxed">
                Automatically sums the daily wage of all active workers assigned to the
                selected stall and records it as a <strong>Worker Wages</strong> expense.
              </p>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Select Stall *
                </label>
                <select
                  required
                  value={wageForm.stallId}
                  onChange={(e) => setWageForm({ ...wageForm, stallId: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                >
                  <option value="">Select Stall</option>
                  {stalls.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.name} ({s.stallCode})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    required
                    value={wageForm.expenseDate}
                    onChange={(e) =>
                      setWageForm({ ...wageForm, expenseDate: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Payment Mode
                  </label>
                  <select
                    value={wageForm.paymentMode}
                    onChange={(e) =>
                      setWageForm({ ...wageForm, paymentMode: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                  >
                    <option value="cash">Cash</option>
                    <option value="upi">UPI</option>
                    <option value="bank">Bank</option>
                  </select>
                </div>
              </div>

              <div className="pt-3 flex justify-end gap-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setWageModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={wageSubmitting}
                  className="px-5 py-2 text-sm font-semibold text-slate-950 bg-amber-500 hover:bg-amber-600 rounded-xl cursor-pointer disabled:opacity-60"
                >
                  {wageSubmitting ? 'Logging...' : 'Log Today’s Wages'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(confirmTarget)}
        title="Archive Expense Record?"
        message={`Archive "${confirmTarget?.title}" (₹${confirmTarget?.amount})? It will be excluded from expense totals while keeping an audit record.`}
        confirmLabel="Archive"
        confirmVariant="danger"
        onConfirm={handleArchiveToggle}
        onCancel={() => setConfirmTarget(null)}
        loading={toggling}
      />
    </div>
  );
};

export default ExpensesPage;