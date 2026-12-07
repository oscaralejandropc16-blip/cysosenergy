/**
 * Client-side image optimization helper for Supabase Storage Free Plan.
 * Resizes oversized photos and converts raster images (JPEG/PNG/WebP) to compressed WebP
 * using an offscreen Canvas while preserving alpha transparency for logos.
 */

const OPTIMIZABLE_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);

const loadImageFromFile = (file) =>
  new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(objectUrl);
      reject(err);
    };
    img.src = objectUrl;
  });

export const optimizeImageForWeb = async (
  file,
  { maxWidth = 1920, maxHeight = 1440, quality = 0.82 } = {}
) => {
  if (!file || !OPTIMIZABLE_TYPES.has(file.type)) {
    return {
      file,
      originalSize: file?.size || 0,
      optimizedSize: file?.size || 0,
      savedPercent: 0,
      wasCompressed: false
    };
  }

  try {
    const img = await loadImageFromFile(file);
    const { naturalWidth: width, naturalHeight: height } = img;

    if (!width || !height) {
      return {
        file,
        originalSize: file.size,
        optimizedSize: file.size,
        savedPercent: 0,
        wasCompressed: false
      };
    }

    const scale = Math.min(1, maxWidth / width, maxHeight / height);
    const targetWidth = Math.max(1, Math.round(width * scale));
    const targetHeight = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return {
        file,
        originalSize: file.size,
        optimizedSize: file.size,
        savedPercent: 0,
        wasCompressed: false
      };
    }

    ctx.clearRect(0, 0, targetWidth, targetHeight);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', quality));
    if (!blob || blob.size >= file.size) {
      return {
        file,
        originalSize: file.size,
        optimizedSize: file.size,
        savedPercent: 0,
        wasCompressed: false
      };
    }

    const baseName = file.name.replace(/\.[^/.]+$/, '');
    const optimizedFile = new File([blob], `${baseName}.webp`, {
      type: 'image/webp',
      lastModified: Date.now()
    });

    const savedPercent = Math.max(0, Math.round(((file.size - optimizedFile.size) / file.size) * 100));

    return {
      file: optimizedFile,
      originalSize: file.size,
      optimizedSize: optimizedFile.size,
      savedPercent,
      wasCompressed: true
    };
  } catch (err) {
    console.warn('No se pudo comprimir la imagen, usando archivo original:', err);
    return {
      file,
      originalSize: file.size,
      optimizedSize: file.size,
      savedPercent: 0,
      wasCompressed: false
    };
  }
};
