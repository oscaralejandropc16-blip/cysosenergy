import { createClient } from '@supabase/supabase-js';
import { optimizeImageForWeb } from './imageOptimizer';

const supabaseUrl = 'https://rdfprgvlwemgoeqlmcna.supabase.co';
const supabaseAnonKey =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJkZnByZ3Zsd2VtZ29lcWxtY25hIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODcxNjkzNzYsImV4cCI6MjEwMjc0NTM3Nn0._nwB4fLRDM2PMwcQFvvbdi_HrOfErl4qzwHhUPLHjmc';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

const CMS_CACHE_KEY = 'cysos_cms_store_cache_v2';
const CMS_CACHE_TTL_MS = 5 * 60 * 1000;
const ANALYTICS_CACHE_KEY = 'cysos_cached_visit_stats_v1';
const MAX_VIDEO_BYTES = 45 * 1024 * 1024;
const MAX_IMAGE_RAW_BYTES = 20 * 1024 * 1024;

let inFlightCmsLoad = null;

export const invalidateCmsCache = () => {
  try {
    sessionStorage.removeItem(CMS_CACHE_KEY);
  } catch {
    // Ignore storage issues
  }
};

const readCmsCache = () => {
  try {
    const raw = sessionStorage.getItem(CMS_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.ts && Date.now() - parsed.ts < CMS_CACHE_TTL_MS && parsed.stateMap) {
      return parsed.stateMap;
    }
    return null;
  } catch {
    return null;
  }
};

const writeCmsCache = (stateMap) => {
  try {
    sessionStorage.setItem(CMS_CACHE_KEY, JSON.stringify({ ts: Date.now(), stateMap }));
  } catch {
    // Ignore quota issues
  }
};

export const cacheAnalyticsLocally = (stats) => {
  if (!stats) return;
  try {
    localStorage.setItem(ANALYTICS_CACHE_KEY, JSON.stringify(stats));
  } catch {
    // Ignore
  }
};

