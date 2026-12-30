import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useSearchParams, useNavigate, Link } from 'react-router-dom';
import { io } from 'socket.io-client';
import { QRCodeCanvas } from 'qrcode.react';
import {
  Store,
  ArrowLeft,
  Clock,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Printer,
  RefreshCw,
  XCircle,
  X,
  Ticket,
  Bell,
  Sparkles,
  QrCode,
} from 'lucide-react';
import api, { SOCKET_URL } from '../../api/axios';

const loadRazorpayScript = () =>
  new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

const STATUS_STEPS = [
  { key: 'new', label: 'Confirmed' },
  { key: 'preparing', label: 'Preparing' },
  { key: 'ready', label: 'Ready!' },
  { key: 'completed', label: 'Picked Up' },
];

const AnimatedSuccessTick = () => (
  <div className="mx-auto w-20 h-20 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-lg shadow-emerald-500/30 animate-tick-pop">
    <svg
      viewBox="0 0 36 36"
      className="w-11 h-11"
      fill="none"
      stroke="currentColor"
      strokeWidth="3.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M8 18.5 L15 25.5 L28 11" className="animate-tick-stroke" />
    </svg>
  </div>
);

const OrderCheckoutPage = () => {
  const { orderNumber } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const source = searchParams.get('source');

  const [order, setOrder] = useState(null);
  const [items, setItems] = useState([]);
  const [verifiedPayment, setVerifiedPayment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [paying, setPaying] = useState(false);
  const [paymentError, setPaymentError] = useState('');

  // Holds either Direct Owner UPI QR or Dev Sandbox QR session
  const [upiModalSession, setUpiModalSession] = useState(null);
  const [utrInput, setUtrInput] = useState('');
  const [modalProcessing, setModalProcessing] = useState(false);

  const [justPaid, setJustPaid] = useState(false);
  const autoPrintedRef = useRef(false);
  const kioskPausedRef = useRef(false);
  const [kioskCountdown, setKioskCountdown] = useState(null);

  const fetchOrder = useCallback(async () => {
    try {
      const res = await api.get(`/public/orders/${orderNumber}`);
      setOrder(res.data.order);
      setItems(res.data.items || []);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load order details.');
    } finally {
      setLoading(false);
    }
  }, [orderNumber]);

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  useEffect(() => {
    if (!orderNumber) return;
    const socket = io(SOCKET_URL);

    socket.on('connect', () => {
      socket.emit('track_order', orderNumber);
    });

    socket.on('order:updated', (update) => {
      if (update.orderNumber === orderNumber.toUpperCase()) {
        if (update.paymentStatus === 'paid') {
          setJustPaid(true);
        }
        setOrder((prev) =>
          prev
            ? {
                ...prev,
                orderStatus: update.orderStatus || prev.orderStatus,
                paymentStatus: update.paymentStatus || prev.paymentStatus,
                tokenNumber: update.tokenNumber || prev.tokenNumber,
              }
            : prev
        );
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [orderNumber]);

  const isPaid = order?.paymentStatus === 'paid' && Boolean(order?.tokenNumber);
  const isKioskOrder =
    source === 'touchscreen' || order?.orderSource === 'touchscreen';

  useEffect(() => {
    if (justPaid && isPaid && isKioskOrder && !autoPrintedRef.current) {
      autoPrintedRef.current = true;

      const handleAfterPrint = () => {
        if (!kioskPausedRef.current) {
          setKioskCountdown(3);
        }
      };

      window.addEventListener('afterprint', handleAfterPrint);

      const printTimer = setTimeout(() => {
        window.print();
      }, 1200);

      const fallbackTimer = setTimeout(() => {
        if (!kioskPausedRef.current) {
          setKioskCountdown((prev) => (prev === null ? 3 : prev));
        }
      }, 6000);

      return () => {
        window.removeEventListener('afterprint', handleAfterPrint);
        clearTimeout(printTimer);
        clearTimeout(fallbackTimer);
      };
    }
  }, [justPaid, isPaid, isKioskOrder]);

  useEffect(() => {
    if (kioskCountdown === null || !order?.stallId?.slug) return;
    if (kioskCountdown <= 0) {
      navigate(`/kiosk/${order.stallId.slug}`, { replace: true });
      return;
    }
    const timer = setTimeout(() => {
      setKioskCountdown((c) => (c !== null ? c - 1 : null));
    }, 1000);
    return () => clearTimeout(timer);
  }, [kioskCountdown, navigate, order]);

  const handlePayNow = async () => {
    if (!order) return;
    setPaying(true);
    setPaymentError('');

    try {
      const createRes = await api.post('/payments/create-order', {
        orderNumber: order.orderNumber,
      });

      const data = createRes.data;

      if (data.mode === 'dev_sandbox' || data.mode === 'direct_upi') {
        setUpiModalSession({
          mode: data.mode,
          razorpayOrderId: data.razorpayOrderId,
          amountInINR: (data.amountInPaise / 100).toFixed(2),
          ownerUpi: data.ownerUpi,
        });
        setUtrInput('');
        setPaying(false);
        return;
      }

      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded) {
        setPaymentError(
          'Could not load Razorpay Checkout. Check your internet connection.'
        );
        setPaying(false);
        return;
      }

      const options = {
        key: data.keyId,
        amount: data.amountInPaise,
        currency: data.currency || 'INR',
        name: data.order.stallName || 'StreetCraft Foods',
        description: `Order ${data.order.orderNumber}`,
        order_id: data.razorpayOrderId,
        prefill: {
          name:
            data.order.customerName && data.order.customerName !== 'Guest'
              ? data.order.customerName
              : '',
          contact: data.order.customerPhone || '',
        },
        config: {
          display: {
            blocks: {
              upi_block: {
                name: 'Scan & Pay via UPI (PhonePe / GPay / Paytm)',
                instruments: [{ method: 'upi' }],
              },
            },
            sequence: ['block.upi_block'],
            preferences: { show_default_blocks: true },
          },
        },
        theme: { color: '#f59e0b' },
        handler: async (response) => {
          try {
            const verifyRes = await api.post('/payments/verify', {
              orderNumber: order.orderNumber,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            setVerifiedPayment(verifyRes.data.payment);
            setJustPaid(true);
            await fetchOrder();
          } catch (verifyErr) {
            setPaymentError(
              verifyErr.response?.data?.message ||
                'Payment verification failed on server. If money was deducted, click Refresh Status.'
            );
          } finally {
            setPaying(false);
          }
        },
        modal: {
          ondismiss: () => setPaying(false),
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', async (resp) => {
        try {
          await api.post('/payments/mark-failed', {
            razorpay_order_id: data.razorpayOrderId,
            reason: resp.error?.description || 'Payment failed at Razorpay gateway',
          });
        } catch {
          // Ignore
        }
        setPaymentError(
          resp.error?.description || 'Payment failed. You can retry below.'
        );
        await fetchOrder();
        setPaying(false);
      });

      rzp.open();
    } catch (err) {
      setPaymentError(
        err.response?.data?.message || 'Could not initiate payment. Please try again.'
      );
      setPaying(false);
    }
  };

  const handleSubmitDirectUtr = async (e) => {
    e.preventDefault();
    if (!upiModalSession) return;
    setModalProcessing(true);
    setPaymentError('');
    try {
      await api.post('/payments/submit-utr', {
        orderNumber: order.orderNumber,
        razorpay_order_id: upiModalSession.razorpayOrderId,
        utrNumber: utrInput,
      });
      setUpiModalSession(null);
      await fetchOrder();
    } catch (err) {
      setPaymentError(err.response?.data?.message || 'Failed to submit UTR.');
    } finally {
      setModalProcessing(false);
    }
  };

  const handleSandboxSuccess = async () => {
    if (!upiModalSession) return;
    setModalProcessing(true);
    setPaymentError('');
    try {
      const verifyRes = await api.post('/payments/verify', {
        orderNumber: order.orderNumber,
        razorpay_order_id: upiModalSession.razorpayOrderId,
        method: 'upi',
      });
      setVerifiedPayment(verifyRes.data.payment);
      setUpiModalSession(null);
      setJustPaid(true);
      await fetchOrder();
    } catch (err) {
      setPaymentError(
        err.response?.data?.message || 'Sandbox verification failed.'
      );
    } finally {
      setModalProcessing(false);
    }
  };

  const handleSandboxFail = async () => {
    if (!upiModalSession) return;
    setModalProcessing(true);
    try {
      await api.post('/payments/mark-failed', {
        razorpay_order_id: upiModalSession.razorpayOrderId,
        reason: 'Simulated UPI failure in Development Sandbox',
      });
      setUpiModalSession(null);
      setPaymentError('Simulated payment failure recorded. You can click Retry Payment.');
      await fetchOrder();
    } catch {
      setPaymentError('Could not record payment failure.');
    } finally {
      setModalProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-10 h-10 border-4 border-amber-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-8 max-w-md w-full text-center">
          <AlertCircle className="w-10 h-10 text-red-500 mx-auto mb-3" />
          <h1 className="text-lg font-bold text-slate-900">Order Not Found</h1>
          <p className="text-sm text-slate-500 mt-1">{error}</p>
        </div>
      </div>
    );
  }

  const stall = order.stallId;
  const backPath = isKioskOrder ? `/kiosk/${stall?.slug}` : `/order/${stall?.slug}`;

  const isPendingVerification = order.paymentStatus === 'pending_verification';
  const isRefunded = order.paymentStatus === 'refunded';
  const isFailed = order.paymentStatus === 'failed';
  const currentStepIdx = STATUS_STEPS.findIndex((s) => s.key === order.orderStatus);
  const prepMins = order.estimatedPrepMinutes || 5;

  const ownerUpiQrPayload = upiModalSession
    ? `upi://pay?pa=${encodeURIComponent(
        upiModalSession.ownerUpi?.upiId || 'stall@upi'
      )}&pn=${encodeURIComponent(
        upiModalSession.ownerUpi?.payeeName || stall?.name || 'StreetCraft Foods'
      )}&am=${upiModalSession.amountInINR}&cu=INR&tn=${encodeURIComponent(
        order.orderNumber
      )}`
    : '';

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 print:bg-white print:py-0 print:px-0">
      {/* DEDICATED THERMAL POS SLIP */}
      {isPaid && (
        <div className="hidden print:block max-w-[80mm] mx-auto text-black font-mono text-xs p-2">
          <div className="text-center border-b border-dashed border-black pb-2">
            <p className="text-sm font-bold uppercase">StreetCraft Foods</p>
            <p className="font-bold">{stall?.name}</p>
            {stall?.location && <p className="text-[10px]">{stall.location}</p>}
            <p className="text-[10px] mt-1">
              {new Date(order.createdAt).toLocaleString('en-IN', {
                timeZone: 'Asia/Kolkata',
                dateStyle: 'short',
                timeStyle: 'short',
              })}
            </p>
          </div>

          <div className="text-center py-3 border-b border-dashed border-black">
            <p className="text-[10px] uppercase tracking-widest">Order Token</p>
            <p className="text-4xl font-black tracking-tight my-1">
              {order.tokenNumber}
            </p>
            <p className="text-[10px] font-bold">PAID ONLINE • PROOF OF ORDER</p>
            <p className="text-[10px]">Est. Prep Time: ~{prepMins} mins</p>
          </div>

          <div className="py-2 border-b border-dashed border-black space-y-1">
            <p className="text-[10px]">Order #: {order.orderNumber}</p>
            <p className="text-[10px]">Customer: {order.customerName}</p>
          </div>

          <div className="py-2 border-b border-dashed border-black space-y-1">
            {items.map((item) => (
              <div key={item._id} className="flex justify-between">
                <span>
                  {item.quantity}x {item.productName}
                </span>
                <span>₹{Number(item.lineTotal).toFixed(2)}</span>
              </div>
            ))}
          </div>

          <div className="py-2 border-b border-dashed border-black space-y-1">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>₹{Number(order.subtotal).toFixed(2)}</span>
            </div>
            {order.taxAmount > 0 && (
              <div className="flex justify-between">
                <span>Tax ({order.taxPercent}%)</span>
                <span>₹{Number(order.taxAmount).toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-sm pt-1">
              <span>TOTAL PAID</span>
              <span>₹{Number(order.totalAmount).toFixed(2)}</span>
            </div>
          </div>

          <div className="text-center pt-3 text-[10px] space-y-1">
            <p className="font-bold">Thank you! Enjoy your fresh order!</p>
            <p>Watch the Ready Display Screen for token {order.tokenNumber}.</p>
          </div>
        </div>
      )}

      {/* ON-SCREEN VIEW */}
      <div className="max-w-lg mx-auto space-y-5 print:hidden">
        <div className="flex items-center justify-between">
          <Link
            to={backPath}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to {stall?.name} Menu</span>
          </Link>

          <button
            onClick={fetchOrder}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh Status</span>
          </button>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="bg-slate-950 text-white p-5 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs text-slate-400 flex items-center gap-1.5">
                <Store className="w-3.5 h-3.5 text-amber-400" />
                <span>
                  {stall?.name} ({stall?.stallCode})
                </span>
              </p>
              <h1 className="text-lg font-bold mt-1">{order.orderNumber}</h1>
              {stall?.location && (
                <p className="text-xs text-slate-400 mt-0.5">{stall.location}</p>
              )}
            </div>

            {isPaid ? (
              <span className="text-xs font-bold px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1.5 shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>PAID</span>
              </span>
            ) : isPendingVerification ? (
              <span className="text-xs font-bold px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30 flex items-center gap-1.5 shrink-0">
                <Clock className="w-3.5 h-3.5" />
                <span>Verifying UPI</span>
              </span>
            ) : isRefunded ? (
              <span className="text-xs font-bold px-3 py-1 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30 shrink-0">
                REFUNDED
              </span>
            ) : isFailed ? (
              <span className="text-xs font-bold px-3 py-1 rounded-full bg-red-500/20 text-red-300 border border-red-500/30 flex items-center gap-1.5 shrink-0">
                <XCircle className="w-3.5 h-3.5" />
                <span>Payment Failed</span>
              </span>
            ) : (
              <span className="text-xs font-semibold px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center gap-1.5 shrink-0">
                <Clock className="w-3.5 h-3.5" />
                <span>Awaiting Payment</span>
              </span>
            )}
          </div>

          {isPendingVerification && (
            <div className="bg-blue-50 border-b border-blue-200 p-5 text-center space-y-2">
              <div className="w-10 h-10 mx-auto border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
              <p className="font-bold text-blue-900 text-sm">
                Confirming UPI Payment with Stall Staff...
              </p>
              <p className="text-xs text-blue-700">
                Your token number will appear automatically on this screen as soon as
                the stall confirms receipt!
              </p>
            </div>
          )}

          {isPaid && order.orderStatus === 'ready' && (
            <div className="bg-emerald-600 text-white p-4 text-center animate-pulse">
              <p className="font-black text-base flex items-center justify-center gap-2">
                <Bell className="w-5 h-5" />
                <span>YOUR ORDER IS READY FOR PICKUP!</span>
              </p>
              <p className="text-xs text-emerald-100 mt-0.5">
                Please collect token <strong>{order.tokenNumber}</strong> at{' '}
                {stall?.name} counter.
              </p>
            </div>
          )}

          {isPaid && (
            <div className="bg-gradient-to-b from-emerald-50 to-white border-b border-emerald-200 p-6 text-center space-y-3">
              <AnimatedSuccessTick />

              <div className="space-y-1">
                <p className="text-sm font-extrabold text-emerald-800 inline-flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  <span>Awesome choice! Your order is confirmed!</span>
                </p>
                <p className="text-xs text-slate-600">
                  Thank you for ordering from <strong>{stall?.name}</strong>. We are
                  crafting your items fresh right now!
                </p>
              </div>

              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-100 text-amber-950 border border-amber-300 text-xs font-bold">
                <Clock className="w-3.5 h-3.5 text-amber-700" />
                <span>Estimated Preparation Time: ~{prepMins} mins</span>
              </div>

              <div className="pt-2">
                <p className="text-[11px] font-bold uppercase tracking-widest text-emerald-700 flex items-center justify-center gap-1.5">
                  <Ticket className="w-3.5 h-3.5" />
                  <span>Your Order Token Number</span>
                </p>
                <p className="text-5xl font-black text-slate-950 tracking-tight mt-1">
                  {order.tokenNumber}
                </p>
              </div>

              {isKioskOrder && (
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 bg-emerald-100 px-3 py-1 rounded-lg">
                  <Printer className="w-3.5 h-3.5" />
                  <span>
                    {kioskCountdown !== null
                      ? `Slip printed! Returning to menu in ${kioskCountdown}s...`
                      : 'Printing your customer receipt slip...'}
                  </span>
                </div>
              )}

              <div className="pt-2 grid grid-cols-4 gap-1.5 max-w-sm mx-auto">
                {STATUS_STEPS.map((step, idx) => {
                  const done = currentStepIdx >= idx;
                  return (
                    <div key={step.key} className="text-center">
                      <div
                        className={`h-2 rounded-full transition-all ${
                          done ? 'bg-emerald-600' : 'bg-emerald-200'
                        }`}
                      />
                      <p
                        className={`text-[11px] mt-1 font-bold ${
                          done ? 'text-emerald-900' : 'text-emerald-600/60'
                        }`}
                      >
                        {step.label}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="p-5 space-y-4">
            {paymentError && (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{paymentError}</span>
              </div>
            )}

            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                Order Items ({order.customerName})
              </h2>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                {items.map((item) => (
                  <div
                    key={item._id}
                    className="p-3 flex items-center justify-between text-sm bg-white"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">
                        {item.productName}
                      </p>
                      <p className="text-xs text-slate-500">
                        ₹{item.unitPrice} × {item.quantity}
                      </p>
                    </div>
                    <p className="font-bold text-slate-900">
                      ₹{Number(item.lineTotal).toFixed(2)}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-slate-50 rounded-xl p-4 space-y-1.5 text-sm border border-slate-200/80">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>₹{Number(order.subtotal).toFixed(2)}</span>
              </div>
              {order.taxAmount > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>Tax ({order.taxPercent}%)</span>
                  <span>₹{Number(order.taxAmount).toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-lg font-extrabold text-slate-900 pt-2 border-t border-slate-200">
                <span>Total {isPaid ? 'Paid' : 'Payable'}</span>
                <span>₹{Number(order.totalAmount).toFixed(2)}</span>
              </div>
              {verifiedPayment?.razorpayPaymentId && (
                <p className="text-[11px] text-slate-500 pt-1">
                  Transaction ID: <code>{verifiedPayment.razorpayPaymentId}</code>
                </p>
              )}
            </div>

            {isPaid ? (
              <div className="space-y-3">
                {isKioskOrder && kioskCountdown !== null && (
                  <div className="p-3 rounded-xl bg-slate-900 text-white text-xs flex items-center justify-between gap-2">
                    <span>
                      Returning to items page in <strong>{kioskCountdown}s</strong>...
                    </span>
                    <button
                      onClick={() => {
                        kioskPausedRef.current = true;
                        setKioskCountdown(null);
                      }}
                      className="underline text-amber-400 font-semibold cursor-pointer"
                    >
                      Keep Open
                    </button>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-3">
                  {isKioskOrder && (
                    <button
                      onClick={() => window.print()}
                      className="flex-1 py-3 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Printer className="w-4 h-4" />
                      <span>Print Slip Again</span>
                    </button>
                  )}
                  <Link
                    to={backPath}
                    className="flex-1 py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-sm flex items-center justify-center gap-2"
                  >
                    <span>{isKioskOrder ? 'New Customer Order' : 'Order Again'}</span>
                  </Link>
                </div>
              </div>
            ) : isPendingVerification ? null : isRefunded ? (
              <div className="p-4 rounded-xl bg-purple-50 border border-purple-200 text-purple-900 text-xs">
                This order has been refunded and cancelled.
              </div>
            ) : (
              <>
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>
                    Click below to pay via this stall owner&apos;s UPI QR (PhonePe,
                    GPay, Paytm, BHIM). Your token is issued after verification.
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handlePayNow}
                  disabled={paying}
                  className="w-full py-3.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition cursor-pointer disabled:opacity-60"
                >
                  <QrCode className="w-4 h-4" />
                  <span>
                    {paying
                      ? 'Generating Payment QR...'
                      : isFailed
                      ? `Retry UPI QR Payment ₹${Number(order.totalAmount).toFixed(2)}`
                      : `Pay ₹${Number(order.totalAmount).toFixed(2)} via UPI QR (PhonePe / GPay)`}
                  </span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* OWNER-SPECIFIC UPI QR MODAL (Direct UPI OR Dev Sandbox) */}
      {upiModalSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/75 p-4 overflow-y-auto print:hidden">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 my-8 border border-slate-200 text-center">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="text-left">
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">
                  {upiModalSession.mode === 'dev_sandbox'
                    ? 'Test Sandbox • Owner UPI QR'
                    : 'Direct Owner UPI Payment'}
                </span>
                <h3 className="text-lg font-bold text-slate-900 mt-1">
                  Scan &amp; Pay ₹{upiModalSession.amountInINR}
                </h3>
              </div>
              <button
                onClick={() => setUpiModalSession(null)}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="my-4 p-4 rounded-2xl bg-slate-50 border-2 border-dashed border-amber-300 inline-flex flex-col items-center">
              <div className="bg-white p-3 rounded-xl shadow-xs border border-slate-200">
                <QRCodeCanvas
                  value={ownerUpiQrPayload}
                  size={190}
                  level="H"
                  marginSize={2}
                />
              </div>

              <div className="mt-3 text-xs space-y-0.5">
                <p className="font-bold text-slate-900">
                  Paying To: {upiModalSession.ownerUpi?.payeeName}
                </p>
                <p className="text-slate-600">
                  UPI ID: <code>{upiModalSession.ownerUpi?.upiId}</code>
                </p>
                {upiModalSession.ownerUpi?.bankName && (
                  <p className="text-[11px] text-slate-400">
                    Bank: {upiModalSession.ownerUpi.bankName}
                  </p>
                )}
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5 text-[11px] font-bold">
                <span className="px-2 py-0.5 rounded bg-purple-100 text-purple-800">
                  PhonePe
                </span>
                <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-800">
                  GPay
                </span>
                <span className="px-2 py-0.5 rounded bg-sky-100 text-sky-800">
                  Paytm
                </span>
                <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                  BHIM UPI
                </span>
              </div>
            </div>

            {upiModalSession.ownerUpi?.configured && (
              <form
                onSubmit={handleSubmitDirectUtr}
                className="mb-4 p-3 rounded-xl bg-blue-50 border border-blue-200 text-left space-y-2"
              >
                <label className="block text-xs font-bold text-blue-950">
                  Paid via PhonePe/GPay? Enter 12-digit UTR / Ref No.:
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    minLength={6}
                    value={utrInput}
                    onChange={(e) => setUtrInput(e.target.value)}
                    placeholder="e.g., 436128945102"
                    className="flex-1 px-3 py-2 text-xs bg-white border border-blue-200 rounded-lg"
                  />
                  <button
                    type="submit"
                    disabled={modalProcessing}
                    className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                  >
                    Submit UTR
                  </button>
                </div>
              </form>
            )}

            {upiModalSession.mode === 'dev_sandbox' && (
              <div className="space-y-2.5 pt-2 border-t border-slate-200">
                <p className="text-[11px] text-slate-500">
                  Quick Testing Buttons (Staging / Dev Mode):
                </p>
                <button
                  onClick={handleSandboxSuccess}
                  disabled={modalProcessing}
                  className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm cursor-pointer disabled:opacity-60"
                >
                  {modalProcessing
                    ? 'Verifying on Backend...'
                    : 'Simulate UPI Payment Success'}
                </button>

                <button
                  onClick={handleSandboxFail}
                  disabled={modalProcessing}
                  className="w-full py-2.5 px-4 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-semibold text-sm cursor-pointer disabled:opacity-60"
                >
                  Simulate Payment Failure
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default OrderCheckoutPage;