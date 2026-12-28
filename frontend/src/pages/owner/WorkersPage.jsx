import { useState, useEffect, useCallback } from 'react';
import {
  Users,
  Plus,
  Edit3,
  Power,
  Store,
  Phone,
  Mail,
  X,
  Eye,
  EyeOff,
} from 'lucide-react';
import api from '../../api/axios';
import { useStall } from '../../context/StallContext';
import ConfirmDialog from '../../components/common/ConfirmDialog';

const initialForm = {
  name: '',
  email: '',
  phone: '',
  password: '',
  stallId: '',
  shift: 'full',
  dailyWage: 0,
};

const WorkersPage = () => {
  const { stalls, selectedStallId } = useStall();
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingWorker, setEditingWorker] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [showWorkerPassword, setShowWorkerPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [toggling, setToggling] = useState(false);

  const fetchWorkers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/workers?stallId=${selectedStallId}`);
      setWorkers(res.data.workers || []);
    } catch (err) {
      console.error('Failed to fetch workers:', err);
    } finally {
      setLoading(false);
    }
  }, [selectedStallId]);

  useEffect(() => {
    fetchWorkers();
  }, [fetchWorkers]);

  const openCreateModal = () => {
    setEditingWorker(null);
    setForm({
      ...initialForm,
      stallId:
        selectedStallId !== 'all'
          ? selectedStallId
          : stalls[0]?._id || '',
    });
    setShowWorkerPassword(false);
    setError('');
    setModalOpen(true);
  };

  const openEditModal = (worker) => {
    setEditingWorker(worker);
    setForm({
      name: worker.userId?.name || '',
      email: worker.userId?.email || '',
      phone: worker.phone || '',
      password: '',
      stallId: worker.stallId?._id || '',
      shift: worker.shift || 'full',
      dailyWage: worker.dailyWage ?? 0,
    });
    setShowWorkerPassword(false);
    setError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      if (editingWorker) {
        const updatePayload = {
          name: form.name,
          phone: form.phone,
          stallId: form.stallId,
          shift: form.shift,
          dailyWage: Number(form.dailyWage) || 0,
        };
        if (form.password.trim()) {
          updatePayload.password = form.password.trim();
        }
        await api.put(`/workers/${editingWorker._id}`, updatePayload);
      } else {
        await api.post('/workers', {
          name: form.name,
          email: form.email,
          phone: form.phone,
          password: form.password,
          stallId: form.stallId,
          shift: form.shift,
          dailyWage: Number(form.dailyWage) || 0,
        });
      }

      await fetchWorkers();
      setModalOpen(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save worker.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!confirmTarget) return;
    setToggling(true);
    try {
      await api.patch(`/workers/${confirmTarget._id}/status`);
      await fetchWorkers();
      setConfirmTarget(null);
    } catch (err) {
      alert(err.response?.data?.message || 'Could not update worker status.');
    } finally {
      setToggling(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
            Worker Management
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Create worker login accounts and lock each worker to a single stall
          </p>
        </div>

        <button
          onClick={openCreateModal}
          disabled={stalls.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-semibold text-sm transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Plus className="w-4 h-4" />
          <span>Add Worker</span>
        </button>
      </div>

      {stalls.length === 0 && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-sm">
          Please create at least one stall in <strong>Stalls &amp; QR URLs</strong> before
          adding workers.
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 h-48 animate-pulse" />
      ) : workers.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <Users className="w-10 h-10 text-amber-500 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-slate-900">No Workers Assigned</h3>
          <p className="text-sm text-slate-500 mt-1">
            Add staff members for Stall 1 and Stall 2 so they can log in and manage
            incoming orders.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {workers.map((w) => (
            <div
              key={w._id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-900 text-white">
                      {w.employeeCode}
                    </span>
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 capitalize">
                      {w.shift} shift
                    </span>
                    <span
                      className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                        w.isActive
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-red-50 text-red-700 border border-red-200'
                      }`}
                    >
                      {w.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-slate-900 mt-2">
                    {w.userId?.name}
                  </h3>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => openEditModal(w)}
                    title="Edit Worker"
                    className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setConfirmTarget(w)}
                    title={w.isActive ? 'Deactivate Worker' : 'Activate Worker'}
                    className={`p-2 rounded-xl border cursor-pointer ${
                      w.isActive
                        ? 'border-red-200 text-red-600 hover:bg-red-50'
                        : 'border-emerald-200 text-emerald-600 hover:bg-emerald-50'
                    }`}
                  >
                    <Power className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="space-y-1.5 text-sm text-slate-600">
                <p className="flex items-center gap-2">
                  <Store className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    Assigned Stall:{' '}
                    <strong className="text-slate-900">
                      {w.stallId?.name || 'Unassigned'}
                    </strong>{' '}
                    ({w.stallId?.stallCode})
                  </span>
                </p>
                <p className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                  <span>{w.userId?.email}</span>
                </p>
                <p className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                  <span>
                    {w.phone} • Daily Wage:{' '}
                    <strong>₹{Number(w.dailyWage || 0).toLocaleString('en-IN')}</strong>
                  </span>
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 my-8 border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-lg font-bold text-slate-900">
                {editingWorker ? 'Edit Worker' : 'Add New Worker'}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              {error && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Assigned Stall *
                </label>
                <select
                  required
                  value={form.stallId}
                  onChange={(e) => setForm({ ...form, stallId: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none"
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
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g., Suresh Verma"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Login Email *
                </label>
                <input
                  type="email"
                  required
                  disabled={Boolean(editingWorker)}
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="worker1@smartstall.in"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none disabled:bg-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="9876543210"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Shift
                  </label>
                  <select
                    value={form.shift}
                    onChange={(e) => setForm({ ...form, shift: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  >
                    <option value="full">Full Day</option>
                    <option value="morning">Morning</option>
                    <option value="evening">Evening</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Daily Wage (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.dailyWage}
                    onChange={(e) => setForm({ ...form, dailyWage: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {editingWorker ? 'Reset Password (optional)' : 'Login Password *'}
                </label>
                <div className="relative">
                  <input
                    type={showWorkerPassword ? 'text' : 'password'}
                    required={!editingWorker}
                    minLength={6}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder={
                      editingWorker ? 'Leave blank to keep existing' : 'Min 6 characters'
                    }
                    className="w-full pl-3 pr-10 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    title="Hold to view password"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      setShowWorkerPassword(true);
                    }}
                    onPointerUp={() => setShowWorkerPassword(false)}
                    onPointerLeave={() => setShowWorkerPassword(false)}
                    onPointerCancel={() => setShowWorkerPassword(false)}
                    onBlur={() => setShowWorkerPassword(false)}
                    onContextMenu={(e) => e.preventDefault()}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1 cursor-pointer select-none touch-none"
                  >
                    {showWorkerPassword ? (
                      <Eye className="w-4 h-4 text-amber-600" />
                    ) : (
                      <EyeOff className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="pt-3 flex justify-end gap-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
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
                    : editingWorker
                    ? 'Update Worker'
                    : 'Create Worker'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(confirmTarget)}
        title={confirmTarget?.isActive ? 'Deactivate Worker?' : 'Activate Worker?'}
        message={
          confirmTarget?.isActive
            ? `Deactivating ${confirmTarget?.userId?.name} will immediately prevent them from signing in.`
            : `Reactivate ${confirmTarget?.userId?.name} so they can access ${confirmTarget?.stallId?.name}?`
        }
        confirmLabel={confirmTarget?.isActive ? 'Deactivate' : 'Activate'}
        confirmVariant={confirmTarget?.isActive ? 'danger' : 'warning'}
        onConfirm={handleToggleStatus}
        onCancel={() => setConfirmTarget(null)}
        loading={toggling}
      />
    </div>
  );
};

export default WorkersPage;