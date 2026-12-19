import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ShoppingBag, Heart, Menu, Search, X, UserRound } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useStore } from '../../context/StoreContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import NotificationBell from '../common/NotificationBell.jsx';

export default function Header() {
  const { cart, setCartOpen, wishlist, categories, settings } = useStore();
  const { user, isAdmin, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [searchValue, setSearchValue] = useState('');
  const [megaOpen, setMegaOpen] = useState(false);
  const [megaCategory, setMegaCategory] = useState('');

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
    <header className="sticky top-0 z-40 bg-white shadow-[0_2px_12px_rgba(24,35,50,.08)]">
      <div className="hidden border-b border-slate-100 bg-[#fffdf8] md:block">
        <div className="mx-auto flex h-8 max-w-[1380px] items-center justify-end gap-5 px-5 text-[11px] font-semibold text-slate-500">
          <Link to="/track-order" className="hover:text-[#1d9db4]">Track Order</Link>
          <Link to="/contact" className="hover:text-[#1d9db4]">Contact Us</Link>
        </div>
      </div>
      <div className="mx-auto flex h-[72px] max-w-[1380px] items-center gap-3 px-4 sm:px-5 lg:gap-6">
        <Link to="/" className="flex shrink-0 items-center gap-2 text-slate-900">
          <img
            src="/kids-durbar-logo.jpg"
            alt=""
            className="h-11 w-11 rounded-full border-2 border-[#f59fbc] object-cover"
          />
          <span className="hidden min-w-0 flex-col leading-none sm:flex">
            <span className="whitespace-nowrap font-display text-xl font-extrabold tracking-tight text-[#202b52]">
              {settings?.storeName || 'Kids Durbar'}
            </span>
            <span className="mt-1 text-[8px] font-bold uppercase tracking-[0.16em] text-[#f07da5]">little joys, big smiles</span>
          </span>
        </Link>

        <form onSubmit={submitSearch} role="search" className="mx-auto hidden w-full max-w-[520px] flex-1 md:flex">
          <label className="relative w-full">
            <span className="sr-only">Search products</span>
            <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchValue}
              onChange={(event) => setSearchValue(event.target.value)}
              placeholder="Search for clothes, toys, footwear & more"
              className="h-11 w-full rounded-l-md border border-slate-200 bg-[#fafafa] py-2 pl-10 pr-3 text-sm outline-none focus:border-[#19a8c0]"
            />
          </label>
          <button type="submit" aria-label="Search" className="h-11 w-12 rounded-r-md bg-[#19a8c0] text-white hover:bg-[#118fa5]">
            <Search className="mx-auto h-5 w-5" />
          </button>
        </form>

        <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
          <NotificationBell />
          <div className="relative">
            <button
              type="button"
              onClick={() => setProfileMenuOpen((open) => !open)}
              aria-label={user ? `Account menu for ${user.name}` : 'Open account menu'}
              aria-haspopup="menu"
              aria-expanded={profileMenuOpen}
              className="inline-flex h-10 w-10 items-center justify-center overflow-hidden text-slate-700 hover:text-[#19a8c0]"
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

          <Link to="/wishlist" aria-label="Wishlist" className="hidden items-center p-2 text-slate-700 hover:text-[#e55c92] sm:inline-flex">
            <Heart className="h-5 w-5" />
            {wishlist.length > 0 && <span className="ml-1 text-xs font-semibold tabular-nums">{wishlist.length}</span>}
          </Link>

          <button
            data-cart-target
            onClick={() => setCartOpen(true)}
            aria-label={`Shopping bag, ${cartCount} items`}
            className="relative inline-flex h-10 w-10 shrink-0 items-center justify-center p-0 text-slate-800 hover:text-[#19a8c0]"
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#f49ab7] px-1 text-[9px] text-white">
              {cartCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="rounded-lg p-1.5 text-slate-700 hover:bg-slate-100 lg:hidden sm:p-2"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      <nav className="hidden border-t border-slate-100 lg:block">
        <div
          className="relative"
          onMouseLeave={() => setMegaOpen(false)}
        >
          <div className="mx-auto flex min-h-11 max-w-[1380px] flex-wrap items-center gap-x-1 gap-y-1 px-5 py-1 text-[13px] font-bold text-slate-700">
            <button
              type="button"
              onMouseEnter={() => { setMegaCategory(categories[0]?.slug || 'all'); setMegaOpen(true); }}
              onClick={() => { setMegaCategory(categories[0]?.slug || 'all'); setMegaOpen((open) => !open); }}
              className={`h-10 shrink-0 px-3 border-b-2 ${megaOpen ? 'border-[#19a8c0] bg-[#eefbfc] text-[#148da3]' : 'border-transparent'} hover:bg-[#eefbfc] hover:text-[#148da3]`}
            >
              ALL CATEGORIES
            </button>
            {[...categories].sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)).filter((category) => category.showInMenu !== false).map((category) => (
              <button
                key={category._id}
                type="button"
                onMouseEnter={() => { setMegaCategory(category.slug); setMegaOpen(true); }}
                onClick={() => setMegaOpen((open) => !open)}
                className={`h-10 shrink-0 border-b-2 px-2.5 ${megaOpen && megaCategory === category.slug ? 'border-[#19a8c0] text-[#148da3]' : 'border-transparent'} hover:border-[#19a8c0] hover:text-[#148da3]`}
              >
                {category.name.toUpperCase()}
              </button>
            ))}
            <Link to="/shop" className="ml-auto flex h-10 shrink-0 items-center border-b-2 border-transparent px-2 text-[#ec6f9d] hover:border-[#ec6f9d]">BEST OFFERS</Link>
          </div>

          {megaOpen && (
            <div className="absolute left-1/2 z-50 mt-0 w-full max-w-[1380px] -translate-x-1/2 border border-slate-200 bg-white shadow-[0_18px_40px_rgba(35,48,75,.16)]">
              <div className="grid grid-cols-[190px_1fr]">
                <aside className="border-r border-slate-200 bg-[#fffdf9] py-2">
                  {[...categories].sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)).filter((category) => category.showInMenu !== false).map((category) => (
                    <button
                      key={category._id}
                      type="button"
                      onMouseEnter={() => setMegaCategory(category.slug)}
                      onClick={() => setMegaCategory(category.slug)}
                      className={`block w-full px-5 py-2 text-left text-xs font-semibold ${
                        megaCategory === category.slug
                          ? 'border-l-2 border-[#19a8c0] bg-white text-[#148da3]'
                          : 'text-slate-600 hover:bg-white hover:text-[#148da3]'
                      }`}
                    >
                      {category.name}
                    </button>
                  ))}
                </aside>

                <div className="grid grid-cols-3 gap-6 px-8 py-5">
                  {(() => {
                    const activeCategory = categories.find((category) => category.slug === megaCategory) || categories[0];
                    const subcategories = activeCategory?.subcategories || [];
                    return (
                      <div className="col-span-3">
                        <h3 className="mb-4 text-xs font-extrabold uppercase tracking-[0.04em] text-slate-800">
                          Shop {activeCategory?.name || 'Products'}
                        </h3>
                        {subcategories.length > 0 ? (
                          <ul className="grid grid-cols-3 gap-x-8 gap-y-3">
                            {[...subcategories].sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)).map((subcategory) => (
                              <li key={subcategory.slug}>
                                <Link
                                  to={`/shop?category=${encodeURIComponent(activeCategory.slug)}&subcategory=${encodeURIComponent(subcategory.slug)}`}
                                  onClick={() => setMegaOpen(false)}
                                  className="text-xs text-slate-600 hover:text-[#148da3] hover:underline"
                                >
                                  {subcategory.name}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <Link to={`/shop?category=${encodeURIComponent(activeCategory?.slug || 'all')}`} className="text-xs text-slate-600 hover:text-[#148da3] hover:underline">
                            View all {activeCategory?.name || 'products'}
                          </Link>
                        )}
                      </div>
                    );
                  })()}
                </div>

              </div>
            </div>
          )}
        </div>
      </nav>

      {mobileOpen && (
        <div className="flex flex-col gap-2 border-t border-slate-200 bg-white px-4 py-3 lg:hidden">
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
          <Link to="/wishlist" onClick={() => setMobileOpen(false)} className="py-1.5 text-sm font-medium text-slate-700">
            Wishlist
          </Link>
        </div>
      )}
    </header>
  );
}
