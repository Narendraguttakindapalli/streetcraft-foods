import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { io } from 'socket.io-client';
import {
  Store,
  Wifi,
  WifiOff,
  Volume2,
  VolumeX,
  Clock,
  CheckCircle2,
  Bell,
  AlertCircle,
} from 'lucide-react';
import api, { SOCKET_URL } from '../../api/axios';

const playReadyDing = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    [659.25, 880, 1046.5].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.18, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.48);
    });
  } catch {
    // Ignore autoplay restriction before first click
  }
};

const StallDisplayBoardPage = () => {
  const { stallSlug } = useParams();
  const [stall, setStall] = useState(null);
  const [preparingOrders, setPreparingOrders] = useState([]);
  const [readyOrders, setReadyOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [connected, setConnected] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const soundOnRef = useRef(true);
  const [nowTime, setNowTime] = useState('');

  useEffect(() => {
    soundOnRef.current = soundOn;
  }, [soundOn]);

  useEffect(() => {
    const updateClock = () => {
      setNowTime(
        new Date().toLocaleTimeString('en-IN', {
          timeZone: 'Asia/Kolkata',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
    };
    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);

  const fetchBoard = useCallback(async () => {
    try {
      const res = await api.get(`/public/stalls/${stallSlug}/display`);
      setStall(res.data.stall);
      setPreparingOrders(res.data.preparingOrders || []);
      setReadyOrders(res.data.readyOrders || []);
      setError('');
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to load stall display board.'
      );
    } finally {
      setLoading(false);
    }
  }, [stallSlug]);

  useEffect(() => {
    fetchBoard();
  }, [fetchBoard]);

  useEffect(() => {
    if (!stallSlug) return;
    const socket = io(SOCKET_URL);

    socket.on('connect', () => {
      setConnected(true);
      socket.emit('track_stall_display', stallSlug);
      fetchBoard();
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    socket.on('display:updated', (item) => {
      const id = item._id;

      // Remove from both lists first, then insert into appropriate list
      setPreparingOrders((prev) => {
        const filtered = prev.filter((o) => o._id !== id);
        if (['new', 'preparing'].includes(item.orderStatus)) {
          return [...filtered, item];
        }
        return filtered;
      });

      setReadyOrders((prev) => {
        const alreadyReady = prev.some((o) => o._id === id);
        const filtered = prev.filter((o) => o._id !== id);
        if (item.orderStatus === 'ready') {
          if (!alreadyReady && soundOnRef.current) {
            playReadyDing();
          }
          return [...filtered, item];
        }
        return filtered;
      });
    });

    return () => {
      socket.disconnect();
    };
  }, [stallSlug, fetchBoard]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-white">
        <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !stall) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6 text-white">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 max-w-md w-full text-center">
          <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-3" />
          <h1 className="text-xl font-bold">Display Board Unavailable</h1>
          <p className="text-sm text-slate-400 mt-2">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col">
      {/* Top Display Header */}
      <header className="bg-slate-900 border-b border-slate-800 px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-amber-500 text-slate-950 flex items-center justify-center shadow-lg">
            <Store className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-amber-400">
              StreetCraft Foods • {stall.stallCode}
            </p>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight">
              {stall.name} — Order Pickup Screen
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-lg font-mono font-bold text-slate-200 bg-slate-950 px-3.5 py-2 rounded-xl border border-slate-800">
            {nowTime}
          </span>

          <button
            onClick={() => setSoundOn((s) => !s)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold border cursor-pointer ${
              soundOn
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                : 'bg-slate-800 text-slate-400 border-slate-700'
            }`}
          >
            {soundOn ? (
              <>
                <Volume2 className="w-4 h-4" />
                <span>Chime On</span>
              </>
            ) : (
              <>
                <VolumeX className="w-4 h-4" />
                <span>Muted</span>
              </>
            )}
          </button>

          <span
            className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-xl border ${
              connected
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                : 'bg-red-500/15 text-red-300 border-red-500/30'
            }`}
          >
            {connected ? <Wifi className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />}
            <span>{connected ? 'LIVE' : 'OFFLINE'}</span>
          </span>
        </div>
      </header>

      {/* Main Split Board: Preparing (Left) vs Ready for Pickup (Right) */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-slate-800">
        {/* LEFT COLUMN: NOW PREPARING */}
        <section className="p-6 sm:p-8 flex flex-col">
          <div className="flex items-center justify-between pb-4 border-b border-slate-800">
            <h2 className="text-xl sm:text-2xl font-extrabold text-amber-400 flex items-center gap-2.5 uppercase tracking-wide">
              <Clock className="w-6 h-6" />
              <span>Preparing ({preparingOrders.length})</span>
            </h2>
            <span className="text-xs text-slate-400">Freshly being made</span>
          </div>

          {preparingOrders.length === 0 ? (
            <div className="flex-1 flex items-center justify-center py-16 text-slate-500 text-base">
              No orders in preparation right now
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-4">
              {preparingOrders.map((ord) => (
                <div
                  key={ord._id}
                  className="bg-slate-900 border-2 border-amber-500/40 rounded-2xl p-5 text-center shadow-lg"
                >
                  <p className="text-3xl sm:text-4xl font-black text-white tracking-tight">
                    {ord.tokenNumber}
                  </p>
                  <p className="text-xs font-semibold text-amber-300 mt-1.5 truncate">
                    {ord.customerName || 'Guest'}
                  </p>
                  <span className="inline-block mt-2 text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300">
                    {ord.orderStatus}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* RIGHT COLUMN: READY FOR PICKUP */}
        <section className="p-6 sm:p-8 flex flex-col bg-emerald-950/20">
          <div className="flex items-center justify-between pb-4 border-b border-emerald-800/60">
            <h2 className="text-xl sm:text-2xl font-extrabold text-emerald-400 flex items-center gap-2.5 uppercase tracking-wide">
              <Bell className="w-6 h-6 animate-bounce" />
              <span>Ready for Pickup ({readyOrders.length})</span>
            </h2>
            <span className="text-xs text-emerald-300 font-semibold">
              Please collect at counter
            </span>
          </div>

          {readyOrders.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-16 text-slate-500">
              <CheckCircle2 className="w-12 h-12 mb-2 opacity-30" />
              <p className="text-base">Ready tokens will appear here</p>
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {readyOrders.map((ord) => (
                <div
                  key={ord._id}
                  className="bg-emerald-600 border-2 border-emerald-300 rounded-2xl p-6 text-center shadow-xl shadow-emerald-900/50"
                >
                  <p className="text-xs font-bold uppercase tracking-widest text-emerald-100">
                    Now Serving
                  </p>
                  <p className="text-5xl sm:text-6xl font-black text-white tracking-tight mt-1">
                    {ord.tokenNumber}
                  </p>
                  <p className="text-sm font-bold text-emerald-50 mt-2 truncate">
                    {ord.customerName || 'Guest'}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default StallDisplayBoardPage;