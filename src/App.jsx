import React, { useState, useEffect, Suspense, lazy } from 'react';
import { CmsProvider, useCms } from './context/CmsContext';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { PartnersCarousel } from './components/PartnersCarousel';
import { MissionVision } from './components/MissionVision';
import { Services } from './components/Services';
import { VenezuelaMap } from './components/VenezuelaMap';
import { HSECommitment } from './components/HSECommitment';
import { NewsSection } from './components/NewsSection';
import { ContactForm } from './components/ContactForm';
import { ScrollToTop } from './components/ScrollToTop';
import { Footer } from './components/Footer';
import { FloatingOperationsWidget } from './components/FloatingOperationsWidget';
import { DossierModal } from './components/DossierModal';
import { RecentOperations } from './components/RecentOperations';
import { GlobalMarketTicker } from './components/GlobalMarketTicker';

// Lazy-loaded heavy secondary routes to dramatically accelerate initial mobile/field load
const AdminDashboardPage = lazy(() => import('./components/AdminDashboardPage'));
const PressRoomPage = lazy(() => import('./components/PressRoomPage'));
const ArticleDetailPage = lazy(() => import('./components/ArticleDetailPage'));
const SimulatorPage = lazy(() => import('./components/SimulatorPage'));

const RouteFallback = () => (
  <div className="min-h-screen bg-navy-950 text-slate-200 flex flex-col items-center justify-center gap-4 p-6">
    <div className="w-10 h-10 rounded-full border-2 border-flame-500/30 border-t-flame-500 animate-spin" />
    <span className="text-xs font-heading font-bold uppercase tracking-widest text-slate-400">
      Cargando módulo CYSOS ENERGY...
    </span>
  </div>
);

const ScrollProgressBar = () => {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const updateProgress = () => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        setProgress(0);
        return;
      }
      setProgress(Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)));
    };

    updateProgress();
    window.addEventListener('scroll', updateProgress, { passive: true });
    return () => window.removeEventListener('scroll', updateProgress);
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 h-[2.5px] z-[80] pointer-events-none bg-transparent print:hidden"
    >
      <div
        className="h-full bg-gradient-to-r from-flame-500 via-amber-400 to-sky-400 transition-[width] duration-75 shadow-[0_0_10px_rgba(249,115,22,0.75)]"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
};

// Secret paths for high security
const isSecretAdminRoute = () => {
  const hash = window.location.hash.toLowerCase();
  const path = window.location.pathname.toLowerCase();
  const search = window.location.search.toLowerCase();
  return (
    hash === '#acceso-corporativo-cysos-2026' || 
    path.includes('/acceso-corporativo-cysos-2026') ||
    search.includes('acceso-corporativo-cysos-2026')
  );
};

const isPressRoomRoute = () => {
  const hash = window.location.hash.toLowerCase();
  const path = window.location.pathname.toLowerCase();
  return (
    hash === '#sala-de-prensa-completa' || 
    path.includes('/sala-de-prensa')
  );
};

const isSimulatorRoute = () => {
  const hash = window.location.hash.toLowerCase();
  const path = window.location.pathname.toLowerCase();
  return (
    hash === '#simulador-eor' || 
    hash === '#simulador' || 
    hash === '#calculadora' ||
    path.includes('/simulador-eor')
  );
};

const getArticleIdFromUrl = () => {
  const hash = window.location.hash;
  if (hash.startsWith('#noticia/')) {
    return hash.replace('#noticia/', '');
  }
  if (hash.startsWith('#articulo/')) {
    return hash.replace('#articulo/', '');
  }
  const path = window.location.pathname;
  const pathMatch = path.match(/\/noticia\/([^/]+)/i);
  if (pathMatch && pathMatch[1]) {
    return decodeURIComponent(pathMatch[1]);
  }
  return null;
};

