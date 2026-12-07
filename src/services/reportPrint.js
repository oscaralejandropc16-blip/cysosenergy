/**
 * Triggers clean browser PDF printing for off-screen portal report sheets
 * without hiding them via the legacy @media print layout rules.
 */
export const triggerPortalPdfPrint = (onDone) => {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  document.body.classList.add('cysos-print-active');
  let cleaned = false;

  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    document.body.classList.remove('cysos-print-active');
    window.removeEventListener('afterprint', cleanup);
    if (onDone) onDone();
  };

  window.addEventListener('afterprint', cleanup);
  window.setTimeout(() => {
    window.print();
    window.setTimeout(cleanup, 1200);
  }, 60);
};
