import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Store,
  MapPin,
  Search,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  Clock,
  Coffee,
  ArrowRight,
  X,
  RotateCcw,
  MonitorSmartphone,
  Smartphone,
  AlertCircle,
  Sparkles,
  QrCode,
  Ticket,
} from 'lucide-react';
import api from '../../api/axios';

const CustomerThumbnail = ({ src, alt }) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="w-20 h-20 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600 shrink-0">
        <Coffee className="w-7 h-7" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-20 h-20 rounded-xl object-cover border border-slate-200 shrink-0"
    />
  );
};

const CustomerOrderPage = ({ mode = 'qr_mobile' }) => {
  const { stallSlug } = useParams();
  const navigate = useNavigate();
  const isKiosk = mode === 'touchscreen';

  const cartStorageKey = `smart_stall_cart_${stallSlug}`;

  const [showCover, setShowCover] = useState(isKiosk);
  const [stall, setStall] = useState(null);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Menu filters
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [vegOnly, setVegOnly] = useState(false);

  // Stall-isolated Cart
  const [cart, setCart] = useState(() => {
    try {
      const saved = localStorage.getItem(cartStorageKey);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [orderError, setOrderError] = useState('');

  useEffect(() => {
    setShowCover(isKiosk);
  }, [isKiosk, stallSlug]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(cartStorageKey);
      setCart(saved ? JSON.parse(saved) : []);
    } catch {
      setCart([]);
    }
  }, [cartStorageKey]);

  useEffect(() => {
    localStorage.setItem(cartStorageKey, JSON.stringify(cart));
  }, [cart, cartStorageKey]);

  useEffect(() => {
    const fetchMenu = async () => {
      setLoading(true);
      setLoadError('');
      try {
        const res = await api.get(`/public/stalls/${stallSlug}/menu`);
        setStall(res.data.stall);
        setCategories(res.data.categories || []);
        setProducts(res.data.products || []);
      } catch (err) {
        setLoadError(
          err.response?.data?.message ||
            'Could not load menu for this stall. Please try again.'
        );
      } finally {
        setLoading(false);
      }
    };
    fetchMenu();
  }, [stallSlug]);

  // Auto-return to Kiosk Cover Screen after 35s with no touch/activity (even if cart has items)
  useEffect(() => {
    if (!isKiosk || showCover) return;

    let idleTimer;
    const resetTimer = () => {
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => {
        setCart([]);
        localStorage.removeItem(cartStorageKey);
        setCustomerName('');
        setCustomerPhone('');
        setOrderError('');
        setCartDrawerOpen(false);
        setSelectedCategory('all');
        setSearchQuery('');
        setVegOnly(false);
        setShowCover(true);
      }, 35000);
    };

    resetTimer();
    window.addEventListener('pointerdown', resetTimer);
    window.addEventListener('touchstart', resetTimer, { passive: true });
    window.addEventListener('keydown', resetTimer);
    window.addEventListener('scroll', resetTimer, { passive: true });

    return () => {
      clearTimeout(idleTimer);
      window.removeEventListener('pointerdown', resetTimer);
      window.removeEventListener('touchstart', resetTimer);
      window.removeEventListener('keydown', resetTimer);
      window.removeEventListener('scroll', resetTimer);
    };
  }, [isKiosk, showCover, cartStorageKey]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const catMatch =
        selectedCategory === 'all' || p.categoryId === selectedCategory;
      const vegMatch = !vegOnly || p.isVeg;
      const searchMatch =
        !searchQuery.trim() ||
        p.name.toLowerCase().includes(searchQuery.trim().toLowerCase());
      return catMatch && vegMatch && searchMatch;
    });
  }, [products, selectedCategory, vegOnly, searchQuery]);

  const getItemQty = (productId) => {
    const found = cart.find((c) => c.productId === productId);
    return found ? found.quantity : 0;
  };

  const addToCart = (product) => {
    if (!product.isAvailable) return;
    setOrderError('');
    setCart((prev) => {
      const existing = prev.find((c) => c.productId === product._id);
      if (existing) {
        return prev.map((c) =>
          c.productId === product._id
            ? { ...c, quantity: Math.min(50, c.quantity + 1) }
            : c
        );
      }
      return [
        ...prev,
        {
          productId: product._id,
          name: product.name,
          price: product.price,
          isVeg: product.isVeg,
          quantity: 1,
        },
      ];
    });
  };

  const updateCartQty = (productId, delta) => {
    setOrderError('');
    setCart((prev) =>
      prev
        .map((c) =>
          c.productId === productId
            ? { ...c, quantity: c.quantity + delta }
            : c
        )
        .filter((c) => c.quantity > 0)
    );
  };

  const clearCart = () => {
    setCart([]);
    setCustomerName('');
    setCustomerPhone('');
    setOrderError('');
  };

  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const taxPercent = stall?.taxPercent || 0;
  const taxAmount = Number(((subtotal * taxPercent) / 100).toFixed(2));
  const grandTotal = Number((subtotal + taxAmount).toFixed(2));

  const handlePlaceOrder = async () => {
    if (cart.length === 0) return;
    setSubmittingOrder(true);
    setOrderError('');
    try {
      const res = await api.post(`/public/stalls/${stallSlug}/orders`, {
        orderSource: mode,
        customerName: customerName.trim() || 'Guest',
        customerPhone: customerPhone.trim(),
        items: cart.map((c) => ({
          productId: c.productId,
          quantity: c.quantity,
        })),
      });

      const orderNumber = res.data.order.orderNumber;
      localStorage.removeItem(cartStorageKey);
      setCart([]);
      navigate(`/checkout/${orderNumber}?source=${mode}`);
    } catch (err) {
      setOrderError(
        err.response?.data?.message || 'Failed to place order. Please try again.'
      );
    } finally {
      setSubmittingOrder(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-amber-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-medium text-slate-300">Loading Stall Menu...</p>
        </div>
      </div>
    );
  }

  if (loadError || !stall) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-8 max-w-md w-full text-center shadow-sm">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-3" />
          <h1 className="text-xl font-bold text-slate-900">Stall Unavailable</h1>
          <p className="text-sm text-slate-600 mt-2">{loadError}</p>
        </div>
      </div>
    );
  }

  // ==============================================================
  // TOUCHSCREEN KIOSK COVER PAGE (Tap Anywhere to Enter Menu!)
  // ==============================================================
  if (isKiosk && showCover) {
    return (
      <div
        onClick={() => setShowCover(false)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') setShowCover(false);
        }}
        className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-white flex flex-col justify-between p-6 sm:p-10 cursor-pointer select-none relative overflow-hidden"
      >
        <div className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full bg-amber-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 w-96 h-96 rounded-full bg-emerald-500/10 blur-3xl" />

        <div className="relative z-10 max-w-5xl w-full mx-auto flex items-center justify-between gap-3 flex-wrap">
          <div className="inline-flex items-center gap-3 bg-slate-900/80 border border-slate-800 px-4 py-2.5 rounded-2xl">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center shadow">
              <Store className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-amber-400">
                StreetCraft Foods
              </p>
              <p className="text-sm font-extrabold text-white">{stall.stallCode}</p>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 text-xs font-semibold px-3.5 py-2 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Self-Order Touchscreen Ready</span>
          </div>
        </div>

        <div className="relative z-10 max-w-3xl w-full mx-auto text-center space-y-6 my-8">
          <div className="w-24 h-24 mx-auto rounded-3xl bg-amber-500 text-slate-950 flex items-center justify-center shadow-2xl shadow-amber-500/30">
            <Coffee className="w-12 h-12" />
          </div>

          <div className="space-y-3">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest px-3.5 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Freshly Prepared On Order</span>
            </p>

            <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-white">
              {stall.name}
            </h1>

            <p className="text-sm sm:text-base text-slate-300 flex items-center justify-center gap-2">
              <MapPin className="w-4 h-4 text-amber-400" />
              <span>{stall.location}</span>
              {stall.openingHours?.open && (
                <span>
                  • Open {stall.openingHours.open} – {stall.openingHours.close}
                </span>
              )}
            </p>
          </div>

          {categories.length > 0 && (
            <div className="flex flex-wrap justify-center gap-2 pt-1">
              {categories.map((cat) => (
                <span
                  key={cat._id}
                  className="px-4 py-1.5 rounded-full bg-slate-800/90 border border-slate-700 text-sm font-semibold text-amber-200"
                >
                  {cat.name}
                </span>
              ))}
            </div>
          )}

          <div className="pt-4">
            <div className="inline-flex items-center gap-3 px-10 py-5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xl sm:text-2xl shadow-2xl shadow-amber-500/30 animate-pulse transition">
              <span>TAP ANYWHERE TO ORDER</span>
              <ArrowRight className="w-7 h-7" />
            </div>
          </div>
        </div>

        <div className="relative z-10 max-w-4xl w-full mx-auto grid grid-cols-3 gap-3 pt-6 border-t border-slate-800/80 text-center">
          <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800">
            <Coffee className="w-5 h-5 text-amber-400 mx-auto mb-1" />
            <p className="text-xs sm:text-sm font-bold text-white">1. Pick Items</p>
            <p className="text-[11px] text-slate-400 hidden sm:block">
              Browse menu &amp; customize cart
            </p>
          </div>
          <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800">
            <QrCode className="w-5 h-5 text-emerald-400 mx-auto mb-1" />
            <p className="text-xs sm:text-sm font-bold text-white">2. Pay UPI QR</p>
            <p className="text-[11px] text-slate-400 hidden sm:block">
              PhonePe, GPay, Paytm or Card
            </p>
          </div>
          <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800">
            <Ticket className="w-5 h-5 text-blue-400 mx-auto mb-1" />
            <p className="text-xs sm:text-sm font-bold text-white">3. Get Slip &amp; Token</p>
            <p className="text-[11px] text-slate-400 hidden sm:block">
              Collect when ready on display
            </p>
          </div>
        </div>
      </div>
    );
  }

  const CartPanelContent = () => (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b border-slate-200 flex items-center justify-between">
        <div>
          <h2 className="font-bold text-slate-900 text-base flex items-center gap-2">
            <ShoppingCart className="w-4 h-4 text-amber-600" />
            <span>Your Order ({totalItems})</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Ordering from: <strong>{stall.name}</strong>
          </p>
        </div>

        <div className="flex items-center gap-2">
          {cart.length > 0 && (
            <button
              onClick={clearCart}
              title="Clear Cart"
              className="text-xs font-semibold text-red-600 hover:bg-red-50 px-2.5 py-1.5 rounded-lg inline-flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          )}
          {!isKiosk && (
            <button
              onClick={() => setCartDrawerOpen(false)}
              className="p-1.5 text-slate-400 hover:text-slate-700"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {cart.length === 0 ? (
          <div className="py-12 text-center text-slate-400">
            <ShoppingCart className="w-10 h-10 mx-auto mb-2 opacity-40" />
            <p className="text-sm font-medium text-slate-600">Your cart is empty</p>
            <p className="text-xs mt-1">Tap + Add on items from the menu</p>
          </div>
        ) : (
          cart.map((item) => (
            <div
              key={item.productId}
              className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200/80"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span
                    className={`w-3 h-3 rounded-xs border flex items-center justify-center shrink-0 ${
                      item.isVeg ? 'border-emerald-600' : 'border-red-600'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        item.isVeg ? 'bg-emerald-600' : 'bg-red-600'
                      }`}
                    />
                  </span>
                  <p className="text-sm font-semibold text-slate-900 truncate">
                    {item.name}
                  </p>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  ₹{item.price} × {item.quantity} ={' '}
                  <strong className="text-slate-800">
                    ₹{(item.price * item.quantity).toFixed(0)}
                  </strong>
                </p>
              </div>

              <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl p-1 shrink-0">
                <button
                  onClick={() => updateCartQty(item.productId, -1)}
                  className="w-7 h-7 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-700 cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-6 text-center text-sm font-bold text-slate-900">
                  {item.quantity}
                </span>
                <button
                  onClick={() => updateCartQty(item.productId, 1)}
                  className="w-7 h-7 rounded-lg bg-amber-500 hover:bg-amber-600 flex items-center justify-center text-slate-950 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {cart.length > 0 && (
        <div className="p-4 border-t border-slate-200 bg-slate-50 space-y-3">
          {orderError && (
            <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
              {orderError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Your Name (optional)"
              className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
            <input
              type="tel"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="Phone (optional)"
              className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div className="space-y-1 text-xs text-slate-600">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>₹{subtotal.toFixed(2)}</span>
            </div>
            {taxPercent > 0 && (
              <div className="flex justify-between">
                <span>Tax ({taxPercent}%)</span>
                <span>₹{taxAmount.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-base font-extrabold text-slate-900 pt-1 border-t border-slate-200">
              <span>Total Payable</span>
              <span>₹{grandTotal.toFixed(2)}</span>
            </div>
          </div>

          <button
            onClick={handlePlaceOrder}
            disabled={submittingOrder}
            className="w-full py-3.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition cursor-pointer disabled:opacity-60"
          >
            <span>
              {submittingOrder
                ? 'Creating Order...'
                : `Review & Pay ₹${grandTotal.toFixed(0)}`}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="sticky top-0 z-30 bg-slate-950 text-white px-4 sm:px-6 py-3.5 shadow-md">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-bold shrink-0">
              <Store className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="font-bold text-base sm:text-lg truncate">
                  {stall.name}
                </h1>
                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  {stall.stallCode}
                </span>
              </div>
              <p className="text-xs text-slate-300 flex items-center gap-1.5 truncate">
                <MapPin className="w-3 h-3 text-amber-400 shrink-0" />
                <span className="truncate">{stall.location}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300">
              {isKiosk ? (
                <>
                  <MonitorSmartphone className="w-3.5 h-3.5 text-amber-400" />
                  <span>Self-Order Kiosk</span>
                </>
              ) : (
                <>
                  <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Mobile QR Menu</span>
                </>
              )}
            </span>

            {isKiosk && (
              <button
                onClick={() => {
                  clearCart();
                  setShowCover(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{cart.length > 0 ? 'Cancel Order' : 'Cover Screen'}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="flex-1 max-w-7xl w-full mx-auto flex gap-6 p-4 sm:p-6 pb-28 lg:pb-6">
        <div className="flex-1 min-w-0 space-y-5">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Search ${stall.name} menu...`}
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <button
              onClick={() => setVegOnly((v) => !v)}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold border transition cursor-pointer inline-flex items-center gap-2 shrink-0 ${
                vegOnly
                  ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <span className="w-3.5 h-3.5 rounded-xs border-2 border-emerald-600 flex items-center justify-center">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
              </span>
              <span>Veg Only</span>
            </button>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              onClick={() => setSelectedCategory('all')}
              className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap transition cursor-pointer ${
                selectedCategory === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              All Items
            </button>
            {categories.map((cat) => (
              <button
                key={cat._id}
                onClick={() => setSelectedCategory(cat._id)}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap transition cursor-pointer ${
                  selectedCategory === cat._id
                    ? 'bg-slate-900 text-white'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {filteredProducts.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
              <Coffee className="w-10 h-10 text-amber-500 mx-auto mb-2" />
              <p className="font-bold text-slate-900">No items match your filter</p>
              <p className="text-xs text-slate-500 mt-1">
                Try another category or clear your search box.
              </p>
            </div>
          ) : (
            <div
              className={`grid gap-4 ${
                isKiosk
                  ? 'grid-cols-1 sm:grid-cols-2'
                  : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
              }`}
            >
              {filteredProducts.map((product) => {
                const qty = getItemQty(product._id);
                return (
                  <div
                    key={product._id}
                    className={`bg-white rounded-2xl border p-4 shadow-2xs flex gap-3.5 justify-between ${
                      product.isAvailable
                        ? 'border-slate-200'
                        : 'border-slate-200 opacity-65 bg-slate-50'
                    }`}
                  >
                    <CustomerThumbnail src={product.imageUrl} alt={product.name} />

                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`w-3.5 h-3.5 rounded-xs border-2 flex items-center justify-center shrink-0 ${
                              product.isVeg ? 'border-emerald-600' : 'border-red-600'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                product.isVeg ? 'bg-emerald-600' : 'bg-red-600'
                              }`}
                            />
                          </span>
                          <h3 className="font-bold text-slate-900 text-sm sm:text-base truncate">
                            {product.name}
                          </h3>
                        </div>

                        {product.description && (
                          <p className="text-xs text-slate-500 line-clamp-2 mt-1">
                            {product.description}
                          </p>
                        )}
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-2">
                        <div>
                          <p className="text-base font-extrabold text-slate-900">
                            ₹{product.price}
                          </p>
                          <p className="text-[11px] text-slate-400 flex items-center gap-1">
                            <Clock className="w-3 h-3" /> {product.prepTimeMinutes}m
                          </p>
                        </div>

                        {!product.isAvailable ? (
                          <span className="text-xs font-bold px-3 py-1.5 rounded-xl bg-red-50 text-red-600 border border-red-200">
                            Sold Out
                          </span>
                        ) : qty === 0 ? (
                          <button
                            onClick={() => addToCart(product)}
                            className={`inline-flex items-center gap-1 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold transition cursor-pointer ${
                              isKiosk ? 'px-4 py-2.5 text-sm' : 'px-3.5 py-2 text-xs'
                            }`}
                          >
                            <Plus className="w-4 h-4" />
                            <span>Add</span>
                          </button>
                        ) : (
                          <div className="flex items-center gap-1.5 bg-amber-50 border border-amber-300 rounded-xl p-1">
                            <button
                              onClick={() => updateCartQty(product._id, -1)}
                              className="w-8 h-8 rounded-lg bg-white hover:bg-slate-100 flex items-center justify-center text-slate-800 cursor-pointer"
                            >
                              <Minus className="w-4 h-4" />
                            </button>
                            <span className="w-6 text-center text-sm font-extrabold text-slate-900">
                              {qty}
                            </span>
                            <button
                              onClick={() => updateCartQty(product._id, 1)}
                              className="w-8 h-8 rounded-lg bg-amber-500 hover:bg-amber-600 flex items-center justify-center text-slate-950 cursor-pointer"
                            >
                              <Plus className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {isKiosk && (
          <aside className="hidden lg:block w-96 shrink-0">
            <div className="sticky top-24 bg-white rounded-2xl border border-slate-200 shadow-sm h-[calc(100vh-8rem)] overflow-hidden">
              <CartPanelContent />
            </div>
          </aside>
        )}
      </div>

      {(!isKiosk || totalItems > 0) && totalItems > 0 && (
        <div
          className={`fixed bottom-0 inset-x-0 z-40 p-3 bg-white/95 backdrop-blur border-t border-slate-200 shadow-lg ${
            isKiosk ? 'lg:hidden' : ''
          }`}
        >
          <div className="max-w-3xl mx-auto flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-slate-500">
                {totalItems} {totalItems === 1 ? 'item' : 'items'} • {stall.stallCode}
              </p>
              <p className="text-lg font-extrabold text-slate-900">
                ₹{grandTotal.toFixed(2)}
              </p>
            </div>
            <button
              onClick={() => setCartDrawerOpen(true)}
              className="px-5 py-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-sm inline-flex items-center gap-2 shadow-sm cursor-pointer"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>View Cart &amp; Pay</span>
            </button>
          </div>
        </div>
      )}

      {cartDrawerOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60">
          <div className="bg-white w-full sm:max-w-md sm:rounded-2xl rounded-t-2xl max-h-[88vh] h-[600px] overflow-hidden shadow-2xl">
            <CartPanelContent />
          </div>
        </div>
      )}
    </div>
  );
};

export default CustomerOrderPage;