import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Heart, PackageCheck, RotateCcw, ShieldCheck, Sparkles, Star, Truck } from 'lucide-react';
import { motion } from 'framer-motion';
import { useStore } from '../context/StoreContext.jsx';
import ProductCard from '../components/products/ProductCard.jsx';

const categoryImages = [
  '/demo-content/products/product_linen_kurta_set_1796704502261.jpg',
  '/demo-content/products/product_denim_dungaree_1796704504014.jpg',
  '/demo-content/products/product_knit_cardigan_dress_1796704501484.jpg',
  '/demo-content/products/product_wooden_castle_toys_1796704501430.jpg',
  '/demo-content/products/product_explorer_backpack_1796704500901.jpg',
];

export default function Home() {
  const { banners, categories, products, testimonials, heroTags, loading } = useStore();
  const [heroIdx, setHeroIdx] = useState(0);
  const [reviewIdx, setReviewIdx] = useState(0);

  useEffect(() => {
    if (banners.length <= 1) return;
    const timer = setInterval(() => setHeroIdx((i) => (i + 1) % banners.length), 6500);
    return () => clearInterval(timer);
  }, [banners.length]);

  const banner = banners.length ? banners[heroIdx % banners.length] : null;

  const displayCategories = categories
    .filter((category) => category.showInMenu !== false)
    .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0))
    .slice(0, 9);
  const featured = products.filter((p) => p.isFeatured).slice(0, 5);
  const arrivals = products.filter((p) => p.isNewArrival).slice(0, 5);
  const bestSellers = products.filter((p) => p.isBestSeller).slice(0, 5);
  const dealProducts = (featured.length ? featured : products).slice(0, 5);

  return (
    <main className="min-h-screen bg-[#f7f8fb] pb-14">
      {loading ? (
        <section className="bg-white">
          <div className="mx-auto max-w-[1380px] px-3 py-3 sm:px-5">
            <div role="status" aria-label="Loading homepage banner" className="h-48 animate-pulse rounded-lg bg-slate-100 sm:h-64 lg:h-[390px]" />
          </div>
        </section>
      ) : banner ? (
        <section className="bg-white">
          <div className="mx-auto max-w-[1380px] px-3 py-3 sm:px-5">
            <motion.div
              key={banner._id || banner.title}
              initial={{ opacity: 0.7 }}
              animate={{ opacity: 1 }}
              className="relative overflow-hidden rounded-lg bg-[#dff4f7]"
            >
              <div className="grid grid-cols-1 lg:min-h-[390px] lg:grid-cols-[44%_56%]">
                <div className="order-2 z-10 flex flex-col items-start justify-center bg-[#dff4f7] px-5 py-7 sm:px-8 sm:py-9 lg:order-1 lg:px-10 lg:py-12 xl:px-14">
                  <p className="mb-2 flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#ec789e] sm:text-xs sm:tracking-[0.18em]">
                    <Sparkles className="h-4 w-4" /> Kids Durbar Edit
                  </p>
                  <h1 className="max-w-md break-words font-display text-2xl font-extrabold leading-tight text-[#22305c] sm:text-3xl lg:text-[38px] lg:leading-[1.12]">
                    {banner.title}
                  </h1>
                  <p className="mt-3 max-w-md text-sm leading-6 text-slate-600 sm:text-base">{banner.subtitle}</p>
                  <Link
                    to={banner.ctaLink || '/shop'}
                    className="mt-5 inline-flex min-h-11 max-w-full items-center justify-center rounded-md bg-[#ed7199] px-6 py-3 text-center text-sm font-extrabold text-white shadow-[0_8px_20px_rgba(237,113,153,.22)] hover:bg-[#dd6088] sm:mt-6 sm:px-7"
                  >
                    {banner.ctaLabel || 'Shop Now'}
                  </Link>
                </div>
                {banner.image?.url && (
                  <img
                    src={banner.image.url}
                    alt={banner.title}
                    className="order-1 h-48 w-full object-cover object-center sm:h-64 lg:order-2 lg:h-full lg:min-h-[390px]"
                  />
                )}
              </div>
              {banners.length > 1 && (
                <>
                  <button onClick={() => setHeroIdx((i) => (i - 1 + banners.length) % banners.length)} aria-label="Previous banner" className="absolute left-2 top-24 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-slate-700 shadow sm:left-3 sm:top-28 lg:top-1/2">
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button onClick={() => setHeroIdx((i) => (i + 1) % banners.length)} aria-label="Next banner" className="absolute right-2 top-24 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-slate-700 shadow sm:right-3 sm:top-28 lg:top-1/2">
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              )}
            </motion.div>
          </div>
        </section>
      ) : null}

      <section className="mx-auto max-w-[1380px] px-3 py-8 sm:px-5">
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
          {displayCategories.slice(0, 6).map((category, index) => (
            <Link key={category._id} to={`/shop?category=${encodeURIComponent(category.slug)}`} className="group text-center">
              <div className="mx-auto aspect-square w-full max-w-[150px] overflow-hidden rounded-full border-4 border-white bg-[#edf4f5] shadow-[0_4px_16px_rgba(42,62,78,.10)] transition group-hover:-translate-y-1 group-hover:shadow-lg">
                <img src={category.image?.url || categoryImages[index % categoryImages.length]} alt={category.name} className="h-full w-full object-cover" />
              </div>
              <p className="mt-3 line-clamp-2 text-xs font-extrabold text-slate-700 sm:text-sm">{category.name}</p>
            </Link>
          ))}
        </div>
      </section>

      {dealProducts.length > 0 && (
        <section className="mx-auto max-w-[1380px] px-3 pb-10 sm:px-5">
          <div className="mb-5 flex items-end justify-between">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#ef789d]">Today's Top Picks</p>
              <h2 className="mt-1 font-display text-2xl font-extrabold text-[#222c50] md:text-3xl">Bestsellers parents love</h2>
            </div>
            <Link to="/shop" className="hidden rounded-md border border-slate-300 bg-white px-5 py-2 text-xs font-bold text-slate-700 hover:border-[#19a8c0] sm:block">View All</Link>
          </div>
          {loading ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">{[1,2,3,4,5].map((n) => <div key={n} className="h-72 animate-pulse rounded-lg bg-slate-200" />)}</div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {dealProducts.map((product) => <ProductCard key={product._id} product={product} />)}
            </div>
          )}
        </section>
      )}

      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto grid max-w-[1380px] grid-cols-2 px-3 py-5 md:grid-cols-4 md:px-5">
          {[
            [Truck, 'Free Delivery', 'Above NPR 1,499'],
            [ShieldCheck, 'Safe Payments', 'Secure checkout'],
            [RotateCcw, 'Easy Returns', 'Simple exchange'],
            [PackageCheck, 'COD Available', 'At your doorstep'],
          ].map(([Icon, title, subtitle]) => (
            <div key={title} className="flex items-center justify-center gap-3 border-slate-200 px-2 py-3 md:border-r md:last:border-r-0">
              <Icon className="h-7 w-7 text-[#19a8c0]" />
              <div><p className="text-xs font-extrabold text-slate-800 sm:text-sm">{title}</p><p className="mt-0.5 text-[10px] text-slate-500 sm:text-xs">{subtitle}</p></div>
            </div>
          ))}
        </div>
      </section>

      {arrivals.length > 0 && (
        <section className="mx-auto max-w-[1380px] px-3 py-10 sm:px-5">
          <div className="mb-5 flex items-end justify-between">
            <div><p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#19a8c0]">Fresh Arrivals</p><h2 className="mt-1 font-display text-2xl font-extrabold text-[#222c50] md:text-3xl">New styles just landed</h2></div>
            <Link to="/shop" className="text-xs font-bold text-[#19a8c0]">View All →</Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {arrivals.map((product) => <ProductCard key={product._id} product={product} />)}
          </div>
        </section>
      )}

      {testimonials.length > 0 && (
        <section className="mx-auto max-w-[1380px] px-3 pb-4 sm:px-5">
          <div className="mb-5 text-center"><p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#ef789d]">Parent Approved</p><h2 className="mt-1 font-display text-2xl font-extrabold text-[#222c50] md:text-3xl">Loved by little families</h2></div>
          <div className="grid gap-4 md:grid-cols-3">
            {[0,1,2].map((offset) => {
              const item = testimonials[(reviewIdx + offset) % testimonials.length];
              return item ? (
                <blockquote key={`${item._id}-${offset}`} className="rounded-lg border border-slate-200 bg-white p-6 text-center">
                  <div className="mb-3 flex justify-center text-amber-400">{Array.from({length: item.rating || 5}).map((_, i) => <Star key={i} className="h-4 w-4 fill-current" />)}</div>
                  <p className="text-sm leading-6 text-slate-600">“{item.quote}”</p>
                  <footer className="mt-4 text-xs font-bold text-slate-800">{item.name}<span className="ml-1 font-normal text-slate-500">· {item.city}</span></footer>
                </blockquote>
              ) : null;
            })}
          </div>
        </section>
      )}
    </main>
  );
}
