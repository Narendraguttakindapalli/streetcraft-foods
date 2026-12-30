import { useState, useEffect, useCallback, useRef } from 'react';
import { io } from 'socket.io-client';
import {
  Store,
  ShieldCheck,
  Volume2,
  VolumeX,
  Search,
  CheckCircle2,
  Clock,
  RefreshCw,
  Wifi,
  WifiOff,
  Ticket,
  X,
  History,
  ClipboardList,
  Smartphone,
  MonitorSmartphone,
  ArrowRight,
  AlertCircle,
  IndianRupee,
} from 'lucide-react';
import api, { SOCKET_URL } from '../../api/axios';
import { useAuth } from '../../context/AuthContext';

const playChime = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    [587.33, 880].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.12);
      gain.gain.setValueAtTime(0.15, now + idx * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.12);
      osc.stop(now + idx * 0.12 + 0.32);
    });
  } catch {
    // Audio playback blocked before user interaction
  }
};

const formatTimeAgo = (isoDate) => {
  if (!isoDate) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(isoDate)) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  return new Date(isoDate).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });
};

const WorkerHomePage = () => {
  const { user } = useAuth();
  const stall = user?.stall;

  const [activeTab, setActiveTab] = useState('active');
  const [statusFilter, setStatusFilter] = useState('all');
  const [orders, setOrders] = useState([]);
  const [pendingUpiOrders, setPendingUpiOrders] = useState([]);
  const [historyOrders, setHistoryOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchHistory, setSearchHistory] = useState('');

  const [socketConnected, setSocketConnected] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const soundEnabledRef = useRef(true);

  const [tokenInput, setTokenInput] = useState('');
  const [verifyingToken, setVerifyingToken] = useState(false);
  const [verifyError, setVerifyError] = useState('');
  const [verifiedOrderModal, setVerifiedOrderModal] = useState(null);
  const [updatingOrderId, setUpdatingOrderId] = useState(null);
  const [confirmingUpiId, setConfirmingUpiId] = useState(null);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  const fetchActiveOrders = useCallback(async () => {
    try {
      const res = await api.get('/worker/orders?tab=active');
      setOrders(res.data.orders || []);
      setPendingUpiOrders(res.data.pendingUpiOrders || []);
    } catch (err) {
      console.error('Failed to fetch active orders:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchHistoryOrders = useCallback(async () => {
    try {
      const res = await api.get(
        `/worker/orders?tab=history&search=${encodeURIComponent(searchHistory)}`
      );
      setHistoryOrders(res.data.orders || []);
    } catch (err) {
      console.error('Failed to fetch order history:', err);
    }
  }, [searchHistory]);

  useEffect(() => {
    fetchActiveOrders();
  }, [fetchActiveOrders]);

  useEffect(() => {
    if (activeTab === 'history') {
      fetchHistoryOrders();
    }
  }, [activeTab, fetchHistoryOrders]);

  useEffect(() => {
    const jwtToken = localStorage.getItem('smart_stall_token');
    const socket = io(SOCKET_URL, {
      auth: { token: jwtToken },
    });

    socket.on('connect', () => {
      setSocketConnected(true);
      fetchActiveOrders();
    });

    socket.on('disconnect', () => {
      setSocketConnected(false);
    });

    socket.on('payment:pending_utr', () => {
      fetchActiveOrders();
      if (soundEnabledRef.current) playChime();
    });

    socket.on('order:new', (newOrder) => {
      setOrders((prev) => {
        if (prev.some((o) => o._id === newOrder._id)) return prev;
        return [...prev, newOrder];
      });
      setPendingUpiOrders((prev) => prev.filter((o) => o._id !== newOrder._id));
      if (soundEnabledRef.current) {
        playChime();
      }
    });

    socket.on('order:updated', (updatedOrder) => {
      const targetId = updatedOrder._id || updatedOrder.orderId;
      if (['completed', 'cancelled'].includes(updatedOrder.orderStatus)) {
        setOrders((prev) => prev.filter((o) => o._id !== targetId));
        if (activeTab === 'history') fetchHistoryOrders();
      } else {
        setOrders((prev) =>
          prev.map((o) => (o._id === targetId ? updatedOrder : o))
        );
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [fetchActiveOrders, fetchHistoryOrders, activeTab]);

  const handleConfirmDirectUpi = async (orderId) => {
    setConfirmingUpiId(orderId);
    try {
      await api.post(`/worker/orders/${orderId}/confirm-upi`);
      await fetchActiveOrders();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to confirm UPI payment.');
    } finally {
      setConfirmingUpiId(null);
    }
  };

  const handleStatusChange = async (orderId, nextStatus) => {
    setUpdatingOrderId(orderId);
    try {
      const res = await api.patch(`/worker/orders/${orderId}/status`, {
        status: nextStatus,
      });
      const updated = res.data.order;

      if (nextStatus === 'completed') {
        setOrders((prev) => prev.filter((o) => o._id !== orderId));
        if (verifiedOrderModal?._id === orderId) {
          setVerifiedOrderModal(null);
        }
      } else {
        setOrders((prev) =>
          prev.map((o) => (o._id === orderId ? updated : o))
        );
        if (verifiedOrderModal?._id === orderId) {
          setVerifiedOrderModal(updated);
        }
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update order status.');
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleVerifyToken = async (e) => {
    e.preventDefault();
    if (!tokenInput.trim()) return;
    setVerifyingToken(true);
    setVerifyError('');
    try {
      const res = await api.post('/worker/orders/verify-token', {
        tokenNumber: tokenInput.trim(),
      });
      setVerifiedOrderModal(res.data.order);
      setTokenInput('');
      fetchActiveOrders();
    } catch (err) {
      setVerifyError(err.response?.data?.message || 'Token verification failed.');
    } finally {
      setVerifyingToken(false);
    }
  };

  const counts = {
    all: orders.length,
    new: orders.filter((o) => o.orderStatus === 'new').length,
    preparing: orders.filter((o) => o.orderStatus === 'preparing').length,
    ready: orders.filter((o) => o.orderStatus === 'ready').length,
  };

  const visibleOrders =
    statusFilter === 'all'
      ? orders
      : orders.filter((o) => o.orderStatus === statusFilter);

  const getStatusBadge = (status) => {
    switch (status) {
      case 'new':
        return 'bg-amber-100 text-amber-900 border-amber-300';
      case 'preparing':
        return 'bg-blue-100 text-blue-900 border-blue-300';
      case 'ready':
        return 'bg-emerald-100 text-emerald-900 border-emerald-300';
      case 'completed':
        return 'bg-slate-100 text-slate-700 border-slate-300';
      default:
        return 'bg-red-100 text-red-700 border-red-300';
    }
  };

  return (
    <div className="space-y-5">
      {/* DIRECT OWNER UPI CONFIRMATION PANEL */}
      {pendingUpiOrders.length > 0 && (
        <div className="bg-blue-50 border-2 border-blue-300 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-extrabold text-blue-950 text-sm flex items-center gap-2">
              <IndianRupee className="w-4 h-4 text-blue-700" />
              <span>
                Verify Direct UPI Payments ({pendingUpiOrders.length}) — Check Your
                PhonePe/GPay App Before Confirming!
              </span>
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {pendingUpiOrders.map((ord) => (
              <div
                key={ord._id}
                className="bg-white rounded-xl border border-blue-200 p-4 flex flex-col justify-between gap-3 shadow-2xs"
              >
                <div>
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-slate-900 text-sm">
                      {ord.orderNumber}
                    </span>
                    <span className="text-base font-black text-emerald-700">
                      ₹{ord.totalAmount}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1">
                    Customer: <strong>{ord.customerName}</strong> • UTR:{' '}
                    <code className="bg-blue-50 px-1.5 py-0.5 rounded font-bold text-blue-900">
                      {ord.utrNumber || 'N/A'}
                    </code>
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    {(ord.items || [])
                      .map((i) => `${i.quantity}× ${i.productName}`)
                      .join(', ')}
                  </p>
                </div>

                <button
                  onClick={() => handleConfirmDirectUpi(ord._id)}
                  disabled={confirmingUpiId === ord._id}
                  className="w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs cursor-pointer disabled:opacity-60"
                >
                  {confirmingUpiId === ord._id
                    ? 'Issuing Token...'
                    : '✓ Confirm Money Received & Issue Token'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Top Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-slate-900 text-white">
              <Store className="w-3.5 h-3.5 text-amber-400" />
              <span>{stall?.name}</span>
            </span>

            <span
              className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full border ${
                socketConnected
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-amber-50 text-amber-800 border-amber-200'
              }`}
            >
              {socketConnected ? (
                <>
                  <Wifi className="w-3.5 h-3.5" />
                  <span>Live Connected</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-3.5 h-3.5" />
                  <span>Reconnecting...</span>
                </>
              )}
            </span>

            <span className="hidden sm:inline-flex items-center gap-1 text-xs text-slate-500 px-2">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Stall Isolated</span>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setSoundEnabled((s) => !s)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                soundEnabled
                  ? 'bg-amber-50 text-amber-900 border-amber-200'
                  : 'bg-slate-100 text-slate-500 border-slate-200'
              }`}
            >
              {soundEnabled ? (
                <>
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Sound On</span>
                </>
              ) : (
                <>
                  <VolumeX className="w-3.5 h-3.5" />
                  <span>Muted</span>
                </>
              )}
            </button>

            <button
              onClick={activeTab === 'active' ? fetchActiveOrders : fetchHistoryOrders}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        <form
          onSubmit={handleVerifyToken}
          className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row gap-2.5"
        >
          <div className="relative flex-1">
            <Ticket className="w-4 h-4 text-amber-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={tokenInput}
              onChange={(e) => {
                setTokenInput(e.target.value);
                setVerifyError('');
              }}
              placeholder={`Verify customer token (e.g. ${stall?.tokenPrefix}-001 or type 1)`}
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>
          <button
            type="submit"
            disabled={verifyingToken || !tokenInput.trim()}
            className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold cursor-pointer disabled:opacity-50 shrink-0"
          >
            {verifyingToken ? 'Verifying...' : 'Verify Token'}
          </button>
        </form>

        {verifyError && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{verifyError}</span>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('active')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold cursor-pointer transition ${
              activeTab === 'active'
                ? 'bg-amber-500 text-slate-950 shadow-2xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            <ClipboardList className="w-4 h-4" />
            <span>Active Queue ({orders.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold cursor-pointer transition ${
              activeTab === 'history'
                ? 'bg-amber-500 text-slate-950 shadow-2xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            <History className="w-4 h-4" />
            <span>Order History</span>
          </button>
        </div>

        {activeTab === 'active' && (
          <div className="flex items-center gap-1.5 flex-wrap">
            {[
              { id: 'all', label: `All (${counts.all})` },
              { id: 'new', label: `New (${counts.new})` },
              { id: 'preparing', label: `Preparing (${counts.preparing})` },
              { id: 'ready', label: `Ready (${counts.ready})` },
            ].map((pill) => (
              <button
                key={pill.id}
                onClick={() => setStatusFilter(pill.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer transition ${
                  statusFilter === pill.id
                    ? 'bg-slate-900 text-white'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {activeTab === 'active' && (
        <div>
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-56 bg-white rounded-2xl border border-slate-200 animate-pulse"
                />
              ))}
            </div>
          ) : visibleOrders.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
              <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-3" />
              <h2 className="text-lg font-bold text-slate-900">
                No Active Orders Right Now
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                New paid orders for <strong>{stall?.name}</strong> will appear here
                instantly with a sound alert.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {visibleOrders.map((order) => {
                const isBusy = updatingOrderId === order._id;
                return (
                  <div
                    key={order._id}
                    className="bg-white rounded-2xl border-2 border-slate-200 shadow-xs p-5 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-2xl font-black text-slate-950 tracking-tight">
                            {order.tokenNumber}
                          </span>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {order.orderNumber}
                          </p>
                        </div>

                        <span
                          className={`text-xs font-extrabold uppercase px-2.5 py-1 rounded-full border ${getStatusBadge(
                            order.orderStatus
                          )}`}
                        >
                          {order.orderStatus}
                        </span>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between text-xs text-slate-500 pb-3 border-b border-slate-100">
                        <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                          {order.orderSource === 'touchscreen' ? (
                            <MonitorSmartphone className="w-3.5 h-3.5 text-blue-600" />
                          ) : (
                            <Smartphone className="w-3.5 h-3.5 text-emerald-600" />
                          )}
                          <span>{order.customerName || 'Guest'}</span>
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatTimeAgo(order.createdAt)}
                        </span>
                      </div>

                      <ul className="mt-3 space-y-2">
                        {(order.items || []).map((item) => (
                          <li
                            key={item._id}
                            className="flex items-center justify-between text-sm"
                          >
                            <span className="font-semibold text-slate-900">
                              <span className="inline-block w-6 text-amber-700 font-black">
                                {item.quantity}×
                              </span>
                              {item.productName}
                            </span>
                            <span className="text-xs text-slate-400">
                              ₹{item.lineTotal}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-3 border-t border-slate-100 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-emerald-700 font-bold">
                          PAID • ₹{Number(order.totalAmount).toFixed(0)}
                        </span>
                        {order.tokenVerified && (
                          <span className="text-emerald-700 font-semibold">
                            ✓ Token Verified
                          </span>
                        )}
                      </div>

                      {order.orderStatus === 'new' && (
                        <button
                          onClick={() => handleStatusChange(order._id, 'preparing')}
                          disabled={isBusy}
                          className="w-full py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                        >
                          <span>{isBusy ? 'Updating...' : 'Accept & Prepare'}</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      )}

                      {order.orderStatus === 'preparing' && (
                        <button
                          onClick={() => handleStatusChange(order._id, 'ready')}
                          disabled={isBusy}
                          className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                        >
                          <span>{isBusy ? 'Updating...' : 'Mark Ready for Pickup'}</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      )}

                      {order.orderStatus === 'ready' && (
                        <button
                          onClick={() => handleStatusChange(order._id, 'completed')}
                          disabled={isBusy}
                          className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>
                            {isBusy ? 'Completing...' : 'Complete & Hand Over'}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === 'history' && (
        <div className="space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchHistory}
              onChange={(e) => setSearchHistory(e.target.value)}
              placeholder="Search completed orders by Token (S1-001), Order #, or Customer..."
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
            {historyOrders.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500">
                No completed order history for {stall?.name} yet.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {historyOrders.map((order) => (
                  <div
                    key={order._id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-black text-slate-900">
                          {order.tokenNumber || '—'}
                        </span>
                        <span className="text-xs text-slate-500">
                          ({order.orderNumber})
                        </span>
                        <span
                          className={`text-[11px] font-bold uppercase px-2 py-0.5 rounded-full border ${getStatusBadge(
                            order.orderStatus
                          )}`}
                        >
                          {order.orderStatus}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1">
                        {(order.items || [])
                          .map((i) => `${i.quantity}× ${i.productName}`)
                          .join(', ')}
                      </p>
                    </div>

                    <div className="text-left sm:text-right text-xs text-slate-500">
                      <p className="font-bold text-slate-900 text-sm">
                        ₹{Number(order.totalAmount).toFixed(0)}
                      </p>
                      <p>
                        {new Date(order.createdAt).toLocaleString('en-IN', {
                          dateStyle: 'short',
                          timeStyle: 'short',
                        })}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {verifiedOrderModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <h3 className="text-lg font-bold text-slate-900">
                  Token Verified: {verifiedOrderModal.tokenNumber}
                </h3>
              </div>
              <button
                onClick={() => setVerifiedOrderModal(null)}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex justify-between">
                <span>
                  Customer: <strong>{verifiedOrderModal.customerName}</strong>
                </span>
                <span className="font-bold uppercase">
                  PAID • ₹{verifiedOrderModal.totalAmount}
                </span>
              </div>

              <div className="border border-slate-200 rounded-xl divide-y divide-slate-100">
                {(verifiedOrderModal.items || []).map((item) => (
                  <div
                    key={item._id}
                    className="p-3 flex justify-between text-sm font-semibold text-slate-800"
                  >
                    <span>
                      {item.quantity}× {item.productName}
                    </span>
                    <span>₹{item.lineTotal}</span>
                  </div>
                ))}
              </div>

              <div className="pt-2 flex gap-3">
                <button
                  onClick={() => setVerifiedOrderModal(null)}
                  className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-sm cursor-pointer"
                >
                  Close
                </button>
                {verifiedOrderModal.orderStatus !== 'completed' &&
                  verifiedOrderModal.orderStatus !== 'cancelled' && (
                    <button
                      onClick={() =>
                        handleStatusChange(verifiedOrderModal._id, 'completed')
                      }
                      disabled={updatingOrderId === verifiedOrderModal._id}
                      className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm cursor-pointer disabled:opacity-60"
                    >
                      Complete &amp; Hand Over
                    </button>
                  )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default WorkerHomePage;