const readCachedAnalytics = () => {
  try {
    const raw = localStorage.getItem(ANALYTICS_CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

/**
 * Guarda o actualiza un estado en la base de datos de Supabase.
 */
export const saveToSupabase = async (key, data) => {
  try {
    const { error } = await supabase
      .from('cms_store')
      .upsert({ id: key, data, updated_at: new Date().toISOString() });

    if (error) {
      console.error('Error al guardar en Supabase:', error.message);
      return false;
    }

    const cached = readCmsCache();
    if (cached) {
      writeCmsCache({ ...cached, [key]: data });
    } else {
      invalidateCmsCache();
    }
    return true;
  } catch (err) {
    console.error('Error de conexión a Supabase:', err.message);
    return false;
  }
};

/**
 * Obtiene todos los estados guardados en la tabla cms_store con caché de sesión.
 */
export const loadAllFromSupabase = async ({ forceRefresh = false } = {}) => {
  if (!forceRefresh) {
    const cached = readCmsCache();
    if (cached) return cached;
  }

  if (inFlightCmsLoad) return inFlightCmsLoad;

  inFlightCmsLoad = (async () => {
    try {
      const { data, error } = await supabase
        .from('cms_store')
        .select('id, data');

      if (error) {
        console.error('Error al cargar desde Supabase:', error.message);
        return null;
      }

      const stateMap = {};
      if (data) {
        data.forEach((row) => {
          stateMap[row.id] = row.data;
        });
      }

      writeCmsCache(stateMap);
      if (stateMap['cysos_cms_analytics']) {
        cacheAnalyticsLocally(stateMap['cysos_cms_analytics']);
      }
      return stateMap;
    } catch (err) {
      console.error('Error de conexión a Supabase:', err.message);
      return null;
    } finally {
      inFlightCmsLoad = null;
    }
  })();

  return inFlightCmsLoad;
};

/**
 * STORAGE FUNCTIONS — Protege Supabase Free Plan con compresión WebP y caché de 1 año.
 */
export const uploadToSupabaseStorage = async (file) => {
  try {
    if (!file) {
      return { success: false, error: new Error('Archivo no válido.') };
    }

    const isVideo = file.type?.startsWith('video/');
    if (isVideo && file.size > MAX_VIDEO_BYTES) {
      return {
        success: false,
        error: new Error('El video supera los 45 MB permitidos para proteger el plan gratuito de Supabase.')
      };
    }

    if (!isVideo && file.size > MAX_IMAGE_RAW_BYTES) {
      return {
        success: false,
        error: new Error('La imagen supera los 20 MB permitidos.')
      };
    }

    let fileToUpload = file;
    let compressionStats = {
      originalSize: file.size,
      optimizedSize: file.size,
      savedPercent: 0,
      wasCompressed: false
    };

    if (!isVideo) {
      const optimized = await optimizeImageForWeb(file);
      fileToUpload = optimized.file;
      compressionStats = optimized;
    }

    const fileExt = fileToUpload.name.split('.').pop()?.toLowerCase() || 'bin';
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 10)}.${fileExt}`;
    const filePath = `${fileName}`;

    const { error } = await supabase.storage
      .from('media')
      .upload(filePath, fileToUpload, {
        cacheControl: '31536000',
        contentType: fileToUpload.type || undefined,
        upsert: false
      });

    if (error) throw error;

    const {
      data: { publicUrl }
    } = supabase.storage.from('media').getPublicUrl(filePath);

    return {
      success: true,
      url: publicUrl,
      name: fileToUpload.name,
      path: filePath,
      ...compressionStats
    };
  } catch (error) {
    console.error('Error uploading to Supabase Storage:', error);
    return { success: false, error };
  }
};

export const deleteFromSupabaseStorage = async (pathOrUrl) => {
  try {
    let path = pathOrUrl;
    if (pathOrUrl.includes('supabase.co')) {
      const parts = pathOrUrl.split('/media/');
      if (parts.length > 1) {
        path = decodeURIComponent(parts[1]);
      }
    }

    const { error } = await supabase.storage.from('media').remove([path]);

    if (error) throw error;
    return { success: true };
  } catch (error) {
    console.error('Error deleting from Supabase Storage:', error);
    return { success: false, error };
  }
};

export const listSupabaseStorage = async () => {
  try {
    const { data, error } = await supabase.storage.from('media').list('', {
      limit: 100,
      sortBy: { column: 'created_at', order: 'desc' }
    });

    if (error) throw error;

    return (data || [])
      .filter((file) => file.name !== '.emptyFolderPlaceholder')
      .map((file) => {
        const {
          data: { publicUrl }
        } = supabase.storage.from('media').getPublicUrl(file.name);

        const isVideo =
          file.metadata?.mimetype?.includes('video') || file.name.match(/\.(mp4|webm|ogg)$/i);

        return {
          id: file.id || file.name,
          name: file.name,
          type: isVideo ? 'video' : 'image',
          url: publicUrl,
          path: file.name,
          size: file.metadata?.size || 0,
          date: file.created_at
            ? new Date(file.created_at).toISOString().slice(0, 10)
            : new Date().toISOString().slice(0, 10),
          tag: 'Supabase Storage'
        };
      });
  } catch (error) {
    console.error('Error listing Supabase Storage:', error);
    return [];
  }
};

/**
 * Registra una visita evitando peticiones innecesarias cuando la sesión sigue vigente (< 24h).
 */
export const recordVisitInSupabase = async (isNewSession = true, isUniqueUser = false, seedStats = null) => {
  const todayStr = new Date().toISOString().split('T')[0];
  const DEFAULT_ANALYTICS = {
    totalVisits: 1,
    uniqueVisitors: 1,
    todayVisits: 1,
    lastDate: todayStr,
    history: [{ date: todayStr, visits: 1 }],
    devices: { mobile: 50, desktop: 50 }
  };

  if (!isNewSession) {
    const localStats = seedStats || readCachedAnalytics();
    if (localStats) return { ...DEFAULT_ANALYTICS, ...localStats };
  }

  try {
    let baseStats = seedStats;
    if (!baseStats) {
      const { data } = await supabase
        .from('cms_store')
        .select('data')
        .eq('id', 'cysos_cms_analytics')
        .single();
      baseStats = data?.data || null;
    }

    const current = baseStats ? { ...DEFAULT_ANALYTICS, ...baseStats } : DEFAULT_ANALYTICS;

    let todayVisits = current.todayVisits || 0;
    if (current.lastDate !== todayStr) {
      if (current.lastDate && todayVisits > 0) {
        current.history = [...(current.history || []).slice(-6), { date: current.lastDate, visits: todayVisits }];
      }
      todayVisits = 0;
    }

    if (isNewSession) {
      current.totalVisits = (Number(current.totalVisits) || 0) + 1;
      todayVisits += 1;
      if (isUniqueUser) {
        current.uniqueVisitors = (Number(current.uniqueVisitors) || 0) + 1;
      }
    }

    current.todayVisits = todayVisits;
    current.lastDate = todayStr;
    current.updated_at = new Date().toISOString();

    if (isNewSession) {
      await supabase
        .from('cms_store')
        .upsert({ id: 'cysos_cms_analytics', data: current, updated_at: new Date().toISOString() });
    }

    cacheAnalyticsLocally(current);
    return current;
  } catch (err) {
    console.error('Error registrando visita en Supabase:', err);
    return seedStats || readCachedAnalytics() || DEFAULT_ANALYTICS;
  }
};

export const saveAnalyticsToSupabase = async (analyticsData) => {
  try {
    const { error } = await supabase
      .from('cms_store')
      .upsert({ id: 'cysos_cms_analytics', data: analyticsData, updated_at: new Date().toISOString() });
    if (!error) {
      cacheAnalyticsLocally(analyticsData);
      const cached = readCmsCache();
      if (cached) {
        writeCmsCache({ ...cached, cysos_cms_analytics: analyticsData });
      }
    }
    return !error;
  } catch (err) {
    console.error('Error guardando analítica en Supabase:', err);
    return false;
  }
};
