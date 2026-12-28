import { useState, useEffect, useCallback } from 'react';
import {
  CreditCard,
  Search,
  RefreshCw,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Clock,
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

  const [refundTarget, setRefundTarget] = useState(null);
  const [refunding, setRefunding] = useState(false);

  const fetchPayments = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(
        `/payments?stallId=${selectedStallId}&status=${statusFilter}&search=${encodeURIComponent(
          searchQuery
        )}`
      );
      setPayments(res.data.payments || []);
    } catch (err) {
      console.error('Failed to load payments:', err);
    } finally {
      setLoading(false);
    }
  }, [selectedStallId, statusFilter, searchQuery]);

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments]);

  const handleConfirmRefund = async () => {
    if (!refundTarget) return;
    setRefunding(true);
    try {
      await api.post(`/payments/${refundTarget._id}/refund`, {
        reason: 'Owner issued refund from Payments & Refunds page',
      });
      await fetchPayments();
      setRefundTarget(null);
    } catch (err) {
      alert(err.response?.data?.message || 'Could not process refund.');
    } finally {
      setRefunding(false);
    }
  };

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
            Payments &amp; Refund History
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Track verified Razorpay transactions, tokens, and issue customer refunds
          </p>
        </div>

        <button
          onClick={fetchPayments}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-sm font-semibold cursor-pointer self-start"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Refresh</span>
        </button>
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
            placeholder="Search by Order #, Token (S1-001), or Payment ID..."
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
          <option value="created">Pending</option>
          <option value="failed">Failed</option>
          <option value="refunded">Refunded</option>
        </select>
      </div>

      {/* Transactions List */}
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
              Real customer payments and Razorpay transaction IDs will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase text-slate-500">
                  <th className="py-3.5 px-4">Order &amp; Token</th>
                  <th className="py-3.5 px-4">Stall</th>
                  <th className="py-3.5 px-4">Transaction IDs</th>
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
                      <p className="text-slate-400">
                        Order ID: <code>{p.razorpayOrderId}</code>
                      </p>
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

      <ConfirmDialog
        isOpen={Boolean(refundTarget)}
        title="Issue Full Refund?"
        message={`Refund ₹${refundTarget?.amountInINR} for order ${refundTarget?.orderId?.orderNumber} (${refundTarget?.razorpayPaymentId})? This will cancel the order and record the refund.`}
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