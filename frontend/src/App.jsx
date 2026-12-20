import { useEffect } from 'react';
import { BrowserRouter, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext.jsx';
import { StoreProvider } from './context/StoreContext.jsx';
import Header from './components/layout/Header.jsx';
import Footer from './components/layout/Footer.jsx';
import CartDrawer from './components/cart/CartDrawer.jsx';
import AppRoutes from './routes/AppRoutes.jsx';
import { usePWAInstall } from './hooks/usePWAInstall.js';
import { useStore } from './context/StoreContext.jsx';
import { useAuth } from './context/AuthContext.jsx';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
  }, [pathname]);
  return null;
}

function AppShell({ pwaInstall }) {
  const { pathname } = useLocation();
  const isAdminPortal = pathname.startsWith('/admin');
  const { settings } = useStore();
  const { isAdmin, loadingAuth } = useAuth();

  if (!isAdminPortal && !isAdmin && !loadingAuth && settings?.underConstructionEnabled) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#FFFAF1] px-6 text-center text-slate-900">
        <p className="max-w-3xl text-lg font-semibold leading-relaxed sm:text-2xl">
          {settings.underConstructionMessage?.trim() || "We're making a few improvements. Please check back soon."}
        </p>
      </main>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFAF1] text-slate-900">
      {!isAdminPortal && <Header />}
      <div className="flex-1">
        <AppRoutes />
      </div>
      {!isAdminPortal && <Footer pwaInstall={pwaInstall} />}
      {!isAdminPortal && <CartDrawer />}
      <Toaster position="bottom-right" />
    </div>
  );
}

export default function App() {
  const pwaInstall = usePWAInstall();

  return (
    <BrowserRouter>
      <ScrollToTop />
      <AuthProvider>
        <StoreProvider>
          <AppShell pwaInstall={pwaInstall} />
        </StoreProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
