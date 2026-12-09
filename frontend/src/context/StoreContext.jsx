import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import toast from 'react-hot-toast';
import api from '../services/api.js';
import { useAuth } from './AuthContext.jsx';

const StoreContext = createContext(null);

export function StoreProvider({ children }) {
  const { user } = useAuth();
  const shouldReduceMotion = useReducedMotion();
  const [settings, setSettings] = useState(null);
  const [paymentGateways, setPaymentGateways] = useState(null);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [banners, setBanners] = useState([]);
  const [testimonials, setTestimonials] = useState([]);
  const [heroTags, setHeroTags] = useState([]);
  const [allHeroTags, setAllHeroTags] = useState([]);
  const [courierPartners, setCourierPartners] = useState([]);
  const [allCourierPartners, setAllCourierPartners] = useState([]);
  const [supportContacts, setSupportContacts] = useState([]);
  const [shippingRates, setShippingRates] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const [cart, setCart] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('kd_frontend_cart') || '[]');
    } catch {
      return [];
    }
  });
  const [cartOpen, setCartOpen] = useState(false);
  const [cartFlight, setCartFlight] = useState(null);
  const [wishlist, setWishlist] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('kd_frontend_wishlist') || '[]');
    } catch {
      return [];
    }
  });
  const [installModalOpen, setInstallModalOpen] = useState(false);

  const loadStore = useCallback(async () => {
    setLoading(true);
    try {
      const [settingsRes, catRes, brandRes, bannerRes, testRes, shipRes, prodRes] = await Promise.all([
        api.get('/settings'),
        api.get('/categories'),
        api.get('/brands'),
        api.get('/banners'),
        api.get('/testimonials'),
        api.get('/shipping'),
        api.get('/products'),
      ]);
      setSettings(settingsRes.data.settings);
      setPaymentGateways(settingsRes.data.paymentGateways || null);
      setHeroTags(settingsRes.data.heroTags || []);
      setAllHeroTags(settingsRes.data.allHeroTags || settingsRes.data.heroTags || []);
      setCourierPartners(settingsRes.data.courierPartners || []);
      setAllCourierPartners(settingsRes.data.allCourierPartners || settingsRes.data.courierPartners || []);
      setSupportContacts(settingsRes.data.supportContacts || []);
      setCategories(catRes.data.categories || []);
      setBrands(brandRes.data.brands || []);
      setBanners(bannerRes.data.banners || []);
      setTestimonials(testRes.data.testimonials || []);
      setShippingRates(shipRes.data.rates || []);
      setProducts(prodRes.data.products || []);
    } catch {
      // Backend may still be booting or unconfigured in standalone preview
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStore();
  }, [loadStore]);

  useEffect(() => {
    localStorage.setItem('kd_frontend_cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem('kd_frontend_wishlist', JSON.stringify(wishlist));
  }, [wishlist]);

  const addToCart = (product, variant, quantity = 1, sourceElement = null) => {
    if (!variant || variant.stock <= 0) {
      toast.error('Selected variant is out of stock');
      return;
    }
    setCart((prev) => {
      const existing = prev.find((i) => i.variantId === variant._id);
      if (existing) {
        return prev.map((i) =>
          i.variantId === variant._id ? { ...i, quantity: Math.min(variant.stock, i.quantity + quantity) } : i
        );
      }
      return [
        ...prev,
        {
          productId: product._id,
          variantId: variant._id,
          name: product.name,
          slug: product.slug,
          sku: variant.sku,
          size: variant.size,
          color: variant.color,
          image: variant.image?.url || product.images?.[0]?.url || '',
          unitPrice: variant.price,
          quantity: Math.min(variant.stock, quantity),
          maxStock: variant.stock,
        },
      ];
    });
    const target = document.querySelector('[data-cart-target]');
    const imageUrl = sourceElement?.currentSrc || sourceElement?.src || variant.image?.url || product.images?.[0]?.url;
    if (sourceElement && target && imageUrl && !shouldReduceMotion) {
      const sourceRect = sourceElement.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();
      if (sourceRect.width > 0 && sourceRect.height > 0) {
        const endX = targetRect.left + targetRect.width / 2 - 13;
        const endY = targetRect.top + targetRect.height / 2 - 13;
        setCartFlight({
          id: `${Date.now()}-${Math.random()}`,
          imageUrl,
          startX: sourceRect.left,
          startY: sourceRect.top,
          startWidth: sourceRect.width,
          startHeight: sourceRect.height,
          midX: (sourceRect.left + endX) / 2,
          midY: Math.min(sourceRect.top, endY) - Math.max(50, Math.min(sourceRect.height, 120)),
          endX,
          endY,
        });
      } else {
        setCartOpen(true);
      }
    } else {
      setCartOpen(true);
    }
    toast.success(`Added ${product.name} to bag`);
  };

  const updateCartQty = (variantId, quantity) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((i) => i.variantId !== variantId));
      return;
    }
    setCart((prev) =>
      prev.map((i) => (i.variantId === variantId ? { ...i, quantity: Math.min(i.maxStock, quantity) } : i))
    );
  };

  const removeFromCart = (variantId) => {
    setCart((prev) => prev.filter((i) => i.variantId !== variantId));
  };

  const clearCart = () => setCart([]);

  const toggleWishlist = async (productId) => {
    setWishlist((prev) => {
      const exists = prev.includes(productId);
      toast(exists ? 'Removed from wishlist' : 'Saved to wishlist');
      return exists ? prev.filter((id) => id !== productId) : [...prev, productId];
    });
    if (user) {
      try {
        await api.post('/wishlist/toggle', { productId });
      } catch {
        // fallback local wishlist
      }
    }
  };

  return (
    <StoreContext.Provider
      value={{
        settings,
        paymentGateways,
        categories,
        brands,
        banners,
        testimonials,
        heroTags,
        allHeroTags,
        courierPartners,
        allCourierPartners,
        supportContacts,
        shippingRates,
        products,
        loading,
        cart,
        cartOpen,
        setCartOpen,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        wishlist,
        toggleWishlist,
        refreshStore: loadStore,
        installModalOpen,
        setInstallModalOpen,
      }}
    >
      {children}
      {cartFlight && (
        <motion.img
          key={cartFlight.id}
          src={cartFlight.imageUrl}
          alt=""
          aria-hidden="true"
          initial={{
            x: cartFlight.startX,
            y: cartFlight.startY,
            width: cartFlight.startWidth,
            height: cartFlight.startHeight,
            opacity: 1,
            scale: 1,
            rotate: 0,
          }}
          animate={{
            x: [cartFlight.startX, cartFlight.midX, cartFlight.endX],
            y: [cartFlight.startY, cartFlight.midY, cartFlight.endY],
            width: [cartFlight.startWidth, cartFlight.startWidth * 0.65, 26],
            height: [cartFlight.startHeight, cartFlight.startHeight * 0.65, 26],
            opacity: [1, 1, 0.8],
            scale: [1, 1.08, 0.7],
            rotate: [0, 12, 360],
          }}
          transition={{ duration: 0.72, ease: [0.22, 0.8, 0.35, 1] }}
          onAnimationComplete={() => {
            setCartFlight(null);
            setCartOpen(true);
          }}
          className="pointer-events-none fixed left-0 top-0 z-[60] rounded-xl border-2 border-white object-cover shadow-2xl"
        />
      )}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
