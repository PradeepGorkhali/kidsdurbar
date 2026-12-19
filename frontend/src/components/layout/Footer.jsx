import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Phone, Truck } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api.js';
import { useStore } from '../../context/StoreContext.jsx';
import { requestPwaInstall } from '../../utils/pwaInstall.js';

export default function Footer({ pwaInstall }) {
  const { settings, categories, courierPartners, supportContacts } = useStore();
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
    <footer className="mt-16 border-t-4 border-[#f49ab7] bg-[#f7fbfc] text-slate-600">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <img
              src="/kids-durbar-logo.jpg"
              alt=""
              className="h-16 w-12 rounded-lg border border-amber-200/50 object-cover"
            />
            <div>
              <h3 className="font-display text-lg font-bold text-[#22305c]">{settings?.storeName || 'Kids Durbar'}</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                {settings?.tagline || 'Heirloom Comfort for Little Royals'}.
              </p>
            </div>
          </div>
          <button
            onClick={() => requestPwaInstall(pwaInstall)}
            className="text-xs font-semibold text-[#148da3] underline"
          >
            Install Kids Durbar App
          </button>
        </div>

        <div className="space-y-2 text-sm">
          <h4 className="font-extrabold text-[#22305c]">Shop</h4>
          <ul className="space-y-1.5 text-slate-500 text-xs">
            <li><Link to="/shop" className="hover:text-[#148da3]">All Products</Link></li>
            {categories.map((category) => (
              <li key={category._id}>
                <Link to={`/shop?category=${encodeURIComponent(category.slug)}`} className="hover:text-[#148da3]">{category.name}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-2 text-sm">
          <h4 className="font-extrabold text-[#22305c]">Customer Care</h4>
          <ul className="space-y-1.5 text-slate-500 text-xs">
            <li><Link to="/track-order" className="hover:text-[#148da3]">Track Order</Link></li>
            <li><Link to="/wishlist" className="hover:text-[#148da3]">Wishlist</Link></li>
            <li><Link to="/cart" className="hover:text-[#148da3]">Shopping Bag</Link></li>
            <li><Link to="/about" className="hover:text-[#148da3]">About Us</Link></li>
            <li><Link to="/contact" className="hover:text-[#148da3]">Contact Us</Link></li>
          </ul>
        </div>

        <form onSubmit={handleSubscribe} className="min-w-0 space-y-2">
          <h4 className="text-sm font-extrabold text-[#22305c]">Newsletter</h4>
          <div className="flex gap-2">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="parent@email.com"
              className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700"
            />
            <button type="submit" className="rounded-lg bg-[#19a8c0] px-3 py-2 text-xs font-bold text-white hover:bg-[#148da3]">
              Join
            </button>
          </div>
        </form>
      </div>

      {courierPartners.length > 0 && (
        <div className="border-t border-[#dce9ec] bg-[#edf7f8]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#22305c]">
              Official Courier Partners
            </span>
            <div className="flex flex-wrap items-center gap-3">
              {courierPartners.map((courier) => (
                <div
                  key={courier.id}
                  className="inline-flex items-center gap-2.5 rounded-lg border border-[#dce9ec] bg-white px-3 py-2"
                >
                  {courier.logo ? (
                    <img
                      src={courier.logo}
                      alt={`${courier.name} logo`}
                      referrerPolicy="no-referrer"
                      className="h-7 w-auto max-w-[96px] rounded bg-white px-1.5 py-0.5 object-contain"
                    />
                  ) : (
                    <span className="h-7 w-7 rounded border border-[#bfe3e9] bg-[#e7f7f9] text-[#148da3] flex items-center justify-center shrink-0">
                      <Truck className="h-3.5 w-3.5" />
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#22305c] whitespace-nowrap">{courier.name}</p>
                    {courier.tagline && <p className="text-[11px] text-slate-500 whitespace-nowrap">{courier.tagline}</p>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="border-t border-[#dce9ec]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p>&copy; {new Date().getFullYear()} {settings?.storeName || 'Kids Durbar'}. All rights reserved.</p>
          {supportContacts.length > 0 && (
            <div className="flex flex-wrap items-center justify-center gap-5">
              {supportContacts.map((sc) =>
                sc.type === 'email' ? (
                  <a key={sc.id} href={`mailto:${sc.value}`} className="inline-flex items-center gap-1.5 hover:text-[#148da3]">
                    <Mail className="h-3.5 w-3.5 text-[#ed7199]" />
                    <span>{sc.value}</span>
                  </a>
                ) : (
                  <a key={sc.id} href={`tel:${sc.value.replace(/\s+/g, '')}`} className="inline-flex items-center gap-1.5 hover:text-[#148da3]">
                    <Phone className="h-3.5 w-3.5 text-[#ed7199]" />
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
