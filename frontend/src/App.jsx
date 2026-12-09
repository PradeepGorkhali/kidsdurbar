import { useEffect } from 'react';
import { BrowserRouter, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext.jsx';
import { StoreProvider } from './context/StoreContext.jsx';
import Header from './components/layout/Header.jsx';
import Footer from './components/layout/Footer.jsx';
import CartDrawer from './components/cart/CartDrawer.jsx';
import MobileInstallModal from './components/common/MobileInstallModal.jsx';
import AppRoutes from './routes/AppRoutes.jsx';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <AuthProvider>
        <StoreProvider>
          <div className="min-h-screen flex flex-col bg-[#FFFAF1] text-slate-900">
            <Header />
            <div className="flex-1">
              <AppRoutes />
            </div>
            <Footer />
            <CartDrawer />
            <MobileInstallModal />
            <Toaster position="bottom-right" />
          </div>
        </StoreProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
