import { useState } from 'react';
import {
  Store,
  Plus,
  Edit3,
  Power,
  MapPin,
  Phone,
  Clock,
  X,
  QrCode,
  MonitorSmartphone,
  Download,
  Printer,
  ExternalLink,
  Monitor,
} from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import api from '../../api/axios';
import { useStall } from '../../context/StallContext';
import ConfirmDialog from '../../components/common/ConfirmDialog';

const initialForm = {
  name: '',
  stallCode: '',
  slug: '',
  location: '',
  address: '',
  contactPhone: '',
  description: '',
  tokenPrefix: '',
  openTime: '07:00',
  closeTime: '22:00',
  taxPercent: 0,
};

const StallsPage = () => {
  const { stalls, stallsLoading, refreshStalls } = useStall();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingStall, setEditingStall] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [toggling, setToggling] = useState(false);
  const [qrModalStall, setQrModalStall] = useState(null);

  const openCreateModal = () => {
    setEditingStall(null);
    const nextNum = stalls.length + 1;
    setForm({
      ...initialForm,
      stallCode: `STALL-0${nextNum}`,
      tokenPrefix: `S${nextNum}`,
    });
    setError('');
    setModalOpen(true);
  };

  const openEditModal = (stall) => {
    setEditingStall(stall);
    setForm({
      name: stall.name || '',
      stallCode: stall.stallCode || '',
      slug: stall.slug || '',
      location: stall.location || '',
      address: stall.address || '',
      contactPhone: stall.contactPhone || '',
      description: stall.description || '',
      tokenPrefix: stall.tokenPrefix || '',
      openTime: stall.openingHours?.open || '07:00',
      closeTime: stall.openingHours?.close || '22:00',
      taxPercent: stall.taxPercent ?? 0,
    });
    setError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    const payload = {
      name: form.name,
      stallCode: form.stallCode,
      slug: form.slug || undefined,
      location: form.location,
      address: form.address,
      contactPhone: form.contactPhone,
      description: form.description,
      tokenPrefix: form.tokenPrefix,
      openingHours: { open: form.openTime, close: form.closeTime },
      taxPercent: Number(form.taxPercent) || 0,
    };

    try {
      if (editingStall) {
        await api.put(`/stalls/${editingStall._id}`, payload);
      } else {
        await api.post('/stalls', payload);
      }
      await refreshStalls();
      setModalOpen(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save stall.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!confirmTarget) return;
    setToggling(true);
    try {
      await api.patch(`/stalls/${confirmTarget._id}/status`);
      await refreshStalls();
      setConfirmTarget(null);
    } catch (err) {
      alert(err.response?.data?.message || 'Could not update stall status.');
    } finally {
      setToggling(false);
    }
  };

  const handleDownloadQrPng = () => {
    if (!qrModalStall) return;
    const canvas = document.getElementById(`qr-canvas-${qrModalStall._id}`);
    if (!canvas) return;
    const pngUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = pngUrl;
    link.download = `${qrModalStall.stallCode}-${qrModalStall.slug}-QR.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const mobileOrderUrl = qrModalStall
    ? `${window.location.origin}/order/${qrModalStall.slug}`
    : '';
  const kioskOrderUrl = qrModalStall
    ? `${window.location.origin}/kiosk/${qrModalStall.slug}`
    : '';
  const displayBoardUrl = qrModalStall
    ? `${window.location.origin}/display/${qrModalStall.slug}`
    : '';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
            Stall Management
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Configure your street stalls, QR posters, touchscreen kiosks, and pickup displays
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-semibold text-sm transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Stall</span>
        </button>
      </div>

      {stallsLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="h-56 bg-white rounded-2xl border border-slate-200 animate-pulse"
            />
          ))}
        </div>
      ) : stalls.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <Store className="w-10 h-10 text-amber-500 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-slate-900">No Stalls Yet</h3>
          <p className="text-sm text-slate-500 mt-1">
            Click &ldquo;Add New Stall&rdquo; to set up Stall 1 and Stall 2.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {stalls.map((stall) => (
            <div
              key={stall._id}
              className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-900 text-white">
                        {stall.stallCode}
                      </span>
                      <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900">
                        Token: {stall.tokenPrefix}-001
                      </span>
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
                    <h2 className="text-lg font-bold text-slate-900 mt-2.5">
                      {stall.name}
                    </h2>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => openEditModal(stall)}
                      title="Edit Stall"
                      className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 transition cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setConfirmTarget(stall)}
                      title={stall.isActive ? 'Deactivate Stall' : 'Activate Stall'}
                      className={`p-2 rounded-xl border transition cursor-pointer ${
                        stall.isActive
                          ? 'border-red-200 text-red-600 hover:bg-red-50'
                          : 'border-emerald-200 text-emerald-600 hover:bg-emerald-50'
                      }`}
                    >
                      <Power className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 space-y-2 text-sm text-slate-600">
                  <p className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                    <span>
                      {stall.location}
                      {stall.address ? ` — ${stall.address}` : ''}
                    </span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                    <span>
                      {stall.openingHours?.open} – {stall.openingHours?.close} • Workers:{' '}
                      <strong>{stall.activeWorkersCount ?? 0}</strong>
                    </span>
                  </p>
                  {stall.contactPhone && (
                    <p className="flex items-center gap-2">
                      <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                      <span>{stall.contactPhone}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  onClick={() => setQrModalStall(stall)}
                  className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition cursor-pointer"
                >
                  <QrCode className="w-3.5 h-3.5 text-amber-400" />
                  <span>QR Poster</span>
                </button>

                <a
                  href={`/order/${stall.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-1 px-2.5 py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-semibold transition"
                >
                  <span>Mobile</span>
                  <ExternalLink className="w-3 h-3" />
                </a>

                <a
                  href={`/kiosk/${stall.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-1 px-2.5 py-2.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-900 border border-blue-200 text-xs font-semibold transition"
                >
                  <MonitorSmartphone className="w-3.5 h-3.5" />
                  <span>Touchscreen</span>
                </a>

                <a
                  href={`/display/${stall.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-1 px-2.5 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 text-xs font-semibold transition"
                >
                  <Monitor className="w-3.5 h-3.5" />
                  <span>Ready TV</span>
                </a>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* QR Code Poster Modal */}
      {qrModalStall && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 border border-slate-200 text-center">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="text-left">
                <h3 className="text-lg font-bold text-slate-900">
                  {qrModalStall.name}
                </h3>
                <p className="text-xs text-slate-500">
                  {qrModalStall.stallCode} • Scan to Order Online
                </p>
              </div>
              <button
                onClick={() => setQrModalStall(null)}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="my-5 p-5 rounded-2xl bg-amber-50/70 border-2 border-dashed border-amber-300 inline-flex flex-col items-center">
              <div className="bg-white p-3 rounded-xl shadow-xs">
                <QRCodeCanvas
                  id={`qr-canvas-${qrModalStall._id}`}
                  value={mobileOrderUrl}
                  size={210}
                  level="H"
                  marginSize={2}
                />
              </div>
              <p className="mt-3 text-sm font-extrabold text-slate-900">
                Scan to View Menu &amp; Pay
              </p>
              <p className="text-xs text-slate-600 mt-0.5">
                {qrModalStall.location}
              </p>
            </div>

            <div className="text-left space-y-2 text-xs bg-slate-50 p-3 rounded-xl border border-slate-200 mb-4">
              <div>
                <span className="font-semibold text-slate-700">Mobile QR Link:</span>
                <p className="text-slate-500 break-all">{mobileOrderUrl}</p>
              </div>
              <div>
                <span className="font-semibold text-slate-700">Touchscreen Link:</span>
                <p className="text-slate-500 break-all">{kioskOrderUrl}</p>
              </div>
              <div>
                <span className="font-semibold text-slate-700">Ready Pickup Screen:</span>
                <p className="text-slate-500 break-all">{displayBoardUrl}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={handleDownloadQrPng}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-sm cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download PNG</span>
              </button>
              <button
                onClick={() => window.print()}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Print</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Stall Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-6 my-8 border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-lg font-bold text-slate-900">
                {editingStall ? `Edit ${editingStall.name}` : 'Create New Stall'}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              {error && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Stall Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g., ChaiGaadi - MG Road"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Stall Code *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.stallCode}
                    onChange={(e) => setForm({ ...form, stallCode: e.target.value })}
                    placeholder="STALL-01"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none uppercase"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Token Prefix * (e.g., S1, S2)
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={5}
                    value={form.tokenPrefix}
                    onChange={(e) => setForm({ ...form, tokenPrefix: e.target.value })}
                    placeholder="S1"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none uppercase"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Location / Landmark *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    placeholder="e.g., MG Road Metro Gate 2"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Contact Phone
                  </label>
                  <input
                    type="tel"
                    value={form.contactPhone}
                    onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                    placeholder="9876543210"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Opening Time
                  </label>
                  <input
                    type="time"
                    value={form.openTime}
                    onChange={(e) => setForm({ ...form, openTime: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Closing Time
                  </label>
                  <input
                    type="time"
                    value={form.closeTime}
                    onChange={(e) => setForm({ ...form, closeTime: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Full Street Address
                  </label>
                  <input
                    type="text"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    placeholder="Optional full address"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Custom URL Slug (optional)
                  </label>
                  <input
                    type="text"
                    value={form.slug}
                    onChange={(e) => setForm({ ...form, slug: e.target.value })}
                    placeholder="auto-generated-from-name"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none lowercase"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tax % (default 0)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="28"
                    step="0.5"
                    value={form.taxPercent}
                    onChange={(e) => setForm({ ...form, taxPercent: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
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
                  {submitting ? 'Saving...' : editingStall ? 'Update Stall' : 'Create Stall'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(confirmTarget)}
        title={confirmTarget?.isActive ? 'Deactivate Stall?' : 'Activate Stall?'}
        message={
          confirmTarget?.isActive
            ? `Deactivating "${confirmTarget?.name}" will block worker logins and new customer orders for this stall while keeping all past financial records safe.`
            : `Reactivate "${confirmTarget?.name}" so workers and customers can access it again?`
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

export default StallsPage;