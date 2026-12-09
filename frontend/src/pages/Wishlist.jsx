import { useStore } from '../context/StoreContext.jsx';
import ProductCard from '../components/products/ProductCard.jsx';

export default function Wishlist() {
  const { products, wishlist } = useStore();
  const saved = products.filter((p) => wishlist.includes(p._id));

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <h1 className="font-display text-3xl font-bold">Wishlist</h1>
      {saved.length === 0 ? (
        <p className="text-sm text-slate-500">No saved items yet.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {saved.map((p) => <ProductCard key={p._id} product={p} />)}
        </div>
      )}
    </main>
  );
}
