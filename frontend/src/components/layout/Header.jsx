import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ShoppingBag, Heart, Download, Menu, Search, X, UserRound } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useStore } from '../../context/StoreContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

export default function Header() {
  const { cart, setCartOpen, wishlist, categories, settings, setInstallModalOpen } = useStore();
  const { user, isAdmin, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [searchValue, setSearchValue] = useState('');

  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);

  useEffect(() => {
    setSearchValue(new URLSearchParams(location.search).get('q') || '');
  }, [location.search]);

  useEffect(() => {
    setProfileMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!profileMenuOpen) return;
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setProfileMenuOpen(false);
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [profileMenuOpen]);

  const links = [
    { label: 'Home', to: '/' },
    { label: 'Shop', to: '/shop' },
    ...[...categories]
      .filter((category) => category.showInMenu !== false)
      .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0))
      .map((category) => ({
        label: category.name,
        to: `/shop?category=${encodeURIComponent(category.slug)}`,
        categorySlug: category.slug,
      })),
    { label: 'About Us', to: '/about' },
    { label: 'Contact Us', to: '/contact' },
    { label: 'Track Order', to: '/track-order' },
    ...(isAdmin ? [{ label: 'Admin', to: '/admin' }] : []),
  ];

  const submitSearch = (event) => {
    event.preventDefault();
    navigate(`/shop?q=${encodeURIComponent(searchValue.trim())}`);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        <Link to="/" className="flex shrink-0 items-center gap-2 text-slate-900">
          <img
            src="/kids-durbar-logo.jpg"
            alt=""
            className="h-10 w-9 rounded-lg border border-amber-200 object-cover"
          />
          <span className="flex min-w-0 flex-col leading-none">
            <span className="font-display text-lg font-extrabold tracking-tight whitespace-nowrap">
              {settings?.storeName || 'Kids Durbar'}
            </span>
            <span className="mt-1 hidden text-[9px] font-bold uppercase tracking-[0.12em] text-amber-700 sm:block">
              A Little Kingdom of Happiness
            </span>
          </span>
        </Link>

        <nav className="hidden md:flex min-w-0 flex-1 items-center gap-4 overflow-x-auto text-sm font-medium text-slate-600">
          {links.map((item) => {
            const active = item.categorySlug
              ? location.pathname === '/shop' && new URLSearchParams(location.search).get('category') === item.categorySlug
              : location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`whitespace-nowrap shrink-0 hover:text-slate-900 ${
                  active ? 'text-emerald-900 font-semibold' : ''
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <form onSubmit={submitSearch} role="search" className="hidden md:flex w-32 lg:w-36 xl:w-48 shrink-0">
          <label className="relative w-full">
            <span className="sr-only">Search products</span>
            <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchValue}
              onChange={(event) => setSearchValue(event.target.value)}
              placeholder="Search products"
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-8 pr-2 text-xs outline-none focus:border-emerald-800"
            />
          </label>
        </form>

        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={() => setInstallModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Install App</span>
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setProfileMenuOpen((open) => !open)}
              aria-label={user ? `Account menu for ${user.name}` : 'Open account menu'}
              aria-haspopup="menu"
              aria-expanded={profileMenuOpen}
              className="inline-flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            >
              {user?.photoURL ? (
                <img src={user.photoURL} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
              ) : (
                <UserRound className="h-5 w-5" />
              )}
            </button>
            {profileMenuOpen && (
              <div role="menu" className="absolute right-0 top-full z-50 mt-2 w-48 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
                {user ? (
                  <>
                    <p className="truncate px-3 py-2 text-xs font-semibold text-slate-500">{user.name}</p>
                    <Link
                      to="/account"
                      role="menuitem"
                      onClick={() => setProfileMenuOpen(false)}
                      className="block rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                      My Account
                    </Link>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={async () => {
                        await logout();
                        setProfileMenuOpen(false);
                      }}
                      className="w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Sign Out
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      to="/login"
                      role="menuitem"
                      onClick={() => setProfileMenuOpen(false)}
                      className="block rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Sign In
                    </Link>
                    <Link
                      to="/register"
                      role="menuitem"
                      onClick={() => setProfileMenuOpen(false)}
                      className="block rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Create Account
                    </Link>
                  </>
                )}
              </div>
            )}
          </div>

          <Link to="/wishlist" aria-label="Wishlist" className="hidden sm:inline-flex items-center p-2 text-slate-700 hover:bg-slate-100 rounded-lg">
            <Heart className="h-5 w-5" />
            {wishlist.length > 0 && <span className="ml-1 text-xs font-semibold tabular-nums">{wishlist.length}</span>}
          </Link>

          <button
            data-cart-target
            onClick={() => setCartOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="tabular-nums">Bag ({cartCount})</span>
          </button>

          <button onClick={() => setMobileOpen((v) => !v)} className="md:hidden p-2 text-slate-700">
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 flex flex-col gap-2">
          <form onSubmit={submitSearch} role="search" className="mb-1 flex gap-2">
            <label className="relative min-w-0 flex-1">
              <span className="sr-only">Search products</span>
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchValue}
                onChange={(event) => setSearchValue(event.target.value)}
                placeholder="Search products"
                className="w-full rounded-lg border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-emerald-800"
              />
            </label>
            <button type="submit" className="rounded-lg bg-emerald-900 px-4 text-xs font-semibold text-white">Search</button>
          </form>
          {links.map((item) => (
            <Link key={item.to} to={item.to} onClick={() => setMobileOpen(false)} className="py-1.5 text-sm font-medium text-slate-700">
              {item.label}
            </Link>
          ))}
        </div>
      )}
    </header>
  );
}
