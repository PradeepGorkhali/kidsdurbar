import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  FileText,
  Package,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Star,
  Tag,
  Truck,
  Wallet,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useStore } from '../context/StoreContext.jsx';
import ProductCard from '../components/products/ProductCard.jsx';
import heroImg from '../assets/images/hero_kids_durbar_1796704499000.jpg';

function renderHeroTagIcon(icon) {
  switch (icon) {
    case 'shield':
      return ShieldCheck;
    case 'file':
      return FileText;
    case 'refresh':
      return RefreshCw;
    case 'tag':
      return Tag;
    case 'star':
      return Star;
    case 'wallet':
      return Wallet;
    case 'package':
      return Package;
    case 'truck':
    default:
      return Truck;
  }
}

export default function Home() {
  const { banners, categories, products, testimonials, heroTags, loading } = useStore();
  const [activeCategory, setActiveCategory] = useState('all');
  const [heroIdx, setHeroIdx] = useState(0);
  const [reviewIdx, setReviewIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  const banner = banners[heroIdx] || banners[0] || {
    title: 'Tailored Organic Cotton & Heirloom Play',
    subtitle: 'Breathable natural fibers and Montessori beechwood toys for ages 1 to 12.',
    ctaLabel: 'Explore Collection',
    ctaLink: '/shop',
    image: { url: heroImg },
  };

  const newArrivals = products.filter((p) => p.isNewArrival).slice(0, 6);
  const featuredProducts = products.filter((p) => p.isFeatured);
  const filtered =
    activeCategory === 'all'
      ? (featuredProducts.length ? featuredProducts : products).slice(0, 6)
      : products.filter((p) => p.category?.slug === activeCategory).slice(0, 6);

  useEffect(() => {
    if (testimonials.length <= 1 || paused) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => setReviewIdx((i) => (i + 1) % testimonials.length), 5500);
    return () => clearInterval(t);
  }, [testimonials.length, paused]);

  const visibleReviews =
    testimonials.length <= 3
      ? testimonials
      : [0, 1, 2].map((offset) => testimonials[(reviewIdx + offset) % testimonials.length]);

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-12 sm:space-y-14">
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="grid grid-cols-1 lg:grid-cols-12 rounded-2xl overflow-hidden border border-slate-200 bg-white items-stretch"
      >
        <div className="lg:col-span-5 p-6 sm:p-10 flex flex-col justify-between gap-6 order-2 lg:order-1">
          <div className="space-y-4">
            <p className="text-xs font-medium text-emerald-900">Kids Durbar · New Season Edit</p>
            <h1 className="font-display text-2xl sm:text-4xl font-bold text-slate-900 leading-tight [text-wrap:balance]">
              {banner.title}
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">{banner.subtitle}</p>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              to={banner.ctaLink || '/shop'}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-900 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-800"
            >
              <span>{banner.ctaLabel || 'Explore Collection'}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            {banners.length > 1 && (
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setHeroIdx((i) => (i - 1 + banners.length) % banners.length)}
                  aria-label="Previous hero slide"
                  className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setHeroIdx((i) => (i + 1) % banners.length)}
                  aria-label="Next hero slide"
                  className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </div>
        <div className="lg:col-span-7 min-h-[240px] sm:min-h-[340px] bg-slate-100 order-1 lg:order-2">
          <img src={banner.image?.url || heroImg} alt={banner.title} className="h-full w-full object-cover" />
        </div>
      </motion.section>

      {heroTags.length > 0 && (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 border-y border-slate-200 py-5">
          {heroTags.map((tag) => {
            const Icon = renderHeroTagIcon(tag.icon);
            return (
              <div key={tag.id} className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-emerald-50 border border-emerald-100 text-emerald-900 flex items-center justify-center shrink-0">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 truncate">{tag.title}</p>
                  <p className="text-[11px] text-slate-500 truncate">{tag.subtitle}</p>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {newArrivals.length > 0 && (
        <section className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-900">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Just Landed</span>
              </p>
              <h2 className="font-display text-2xl font-bold text-slate-900 mt-0.5">New Arrivals</h2>
            </div>
            <Link to="/shop" className="text-xs font-semibold text-emerald-900 hover:underline inline-flex items-center gap-1">
              <span>Shop New Arrivals</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {newArrivals.map((p) => <ProductCard key={p._id} product={p} />)}
          </div>
        </section>
      )}

      <section className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-display text-2xl font-bold text-slate-900">Featured Products</h2>
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              onClick={() => setActiveCategory('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${activeCategory === 'all' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200'}`}
            >
              All
            </button>
            {categories.map((c) => (
              <button
                key={c._id}
                onClick={() => setActiveCategory(c.slug)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${activeCategory === c.slug ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200'}`}
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => <div key={n} className="h-72 rounded-xl bg-slate-200 animate-pulse" />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Connect MongoDB and seed the database (`npm run seed` in backend) to load live catalog products.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((p) => <ProductCard key={p._id} product={p} />)}
          </div>
        )}
      </section>

      {testimonials.length > 0 && (
        <section
          className="space-y-6"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold text-slate-900">Trusted by Parents Across India</h2>
              <p className="mt-1 text-sm text-slate-600">Verified feedback on fabric softness, sizing, and delivery.</p>
            </div>
            {testimonials.length > 1 && (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setReviewIdx((i) => (i - 1 + testimonials.length) % testimonials.length)}
                  aria-label="Previous review"
                  className="rounded-lg border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-50"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setReviewIdx((i) => (i + 1) % testimonials.length)}
                  aria-label="Next review"
                  className="rounded-lg border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-50"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {visibleReviews.map((t, idx) => (
              <blockquote key={`${t._id}-${idx}`} className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-center gap-1 text-amber-500">
                    {Array.from({ length: t.rating || 5 }).map((_, i) => (
                      <Star key={i} className="h-3.5 w-3.5 fill-current" />
                    ))}
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">&ldquo;{t.quote}&rdquo;</p>
                </div>
                <footer className="pt-3 border-t border-slate-100 text-xs">
                  <span className="font-semibold text-slate-900 block">{t.name}</span>
                  <span className="text-slate-500">{t.role ? `${t.role} · ` : ''}{t.city}</span>
                </footer>
              </blockquote>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
