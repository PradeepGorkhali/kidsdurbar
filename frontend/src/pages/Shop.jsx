import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { useStore } from '../context/StoreContext.jsx';
import ProductCard from '../components/products/ProductCard.jsx';

export default function Shop() {
  const { products, categories } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [sort, setSort] = useState('featured');
  const category = searchParams.get('category') || 'all';
  const subcategory = searchParams.get('subcategory') || '';

  useEffect(() => {
    setQuery(searchParams.get('q') || '');
  }, [searchParams]);

  const filtered = products
    .filter((p) => {
      if (category !== 'all' && p.category?.slug !== category) return false;
      if (subcategory && p.subcategorySlug !== subcategory) return false;
      if (query) {
        const search = query.toLowerCase().trim();
        const matches = [
          p.name,
          p.category?.name,
          p.brand?.name,
          p.shortDescription,
          p.description,
        ].some((value) => value?.toLowerCase().includes(search));
        if (!matches) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (sort === 'price-asc') return a.basePrice - b.basePrice;
      if (sort === 'price-desc') return b.basePrice - a.basePrice;
      return 0;
    });

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">Shop Catalog</h1>
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:gap-3">
          <div className="relative flex-1 sm:flex-none">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search products..."
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm sm:w-auto"
            />
          </div>
          <select value={sort} onChange={(e) => setSort(e.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm sm:w-auto">
            <option value="featured">Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        <button
          onClick={() => setSearchParams({})}
          className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold ${category === 'all' ? 'bg-emerald-900 text-white' : 'bg-white border border-slate-200'}`}
        >
          All
        </button>
        {categories.map((c) => (
          <button
            key={c._id}
            onClick={() => setSearchParams({ category: c.slug })}
            className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold ${category === c.slug ? 'bg-emerald-900 text-white' : 'bg-white border border-slate-200'}`}
          >
            {c.name}
          </button>
        ))}
      </div>
      {category !== 'all' && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button
            onClick={() => setSearchParams({ category })}
            className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ${!subcategory ? 'bg-[#19a8c0] text-white' : 'border border-slate-200 bg-white'}`}
          >
            All {categories.find((item) => item.slug === category)?.name || 'Products'}
          </button>
          {[...(categories.find((item) => item.slug === category)?.subcategories || [])]
            .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0))
            .map((item) => (
              <button
                key={item.slug}
                onClick={() => setSearchParams({ category, subcategory: item.slug })}
                className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ${subcategory === item.slug ? 'bg-[#19a8c0] text-white' : 'border border-slate-200 bg-white'}`}
              >
                {item.name}
              </button>
            ))}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((p) => <ProductCard key={p._id} product={p} />)}
      </div>
    </main>
  );
}