function MainAppContent() {
  const { isAdminOpen, setIsAdminOpen, news = [] } = useCms();
  const [currentArticleId, setCurrentArticleId] = useState(() => getArticleIdFromUrl());
  const [currentRoute, setCurrentRoute] = useState(() => {
    if (isSecretAdminRoute()) return 'admin';
    if (isSimulatorRoute()) return 'simulador';
    const artId = getArticleIdFromUrl();
    if (artId) return 'articulo';
    if (isPressRoomRoute()) return 'sala-de-prensa';
    return 'home';
  });
  const [isDossierOpen, setIsDossierOpen] = useState(false);

  // Dynamic SEO page titles & descriptions per active route/article
  useEffect(() => {
    const metaDesc = document.querySelector('meta[name="description"]');
    if (currentRoute === 'simulador') {
      document.title = 'Simulador Reológico EOR | CYSOS ENERGY, C.A.';
      if (metaDesc) metaDesc.setAttribute('content', 'Calculadora de reducción de viscosidad, ahorro de diluyente y deshidratación para crudos pesados y extrapesados en Venezuela.');
    } else if (currentRoute === 'sala-de-prensa') {
      document.title = 'Sala de Prensa Petrolera | CYSOS ENERGY, C.A.';
      if (metaDesc) metaDesc.setAttribute('content', 'Monitoreo actualizado sobre la Faja del Orinoco, PDVSA, Chevron, OPEP+ y mercados globales de crudo Brent y WTI.');
    } else if (currentRoute === 'articulo') {
      const found = news.find((n) => n.id === currentArticleId);
      document.title = found ? `${found.title} | CYSOS ENERGY` : 'Reporte Energético | CYSOS ENERGY, C.A.';
      if (metaDesc && found?.summary) metaDesc.setAttribute('content', found.summary);
    } else if (currentRoute === 'admin') {
      document.title = 'Panel Ejecutivo CMS | CYSOS ENERGY, C.A.';
    } else {
      document.title = 'CYSOS ENERGY, C.A. | Servicios Petroleros, Química EOR e Ingeniería IPC';
      if (metaDesc) metaDesc.setAttribute('content', 'Líder en química de producción EOR, reducción de viscosidad de crudos pesados, logística e izamiento con grúas de 110T, intervención de pozos y procura petrolera internacional en Venezuela. Homologación PDVSA y normas ISO 9001.');
    }
  }, [currentRoute, currentArticleId, news]);

  useEffect(() => {
    const handleUrlCheck = () => {
      const artId = getArticleIdFromUrl();
      if (isSecretAdminRoute()) {
        setCurrentRoute('admin');
        setIsAdminOpen(true);
      } else if (isSimulatorRoute()) {
        setCurrentRoute('simulador');
      } else if (artId) {
        setCurrentArticleId(artId);
        setCurrentRoute('articulo');
      } else if (isPressRoomRoute()) {
        setCurrentRoute('sala-de-prensa');
      } else {
        setCurrentRoute('home');
      }
    };

    window.addEventListener('hashchange', handleUrlCheck);
    window.addEventListener('popstate', handleUrlCheck);
    return () => {
      window.removeEventListener('hashchange', handleUrlCheck);
      window.removeEventListener('popstate', handleUrlCheck);
    };
  }, [setIsAdminOpen]);

  // When isAdminOpen changes to true via shortcut, switch to admin route
  useEffect(() => {
    if (isAdminOpen) {
      setCurrentRoute('admin');
    }
  }, [isAdminOpen]);

  const handleReturnToWeb = () => {
    if (window.location.pathname.includes('/acceso-corporativo-cysos-2026')) {
      window.history.pushState({}, '', '/');
    }
    window.location.hash = '';
    setCurrentRoute('home');
    setIsAdminOpen(false);
  };

  const handleOpenArticle = (id) => {
    window.location.hash = `#noticia/${id}`;
    setCurrentArticleId(id);
    setCurrentRoute('articulo');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenPressRoom = () => {
    window.location.hash = '#sala-de-prensa-completa';
    setCurrentRoute('sala-de-prensa');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleReturnFromPressRoom = () => {
    window.location.hash = '#sala-de-prensa';
    setCurrentRoute('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleReturnToHome = () => {
    if (window.location.pathname !== '/') {
      window.history.pushState({}, '', '/');
    }
    window.location.hash = '';
    setCurrentRoute('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenQuoteFromSimulator = () => {
    if (window.location.pathname !== '/') {
      window.history.pushState({}, '', '/');
    }
    setCurrentRoute('home');
    window.location.hash = '#formulario-cotizacion';
    setTimeout(() => {
      const targetEl = document.getElementById('formulario-cotizacion') || document.getElementById('contacto');
      if (targetEl) targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 150);
  };

  if (currentRoute === 'admin') {
    return (
      <Suspense fallback={<RouteFallback />}>
        <AdminDashboardPage onReturnToWeb={handleReturnToWeb} />
      </Suspense>
    );
  }

  if (currentRoute === 'simulador') {
    return (
      <Suspense fallback={<RouteFallback />}>
        <SimulatorPage
          onReturnToHome={handleReturnToHome}
          onOpenDossier={() => setIsDossierOpen(true)}
          onRequestQuote={handleOpenQuoteFromSimulator}
        />
        <DossierModal isOpen={isDossierOpen} onClose={() => setIsDossierOpen(false)} />
      </Suspense>
    );
  }

  if (currentRoute === 'articulo') {
    return (
      <Suspense fallback={<RouteFallback />}>
        <ScrollProgressBar />
        <ArticleDetailPage
          articleId={currentArticleId}
          onReturnToPressRoom={handleOpenPressRoom}
          onReturnToHome={handleReturnToHome}
          onOpenArticle={handleOpenArticle}
          onOpenDossier={() => setIsDossierOpen(true)}
        />
        <DossierModal isOpen={isDossierOpen} onClose={() => setIsDossierOpen(false)} />
        <ScrollToTop />
      </Suspense>
    );
  }

  if (currentRoute === 'sala-de-prensa') {
    return (
      <Suspense fallback={<RouteFallback />}>
        <ScrollProgressBar />
        <PressRoomPage
          onReturnToHome={handleReturnFromPressRoom}
          onOpenArticle={handleOpenArticle}
          onOpenDossier={() => setIsDossierOpen(true)}
        />
        <DossierModal isOpen={isDossierOpen} onClose={() => setIsDossierOpen(false)} />
        <ScrollToTop />
      </Suspense>
    );
  }

  return (
    <>
      <ScrollProgressBar />
      <header className="absolute top-0 left-0 right-0 w-full z-[60]">
        <GlobalMarketTicker />
      </header>
      <header className="absolute top-[36px] left-0 right-0 w-full z-50 pointer-events-none">
        <Navbar onOpenDossier={() => setIsDossierOpen(true)} />
      </header>
      <div className="min-h-screen bg-navy-950 text-slate-100 font-sans selection:bg-flame-500 selection:text-white pt-[36px]">
        <main>
          <Hero onOpenDossier={() => setIsDossierOpen(true)} />
          <PartnersCarousel />
          <RecentOperations onOpenDossier={() => setIsDossierOpen(true)} />
          <Services />
          <MissionVision />
          <VenezuelaMap />
          <HSECommitment />
          <NewsSection
            onOpenFullPressRoom={handleOpenPressRoom}
            onOpenArticle={handleOpenArticle}
          />
          <ContactForm />
        </main>
        <Footer />
        <ScrollToTop />
        <FloatingOperationsWidget />
        <DossierModal isOpen={isDossierOpen} onClose={() => setIsDossierOpen(false)} />
      </div>
    </>
  );
}

export function App() {
  return (
    <CmsProvider>
      <MainAppContent />
    </CmsProvider>
  );
}

export default App;
