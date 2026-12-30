import { useState, useEffect, useCallback } from 'react';
import {
  CreditCard,
  Search,
  RefreshCw,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Clock,
  Landmark,
  Edit3,
  X,
  QrCode,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import api from '../../api/axios';
import { useStall } from '../../context/StallContext';
import ConfirmDialog from '../../components/common/ConfirmDialog';

const PaymentsPage = () => {
  const { selectedStallId } = useStall();
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Owner Bank & UPI Settings
  const [bankSettings, setBankSettings] = useState(null);
  const [bankModalOpen, setBankModalOpen] = useState(false);
  const [bankForm, setBankForm] = useState({
    payeeName: '',
    upiId: '',
    bankName: '',
    accountNumber: '',
    ifscCode: '',
    razorpayKeyId: '',
    razorpayKeySecret: '',
  });
  const [bankSaving, setBankSaving] = useState(false);
  const [bankError, setBankError] = useState('');

  const [clearBankConfirmOpen, setClearBankConfirmOpen] = useState(false);
  const [clearingBank, setClearingBank] = useState(false);

  const [refundTarget, setRefundTarget] = useState(null);
  const [refunding, setRefunding] = useState(false);

  const fetchPaymentsAndSettings = useCallback(async () => {
    setLoading(true);
    try {
      const [payRes, settingsRes] = await Promise.all([
        api.get(
          `/payments?stallId=${selectedStallId}&status=${statusFilter}&search=${encodeURIComponent(
            searchQuery
          )}`
        ),
        api.get('/payments/owner-settings'),
      ]);
      setPayments(payRes.data.payments || []);
      setBankSettings(settingsRes.data.settings);
    } catch (err) {
      console.error('Failed to load payments:', err);
    } finally {
      setLoading(false);
    }
  }, [selectedStallId, statusFilter, searchQuery]);

  useEffect(() => {
    fetchPaymentsAndSettings();
  }, [fetchPaymentsAndSettings]);

  const openBankModal = () => {
    setBankForm({
      payeeName: bankSettings?.payeeName || '',
      upiId: bankSettings?.upiId || '',
      bankName: bankSettings?.bankName || '',
      accountNumber: '',
      ifscCode: bankSettings?.ifscCode || '',
      razorpayKeyId: bankSettings?.razorpayKeyId || '',
      razorpayKeySecret: '',
    });
    setBankError('');
    setBankModalOpen(true);
  };

  const handleSaveBankSettings = async (e) => {
    e.preventDefault();
    setBankSaving(true);
    setBankError('');
    try {
      const res = await api.put('/payments/owner-settings', bankForm);
      setBankSettings(res.data.settings);
      setBankModalOpen(false);
    } catch (err) {
      setBankError(
        err.response?.data?.message || 'Failed to save bank & UPI settings.'
      );
    } finally {
      setBankSaving(false);
    }
  };

  const handleClearBankSettings = async () => {
    setClearingBank(true);
    try {
      const res = await api.delete('/payments/owner-settings');
      setBankSettings(res.data.settings);
      setClearBankConfirmOpen(false);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to remove bank details.');
    } finally {
      setClearingBank(false);
    }
  };

  const handleConfirmRefund = async () => {
    if (!refundTarget) return;
    setRefunding(true);
    try {
      await api.post(`/payments/${refundTarget._id}/refund`, {
        reason: 'Owner issued refund from Payments & Refunds page',
      });
      await fetchPaymentsAndSettings();
      setRefundTarget(null);
    } catch (err) {
      alert(err.response?.data?.message || 'Could not process refund.');
    } finally {
      setRefunding(false);
    }
  };

  const hasSavedBankDetails = Boolean(
    bankSettings?.upiId ||
      bankSettings?.bankName ||
      bankSettings?.accountLast4 ||
      bankSettings?.ifscCode ||
      bankSettings?.razorpayKeyId
  );

  const totalCaptured = payments
    .filter((p) => p.status === 'captured')
    .reduce((sum, p) => sum + (p.amountInINR || 0), 0);

  const totalRefunded = payments
    .filter((p) => p.status === 'refunded')
    .reduce((sum, p) => sum + (p.refundAmountINR || p.amountInINR || 0), 0);

  const getStatusBadge = (status) => {
    switch (status) {
      case 'captured':
        return (
          <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3 h-3" /> Paid
          </span>
        );
      case 'pending_verification':
        return (
          <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
            <Clock className="w-3 h-3" /> Verify UTR
          </span>
        );
      case 'refunded':
        return (
          <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
            <RotateCcw className="w-3 h-3" /> Refunded
          </span>
        );
      case 'failed':
        return (
          <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200">
            <XCircle className="w-3 h-3" /> Failed
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
            <Clock className="w-3 h-3" /> Pending
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
            Payments, Bank &amp; UPI Settings
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Set your own Bank/UPI details so customer QRs pay directly into your account
          </p>
        </div>

        <button
          onClick={fetchPaymentsAndSettings}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-sm font-semibold cursor-pointer self-start"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Refresh</span>
        </button>
      </div>

      {/* OWNER BANK & UPI RECEIVING ACCOUNT CARD */}
      <div className="bg-slate-950 text-white rounded-2xl p-5 border border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
              <Landmark className="w-3.5 h-3.5" />
              My Receiving Bank &amp; UPI Account
            </span>
            {bankSettings?.upiId ? (
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                Active for My Stalls
              </span>
            ) : (
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                Using Demo QR Mode
              </span>
            )}
          </div>

          {hasSavedBankDetails ? (
            <div className="text-sm text-slate-200 pt-1 space-y-0.5">
              {bankSettings?.upiId && (
                <p className="flex items-center gap-2">
                  <QrCode className="w-4 h-4 text-amber-400" />
                  <span>
                    Customer QR UPI ID:{' '}
                    <strong className="text-white">{bankSettings.upiId}</strong> (
                    {bankSettings.payeeName})
                  </span>
                </p>
              )}
              <p className="text-xs text-slate-400">
                {bankSettings.bankName ? `${bankSettings.bankName} ` : ''}
                {bankSettings.accountLast4
                  ? `• A/C ending ****${bankSettings.accountLast4} `
                  : ''}
                {bankSettings.ifscCode ? `• IFSC: ${bankSettings.ifscCode} ` : ''}
                {bankSettings.razorpayKeyId
                  ? `• Razorpay: ${bankSettings.razorpayKeyId}`
                  : ''}
              </p>
            </div>
          ) : (
            <p className="text-xs text-slate-300 pt-1 max-w-xl">
              No personal Bank or UPI details are saved right now. Customer orders will
              use safe Demo QR preview mode until you add your own UPI ID &amp; bank
              details.
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {hasSavedBankDetails && (
            <button
              onClick={() => setClearBankConfirmOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-red-500/15 hover:bg-red-500/25 text-red-300 border border-red-500/30 font-bold text-sm cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Remove Details</span>
            </button>
          )}

          <button
            onClick={openBankModal}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-sm cursor-pointer"
          >
            <Edit3 className="w-4 h-4" />
            <span>
              {hasSavedBankDetails ? 'Edit Bank / UPI' : 'Add My Bank & UPI'}
            </span>
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200">
          <p className="text-xs font-semibold uppercase text-slate-500">
            Transactions Shown
          </p>
          <p className="text-2xl font-extrabold text-slate-900 mt-2">
            {payments.length}
          </p>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-slate-200">
          <p className="text-xs font-semibold uppercase text-slate-500">
            Verified Captured Amount
          </p>
          <p className="text-2xl font-extrabold text-emerald-600 mt-2">
            ₹{totalCaptured.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-slate-200">
          <p className="text-xs font-semibold uppercase text-slate-500">
            Refunded Amount
          </p>
          <p className="text-2xl font-extrabold text-purple-600 mt-2">
            ₹{totalRefunded.toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Order #, Token (S1-001), UTR, or Payment ID..."
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-amber-500"
        >
          <option value="all">All Statuses</option>
          <option value="captured">Paid (Captured)</option>
          <option value="pending_verification">Pending UTR Verification</option>
          <option value="created">Pending</option>
          <option value="failed">Failed</option>
          <option value="refunded">Refunded</option>
        </select>
      </div>

      {/* Transactions Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Loading transactions...
          </div>
        ) : payments.length === 0 ? (
          <div className="p-12 text-center">
            <CreditCard className="w-10 h-10 text-amber-500 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-slate-900">
              No Payment Records Found
            </h3>
            <p className="text-sm text-slate-500 mt-1">
              Customer payments for your stalls will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase text-slate-500">
                  <th className="py-3.5 px-4">Order &amp; Token</th>
                  <th className="py-3.5 px-4">Stall</th>
                  <th className="py-3.5 px-4">Transaction / UPI Details</th>
                  <th className="py-3.5 px-4">Amount</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((p) => (
                  <tr key={p._id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-slate-900">
                        {p.orderId?.orderNumber || 'N/A'}
                      </p>
                      <p className="text-xs text-slate-500">
                        Token:{' '}
                        <strong className="text-amber-700">
                          {p.orderId?.tokenNumber || '—'}
                        </strong>{' '}
                        • {p.orderId?.customerName || 'Guest'}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-slate-900 text-white">
                        {p.stallId?.stallCode}
                      </span>
                      <p className="text-xs text-slate-500 mt-1">{p.stallId?.name}</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      <p className="text-slate-700">
                        Pay ID: <code>{p.razorpayPaymentId || '—'}</code>
                      </p>
                      {p.upiIdUsed && (
                        <p className="text-slate-500">
                          To UPI: <code>{p.upiIdUsed}</code>
                        </p>
                      )}
                      {p.utrNumber && (
                        <p className="text-blue-700 font-semibold">
                          UTR: <code>{p.utrNumber}</code>
                        </p>
                      )}
                      {p.refundId && (
                        <p className="text-purple-600">
                          Refund ID: <code>{p.refundId}</code>
                        </p>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-extrabold text-slate-900">
                        ₹{Number(p.amountInINR).toLocaleString('en-IN')}
                      </p>
                      <p className="text-[11px] uppercase text-slate-400">
                        {p.method}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">{getStatusBadge(p.status)}</td>
                    <td className="py-3.5 px-4 text-right">
                      {p.status === 'captured' ? (
                        <button
                          onClick={() => setRefundTarget(p)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 text-xs font-semibold cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Refund</span>
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* OWNER BANK & UPI DETAILS MODAL */}
      {bankModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-6 my-8 border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <Landmark className="w-5 h-5 text-amber-600" />
                <h3 className="text-lg font-bold text-slate-900">
                  My Bank &amp; UPI QR Settings
                </h3>
              </div>
              <button
                onClick={() => setBankModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveBankSettings} className="mt-4 space-y-3.5">
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  Your UPI ID &amp; Payee Name are encoded into every payment QR for{' '}
                  <strong>your stalls</strong>, so customers pay directly into your
                  bank account.
                </span>
              </div>

              {bankError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                  {bankError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Payee / Account Holder Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={bankForm.payeeName}
                    onChange={(e) =>
                      setBankForm({ ...bankForm, payeeName: e.target.value })
                    }
                    placeholder="e.g., Narendra Kumar"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    UPI ID (PhonePe / GPay / Bank) *
                  </label>
                  <input
                    type="text"
                    required
                    value={bankForm.upiId}
                    onChange={(e) =>
                      setBankForm({ ...bankForm, upiId: e.target.value })
                    }
                    placeholder="e.g., 9876543210@ybl"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl lowercase"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Bank Name
                  </label>
                  <input
                    type="text"
                    value={bankForm.bankName}
                    onChange={(e) =>
                      setBankForm({ ...bankForm, bankName: e.target.value })
                    }
                    placeholder="SBI / HDFC"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Bank Account No.
                  </label>
                  <input
                    type="text"
                    value={bankForm.accountNumber}
                    onChange={(e) =>
                      setBankForm({ ...bankForm, accountNumber: e.target.value })
                    }
                    placeholder={
                      bankSettings?.accountLast4
                        ? `****${bankSettings.accountLast4}`
                        : 'Optional'
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    IFSC Code
                  </label>
                  <input
                    type="text"
                    value={bankForm.ifscCode}
                    onChange={(e) =>
                      setBankForm({ ...bankForm, ifscCode: e.target.value })
                    }
                    placeholder="SBIN0001234"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl uppercase"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200 space-y-2.5">
                <p className="text-xs font-bold text-slate-700">
                  Optional: Your Own Razorpay Merchant Keys (for Auto-Verification)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={bankForm.razorpayKeyId}
                    onChange={(e) =>
                      setBankForm({ ...bankForm, razorpayKeyId: e.target.value })
                    }
                    placeholder="rzp_live_... or rzp_test_..."
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl"
                  />
                  <input
                    type="password"
                    value={bankForm.razorpayKeySecret}
                    onChange={(e) =>
                      setBankForm({ ...bankForm, razorpayKeySecret: e.target.value })
                    }
                    placeholder={
                      bankSettings?.hasRazorpaySecret
                        ? 'Secret saved (leave blank to keep)'
                        : 'Razorpay Key Secret'
                    }
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl"
                  />
                </div>
              </div>

              <div className="pt-3 flex justify-end gap-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setBankModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={bankSaving}
                  className="px-5 py-2 text-sm font-semibold text-slate-950 bg-amber-500 hover:bg-amber-600 rounded-xl cursor-pointer disabled:opacity-60"
                >
                  {bankSaving ? 'Saving...' : 'Save Bank & UPI Details'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={clearBankConfirmOpen}
        title="Remove Bank & UPI Details?"
        message="This will clear your personal UPI ID, bank account number, IFSC, and Razorpay keys from this account. Customer checkouts will switch back to Demo QR mode until you add them again."
        confirmLabel="Yes, Remove Details"
        confirmVariant="danger"
        onConfirm={handleClearBankSettings}
        onCancel={() => setClearBankConfirmOpen(false)}
        loading={clearingBank}
      />

      <ConfirmDialog
        isOpen={Boolean(refundTarget)}
        title="Issue Full Refund?"
        message={`Refund ₹${refundTarget?.amountInINR} for order ${refundTarget?.orderId?.orderNumber}? This will cancel the order and record the refund.`}
        confirmLabel="Confirm Refund"
        confirmVariant="danger"
        onConfirm={handleConfirmRefund}
        onCancel={() => setRefundTarget(null)}
        loading={refunding}
      />
    </div>
  );
};

export default PaymentsPage;