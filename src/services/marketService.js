/**
 * Shared Market Snapshot Service
 * Deduplicates and caches live BCV & Petroleum reference prices in sessionStorage (10 min TTL)
 * so GlobalMarketTicker, NewsSection, and PressRoomPage share one network cycle.
 */

const MARKET_CACHE_KEY = 'cysos_market_snapshot_v1';
const MARKET_TTL_MS = 10 * 60 * 1000;
const API_NINJAS_KEY = 'zEpNoe8ZEVv9s7vkWZsHZiuC2a83Mt8wH4MeEcyl';

const DEFAULT_SNAPSHOT = {
  usdBcv: '854,46',
  eurBcv: '974,06',
  brent: '92.85',
  wti: '84.25',
  merey: '84.70',
  opep: '92.10',
  fetchedAt: 0
};

let inFlightPromise = null;

export const getCachedMarketSnapshot = () => {
  try {
    const raw = sessionStorage.getItem(MARKET_CACHE_KEY);
    if (!raw) return DEFAULT_SNAPSHOT;
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_SNAPSHOT, ...parsed };
  } catch {
    return DEFAULT_SNAPSHOT;
  }
};

export const fetchMarketSnapshot = async ({ force = false } = {}) => {
  try {
    if (!force) {
      const raw = sessionStorage.getItem(MARKET_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.fetchedAt && Date.now() - parsed.fetchedAt < MARKET_TTL_MS) {
          return { ...DEFAULT_SNAPSHOT, ...parsed };
        }
      }
    }
  } catch {
    // Ignore storage issues
  }

  if (inFlightPromise) return inFlightPromise;

  inFlightPromise = (async () => {
    const next = { ...getCachedMarketSnapshot() };

    const [usdRes, eurRes, brentRes, wtiRes] = await Promise.allSettled([
      fetch('https://ve.dolarapi.com/v1/dolares/oficial'),
      fetch('https://ve.dolarapi.com/v1/euros/oficial'),
      fetch('https://api.api-ninjas.com/v1/commodityprice?name=brent_crude_oil', {
        headers: { 'X-Api-Key': API_NINJAS_KEY }
      }),
      fetch('https://api.api-ninjas.com/v1/commodityprice?name=wti_crude_oil', {
        headers: { 'X-Api-Key': API_NINJAS_KEY }
      })
    ]);

    try {
      if (usdRes.status === 'fulfilled' && usdRes.value.ok) {
        const usdData = await usdRes.value.json();
        if (typeof usdData?.promedio === 'number') {
          next.usdBcv = usdData.promedio.toFixed(2).replace('.', ',');
        }
      }
    } catch {
      // Keep fallback
    }

    try {
      if (eurRes.status === 'fulfilled' && eurRes.value.ok) {
        const eurData = await eurRes.value.json();
        if (typeof eurData?.promedio === 'number') {
          next.eurBcv = eurData.promedio.toFixed(2).replace('.', ',');
        }
      }
    } catch {
      // Keep fallback
    }

    try {
      if (brentRes.status === 'fulfilled' && brentRes.value.ok) {
        const brentData = await brentRes.value.json();
        if (typeof brentData?.price === 'number') {
          next.brent = brentData.price.toFixed(2);
        }
      }
    } catch {
      // Keep fallback
    }

    try {
      if (wtiRes.status === 'fulfilled' && wtiRes.value.ok) {
        const wtiData = await wtiRes.value.json();
        if (typeof wtiData?.price === 'number') {
          next.wti = wtiData.price.toFixed(2);
        }
      }
    } catch {
      // Keep fallback
    }

    next.fetchedAt = Date.now();
    try {
      sessionStorage.setItem(MARKET_CACHE_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota issues
    }

    return next;
  })();

  try {
    return await inFlightPromise;
  } finally {
    inFlightPromise = null;
  }
};
