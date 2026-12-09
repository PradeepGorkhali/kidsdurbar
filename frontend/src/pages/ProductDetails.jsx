import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ShoppingBag, Heart, Star } from 'lucide-react';
import api from '../services/api.js';
import { useStore } from '../context/StoreContext.jsx';
import { formatCurrency } from '../utils/formatCurrency.js';

export default function ProductDetails() {
  const { slug } = useParams();
  const { addToCart, toggleWishlist, wishlist } = useStore();
  const shouldReduceMotion = useReducedMotion();
  const mainImageRef = useRef(null);
  const [product, setProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [reviewForm, setReviewForm] = useState({ authorName: '', rating: 0, title: '', comment: '' });
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    api.get(`/products/${slug}`).then(({ data }) => {
      setProduct(data.product);
      setReviews(data.reviews || []);
      setSelectedVariant(data.product?.variants?.[0] || null);
      setActiveImageIdx(0);
    }).catch(() => {});
  }, [slug]);

  if (!product) return <div className="max-w-5xl mx-auto p-12 text-center text-sm text-slate-500">Loading product...</div>;

  const handleReview = async (e) => {
    e.preventDefault();
    if (reviewForm.rating < 1 || reviewForm.rating > 5) {
      toast.error('Please choose a rating before submitting your review.');
      return;
    }
    setSubmittingReview(true);
    try {
      const { data } = await api.post('/reviews', { productId: product._id, ...reviewForm });
      const updatedReviews = [data.review, ...reviews];
      setReviews(updatedReviews);
      const averageRating = updatedReviews.reduce((sum, review) => sum + review.rating, 0) / updatedReviews.length;
      setProduct((current) => ({
        ...current,
        averageRating: Number(averageRating.toFixed(1)),
        reviewCount: updatedReviews.length,
      }));
      setReviewForm({ authorName: '', rating: 0, title: '', comment: '' });
      toast.success('Review posted');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmittingReview(false);
    }
  };

  const images = product.images || [];
  const selectedImage = images[activeImageIdx] || images[0];
  const reviewCount = reviews.length || Number(product.reviewCount || 0);
  const averageRating = reviews.length
    ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
    : Number(product.averageRating || 0);

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7 space-y-3">
          <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-slate-100 border border-slate-200">
            <AnimatePresence mode="wait" initial={false}>
              {selectedImage?.url && (
                <motion.img
                  ref={mainImageRef}
                  key={`${selectedImage._id || selectedImage.url}-${activeImageIdx}`}
                  src={selectedImage.url}
                  alt={`${product.name} view ${activeImageIdx + 1}`}
                  initial={shouldReduceMotion ? false : { opacity: 0, scale: 1.04, x: 12 }}
                  animate={{ opacity: 1, scale: 1, x: 0 }}
                  exit={shouldReduceMotion ? undefined : { opacity: 0, scale: 0.98, x: -10 }}
                  transition={{ duration: shouldReduceMotion ? 0 : 0.24, ease: 'easeOut' }}
                  className="h-full w-full object-cover"
                />
              )}
            </AnimatePresence>
          </div>
          {images.length > 1 && (
            <div className="flex gap-2.5 overflow-x-auto pb-1">
              {images.map((image, index) => (
                <motion.button
                  key={image._id || image.url}
                  type="button"
                  aria-label={`Show product image ${index + 1}`}
                  aria-pressed={activeImageIdx === index}
                  onClick={() => setActiveImageIdx(index)}
                  whileHover={shouldReduceMotion ? undefined : { scale: 1.06 }}
                  whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
                  className={`h-16 w-20 shrink-0 overflow-hidden rounded-lg border-2 transition-all duration-200 ${
                    activeImageIdx === index
                      ? 'border-emerald-900 shadow-md'
                      : 'border-slate-200 opacity-75 hover:opacity-100'
                  }`}
                >
                  <img src={image.url} alt="" className="h-full w-full object-cover" />
                </motion.button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
          <h1 className="font-display text-2xl font-bold text-slate-900">{product.name}</h1>
          {reviewCount > 0 ? (
            <div className="inline-flex items-center gap-1 text-sm text-amber-600" aria-label={`${averageRating.toFixed(1)} out of 5 stars, ${reviewCount} reviews`}>
              {Array.from({ length: 5 }, (_, index) => (
                <Star key={index} className={`h-4 w-4 ${index < Math.round(averageRating) ? 'fill-amber-400 text-amber-500' : 'text-slate-300'}`} />
              ))}
              <span className="ml-1 text-xs font-medium text-slate-600">
                {averageRating.toFixed(1)} ({reviewCount} reviews)
              </span>
            </div>
          ) : (
            <p className="text-xs font-medium text-slate-500">No ratings yet</p>
          )}
          <p className="text-xl font-bold tabular-nums text-emerald-900">
            {formatCurrency(selectedVariant?.price ?? product.basePrice)}
          </p>
          <p className="text-sm text-slate-600">{product.description}</p>

          <div className="grid grid-cols-2 gap-2">
            {(product.variants || []).map((v) => (
              <motion.button
                key={v._id}
                type="button"
                onClick={() => setSelectedVariant(v)}
                aria-pressed={selectedVariant?._id === v._id}
                whileHover={shouldReduceMotion ? undefined : { y: -2 }}
                whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                className={`rounded-lg border px-3 py-2 text-xs text-left transition-colors ${selectedVariant?._id === v._id ? 'border-emerald-900 bg-emerald-50 font-semibold shadow-sm' : 'border-slate-200 hover:border-emerald-500'}`}
              >
                <span className="flex items-center gap-2">
                  <span className="h-3 w-3 shrink-0 rounded-full border border-slate-300" style={{ backgroundColor: v.colorHex || '#c9983c' }} />
                  <span className="min-w-0">
                    <span className="block">{v.size} · {v.color}</span>
                    <span className="mt-0.5 block text-[10px] font-normal text-slate-500">
                      {v.stock > 0 ? `${v.stock} in stock` : 'Out of stock'}
                    </span>
                  </span>
                </span>
              </motion.button>
            ))}
          </div>
          {selectedVariant && (
            <p aria-live="polite" className={`text-xs font-semibold ${selectedVariant.stock > 0 ? 'text-emerald-800' : 'text-rose-700'}`}>
              {selectedVariant.stock > 0 ? `${selectedVariant.stock} available for this option` : 'This option is currently out of stock'}
            </p>
          )}

          <div className="flex gap-3">
            <button
              onClick={() => addToCart(product, selectedVariant, 1, mainImageRef.current)}
              disabled={!selectedVariant || selectedVariant.stock <= 0}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-900 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ShoppingBag className="h-4 w-4" /> Add to Bag
            </button>
            <button
              onClick={() => toggleWishlist(product._id)}
              className="rounded-lg border border-slate-200 p-3"
            >
              <Heart className={`h-5 w-5 ${wishlist.includes(product._id) ? 'fill-emerald-900 text-emerald-900' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold">Customer Reviews ({reviews.length})</h2>
        <form onSubmit={handleReview} className="max-w-xl space-y-3 rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="font-semibold text-slate-900">Write a review</h3>
          <input
            type="text"
            required
            maxLength={100}
            value={reviewForm.authorName}
            onChange={(e) => setReviewForm({ ...reviewForm, authorName: e.target.value })}
            placeholder="Your name"
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
          />
          <div>
            <span className="mb-1 block text-xs font-medium text-slate-700">Your rating</span>
            <div role="radiogroup" aria-label="Choose a rating" className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((rating) => (
                <button
                  key={rating}
                  type="button"
                  role="radio"
                  aria-checked={reviewForm.rating === rating}
                  aria-label={`${rating} star${rating === 1 ? '' : 's'}`}
                  onClick={() => setReviewForm({ ...reviewForm, rating })}
                  className="rounded p-1 transition-transform hover:scale-110"
                >
                  <Star className={`h-5 w-5 ${reviewForm.rating >= rating ? 'fill-amber-400 text-amber-500' : 'text-slate-300'}`} />
                </button>
              ))}
              <span className="ml-1 text-xs text-slate-500">{reviewForm.rating} of 5</span>
            </div>
          </div>
          <input
            type="text"
            maxLength={120}
            value={reviewForm.title}
            onChange={(e) => setReviewForm({ ...reviewForm, title: e.target.value })}
            placeholder="Review headline (optional)"
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
          />
          <textarea
            required
            maxLength={2000}
            rows={4}
            value={reviewForm.comment}
            onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
            placeholder="Share your experience..."
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
          />
          <button type="submit" disabled={submittingReview} className="rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-60">
            {submittingReview ? 'Posting...' : 'Post Review'}
          </button>
        </form>
        <div className="space-y-3">
          {reviews.map((r) => (
            <div key={r._id} className="rounded-xl border border-slate-200 bg-white p-4 text-sm">
              <p className="font-semibold">{r.authorName} · {r.rating}/5</p>
              {r.title && <p className="mt-1 font-semibold text-slate-800">{r.title}</p>}
              <p className="text-slate-600 mt-1">{r.comment}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
