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

  return (
    <article className="group flex flex-col bg-white rounded-xl border border-slate-200 overflow-hidden hover:-translate-y-0.5 hover:shadow-md transition-all">
      <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
        <Link to={`/product/${product.slug}`} className="block h-full w-full">
          {imgUrl ? (
            <img ref={productImageRef} src={imgUrl} alt={product.name} className="h-full w-full object-cover group-hover:scale-[1.03] transition-transform" />
          ) : (
            <div className="h-full w-full flex items-center justify-center text-xs text-slate-400">{product.name}</div>
          )}
        </Link>
        <button
          onClick={() => toggleWishlist(product._id)}
          aria-label="Wishlist"
          className="absolute top-3 right-3 rounded-lg bg-white/90 p-2 text-slate-700 shadow-xs"
        >
          <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-emerald-900 text-emerald-900' : ''}`} />
        </button>
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="truncate">{product.brand?.name || 'Durbar Atelier'} · {product.category?.name || 'Kids'}</span>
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
          <span className="text-sm font-bold tabular-nums text-slate-900">{formatCurrency(product.basePrice)}</span>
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
