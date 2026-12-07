siimport React, { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';
import { fetchMarketSnapshot, getCachedMarketSnapshot } from '../services/marketService';

export const GlobalMarketTicker = () => {
  const initialMarket = getCachedMarketSnapshot();
  const [blink, setBlink] = useState(false);
  const [brent, setBrent] = useState(parseFloat(initialMarket.brent) || 92.85);
  const [wti, setWti] = useState(parseFloat(initialMarket.wti) || 84.25);

  const [brentTrend, setBrentTrend] = useState('up');
  const [wtiTrend, setWtiTrend] = useState('up');

  // Real-time BCV rates
  const [usdBcv, setUsdBcv] = useState(initialMarket.usdBcv || '...');
  const [eurBcv, setEurBcv] = useState(initialMarket.eurBcv || '...');

  // Fetch shared cached BCV and Oil rates on mount
  useEffect(() => {
    let active = true;
    fetchMarketSnapshot().then((snap) => {
      if (!active || !snap) return;
      if (snap.usdBcv) setUsdBcv(snap.usdBcv);
      if (snap.eurBcv) setEurBcv(snap.eurBcv);
      if (snap.brent) setBrent(parseFloat(snap.brent) || 92.85);
      if (snap.wti) setWti(parseFloat(snap.wti) || 84.25);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setBlink(true);
      setTimeout(() => setBlink(false), 800);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const TickerItems = () => (
    <div className="flex items-center gap-6 px-6 flex-shrink-0 whitespace-nowrap min-w-max">
      <div className="flex items-center gap-2 flex-shrink-0">
        <div className={`w-2 h-2 rounded-full ${blink ? 'bg-emerald-400 animate-ping' : 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]'}`} />
        <span className="font-heading font-black text-slate-300 tracking-wider">MERCADOS EN VIVO</span>
      </div>

      <div className="w-px h-4 bg-slate-700 flex-shrink-0" />

      <div className="flex items-center gap-2 flex-shrink-0">
        <span className="font-bold text-slate-400">BRENT (UK)</span>
        <span className={`font-mono font-black transition-colors ${blink ? (brentTrend === 'up' ? 'text-emerald-400' : 'text-rose-500') : 'text-white'}`}>${brent}</span>
        {brentTrend === 'up' ? (
          <TrendingUp className={`w-3 h-3 text-emerald-500 transition-all ${blink ? '-translate-y-0.5' : ''}`} />
        ) : (
          <TrendingDown className={`w-3 h-3 text-rose-500 transition-all ${blink ? 'translate-y-0.5' : ''}`} />
        )}
      </div>

      <div className="w-px h-4 bg-slate-700 flex-shrink-0" />

      <div className="flex items-center gap-2 flex-shrink-0">
        <span className="font-bold text-slate-400">WTI (USA)</span>
        <span className={`font-mono font-black transition-colors ${blink ? (wtiTrend === 'up' ? 'text-emerald-400' : 'text-rose-500') : 'text-white'}`}>${wti}</span>
        {wtiTrend === 'up' ? (
          <TrendingUp className={`w-3 h-3 text-emerald-500 transition-all ${blink ? '-translate-y-0.5' : ''}`} />
        ) : (
          <TrendingDown className={`w-3 h-3 text-rose-500 transition-all ${blink ? 'translate-y-0.5' : ''}`} />
        )}
      </div>

      <div className="w-px h-4 bg-slate-700 flex-shrink-0" />

      <div className="flex items-center gap-2 flex-shrink-0">
        <span className="font-bold text-slate-400">USD BCV</span>
        <span className="font-mono font-black text-white">Bs. {usdBcv}</span>
        <span className="text-[10px] text-emerald-400 bg-emerald-400/10 px-1 rounded border border-emerald-500/20">OFICIAL</span>
      </div>

      <div className="w-px h-4 bg-slate-700 flex-shrink-0" />

      <div className="flex items-center gap-2 flex-shrink-0">
        <span className="font-bold text-slate-400">EUR BCV</span>
        <span className="font-mono font-black text-white">Bs. {eurBcv}</span>
        <span className="text-[10px] text-emerald-400 bg-emerald-400/10 px-1 rounded border border-emerald-500/20">OFICIAL</span>
      </div>

      <div className="w-px h-4 bg-slate-700 flex-shrink-0" />

      <div className="flex items-center gap-2 flex-shrink-0">
        <span className="font-bold text-slate-400">CESTA OPEP</span>
        <span className="font-mono font-black text-white">$104.50</span>
      </div>

      <div className="w-px h-4 bg-slate-700 flex-shrink-0" />
    </div>
  );

  return (
    <div className="w-full bg-navy-950/95 backdrop-blur-md border-b border-white/10 text-xs py-1.5 shadow-lg overflow-hidden relative z-[60] flex items-center justify-between">
      {/* Subtle Glow */}
      <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/5 via-transparent to-emerald-500/5 pointer-events-none" />

      <style>
        {`
          @keyframes wallstreet-scroll {
            0% { transform: translateX(0); }
            100% { transform: translateX(-50%); }
          }
          .ticker-track {
            display: flex;
            width: max-content;
            animation: wallstreet-scroll 35s linear infinite;
          }
          .ticker-track:hover {
            animation-play-state: paused;
          }
        `}
      </style>

      {/* Constrained Ticker Window */}
      <div className="overflow-hidden w-full relative">
        <div className="ticker-track">
          <TickerItems />
          <TickerItems />
          <TickerItems />
          <TickerItems />
        </div>
      </div>
    </div>
  );
};
