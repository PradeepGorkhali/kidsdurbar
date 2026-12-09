import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Phone, Truck } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api.js';
import { useStore } from '../../context/StoreContext.jsx';

export default function Footer() {
  const { settings, categories, courierPartners, supportContacts, setInstallModalOpen } = useStore();
  const [email, setEmail] = useState('');

  const handleSubscribe = async (e) => {
    e.preventDefault();
    try {
      await api.post('/settings/newsletter', { email });
      toast.success('Subscribed to Kids Durbar updates');
      setEmail('');
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <footer className="bg-slate-900 text-slate-300 border-t border-slate-800 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <img
              src="/kids-durbar-logo.jpg"
              alt=""
              className="h-16 w-12 rounded-lg border border-amber-200/50 object-cover"
            />
            <div>
              <h3 className="font-display text-lg font-bold text-white">{settings?.storeName || 'Kids Durbar'}</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                {settings?.tagline || 'Heirloom Comfort for Little Royals'}.
              </p>
            </div>
          </div>
          <button onClick={() => setInstallModalOpen(true)} className="text-xs font-semibold text-amber-400 underline">
            Download Android APK &amp; Mobile App
          </button>
        </div>

        <div className="space-y-2 text-sm">
          <h4 className="font-semibold text-white">Shop</h4>
          <ul className="space-y-1.5 text-slate-400 text-xs">
            <li><Link to="/shop" className="hover:text-white">All Products</Link></li>
            {categories.map((category) => (
              <li key={category._id}>
                <Link to={`/shop?category=${encodeURIComponent(category.slug)}`} className="hover:text-white">{category.name}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-2 text-sm">
          <h4 className="font-semibold text-white">Customer Care</h4>
          <ul className="space-y-1.5 text-slate-400 text-xs">
            <li><Link to="/track-order" className="hover:text-white">Track Order</Link></li>
            <li><Link to="/wishlist" className="hover:text-white">Wishlist</Link></li>
            <li><Link to="/cart" className="hover:text-white">Shopping Bag</Link></li>
            <li><Link to="/about" className="hover:text-white">About Us</Link></li>
            <li><Link to="/contact" className="hover:text-white">Contact Us</Link></li>
          </ul>
        </div>

        <form onSubmit={handleSubscribe} className="space-y-2">
          <h4 className="text-sm font-semibold text-white">Newsletter</h4>
          <div className="flex gap-2">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="parent@email.com"
              className="flex-1 rounded-lg bg-slate-800 border border-slate-700 px-3 py-2 text-xs text-white"
            />
            <button type="submit" className="rounded-lg bg-emerald-800 px-3 py-2 text-xs font-semibold text-white">
              Join
            </button>
          </div>
        </form>
      </div>

      {courierPartners.length > 0 && (
        <div className="border-t border-slate-800/80 bg-slate-950/35">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Official Courier Partners
            </span>
            <div className="flex flex-wrap items-center gap-3">
              {courierPartners.map((courier) => (
                <div
                  key={courier.id}
                  className="inline-flex items-center gap-2.5 rounded-lg border border-slate-800 bg-slate-900/90 px-3 py-2"
                >
                  {courier.logo ? (
                    <img
                      src={courier.logo}
                      alt={`${courier.name} logo`}
                      referrerPolicy="no-referrer"
                      className="h-7 w-auto max-w-[96px] rounded bg-white px-1.5 py-0.5 object-contain"
                    />
                  ) : (
                    <span className="h-7 w-7 rounded bg-emerald-900/80 border border-emerald-800 text-emerald-300 flex items-center justify-center shrink-0">
                      <Truck className="h-3.5 w-3.5" />
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white whitespace-nowrap">{courier.name}</p>
                    {courier.tagline && <p className="text-[11px] text-slate-400 whitespace-nowrap">{courier.tagline}</p>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <p>&copy; {new Date().getFullYear()} {settings?.storeName || 'Kids Durbar'}. All rights reserved.</p>
          {supportContacts.length > 0 && (
            <div className="flex flex-wrap items-center justify-center gap-5">
              {supportContacts.map((sc) =>
                sc.type === 'email' ? (
                  <a key={sc.id} href={`mailto:${sc.value}`} className="inline-flex items-center gap-1.5 hover:text-white">
                    <Mail className="h-3.5 w-3.5 text-emerald-400" />
                    <span>{sc.value}</span>
                  </a>
                ) : (
                  <a key={sc.id} href={`tel:${sc.value.replace(/\s+/g, '')}`} className="inline-flex items-center gap-1.5 hover:text-white">
                    <Phone className="h-3.5 w-3.5 text-emerald-400" />
                    <span>{sc.value}</span>
                  </a>
                )
              )}
            </div>
          )}
        </div>
      </div>
    </footer>
  );
}
