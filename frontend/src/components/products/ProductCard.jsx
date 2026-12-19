import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, Star } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { formatCurrency } from '../../utils/formatCurrency.js';

export default function ProductCard({ product }) {
  const { addToCart, wishlist, toggleWishlist } = useStore();
  const productImageRef = useRef(null);
  const isWishlisted = wishlist.includes(product._id);
  const firstVariant = product.variants?.find((variant) => variant.stock > 0);
  const imgUrl = product.images?.[0]?.url || '';
  const reviewCount = Number(product.reviewCount || 0);
  const compareAtPrice = Number(product.compareAtPrice || 0);
  const discount = compareAtPrice > product.basePrice
    ? Math.round((1 - product.basePrice / compareAtPrice) * 100)
    : 0;

  return (
    <article className="group flex flex-col overflow-hidden rounded-lg border border-slate-200 bg-white transition-all hover:-translate-y-1 hover:border-slate-300 hover:shadow-[0_10px_28px_rgba(44,55,74,.12)]">
      <div className="relative aspect-[4/5] overflow-hidden bg-[#f7f7f7]">
        <Link to={`/product/${product.slug}`} className="block h-full w-full">
          {imgUrl ? (
            <img ref={productImageRef} src={imgUrl} alt={product.name} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
          ) : (
            <div className="h-full w-full flex items-center justify-center text-xs text-slate-400">{product.name}</div>
          )}
        </Link>
        {discount > 0 && (
          <span className="absolute left-2 top-2 rounded-sm bg-[#ed7199] px-2 py-1 text-[10px] font-extrabold text-white">
            {discount}% OFF
          </span>
        )}
        <button
          onClick={() => toggleWishlist(product._id)}
          aria-label="Wishlist"
          className="absolute right-2 top-2 rounded-full bg-white/95 p-2 text-slate-500 shadow-sm"
        >
          <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-emerald-900 text-emerald-900' : ''}`} />
        </button>
      </div>

      <div className="flex flex-1 flex-col justify-between gap-3 p-3 sm:p-4">
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[10px] text-slate-500 sm:text-xs">
            <span className="truncate uppercase tracking-wide">{product.brand?.name || 'Kids Durbar'}</span>
            {reviewCount > 0 && (
              <span className="inline-flex items-center gap-1 tabular-nums text-slate-700 font-medium">
                <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                {Number(product.averageRating || 0).toFixed(1)} ({reviewCount})
              </span>
            )}
          </div>
          <Link to={`/product/${product.slug}`} className="font-display text-base font-semibold text-slate-900 hover:text-emerald-900 line-clamp-1">
            {product.name}
          </Link>
          <p className="text-xs text-slate-500 line-clamp-2">{product.shortDescription}</p>
        </div>

        <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
          <span className="flex items-baseline gap-1.5 tabular-nums">
            <span className="text-sm font-extrabold text-slate-900">{formatCurrency(product.basePrice)}</span>
            {compareAtPrice > product.basePrice && (
              <span className="text-[11px] text-slate-400 line-through">{formatCurrency(compareAtPrice)}</span>
            )}
          </span>
          <button
            onClick={() => firstVariant && addToCart(product, firstVariant, 1, productImageRef.current)}
            disabled={!firstVariant || firstVariant.stock <= 0}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-900 disabled:opacity-40"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>Add</span>
          </button>
        </div>
      </div>
    </article>
  );
}
