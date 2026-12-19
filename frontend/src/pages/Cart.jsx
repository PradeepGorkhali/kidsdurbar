import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext.jsx';
import { formatCurrency } from '../utils/formatCurrency.js';

export default function Cart() {
  const { cart, updateCartQty, removeFromCart } = useStore();
  const subtotal = cart.reduce((s, i) => s + i.unitPrice * i.quantity, 0);

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <h1 className="font-display text-3xl font-bold">Shopping Bag</h1>
      {cart.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center space-y-3">
          <p className="text-sm text-slate-600">Your bag is empty.</p>
          <Link to="/shop" className="inline-block rounded-lg bg-emerald-900 px-5 py-2 text-xs font-semibold text-white">Browse Shop</Link>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
            {cart.map((item) => (
              <div key={item.variantId} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                <div className="min-w-0">
                  <p className="font-semibold text-sm">{item.name}</p>
                  <p className="text-xs text-slate-500">{item.size} · {item.color}</p>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-start">
                  <button onClick={() => updateCartQty(item.variantId, item.quantity - 1)} className="px-2 border rounded">-</button>
                  <span className="text-xs font-semibold tabular-nums">{item.quantity}</span>
                  <button onClick={() => updateCartQty(item.variantId, item.quantity + 1)} className="px-2 border rounded">+</button>
                  <span className="text-sm font-bold tabular-nums">{formatCurrency(item.unitPrice * item.quantity)}</span>
                  <button onClick={() => removeFromCart(item.variantId)} className="text-xs text-red-600">Remove</button>
                </div>
              </div>
            ))}
          </div>
          <div className="flex flex-col items-stretch gap-4 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-lg font-bold tabular-nums">Subtotal: {formatCurrency(subtotal)}</span>
            <Link to="/checkout" className="rounded-lg bg-emerald-900 px-6 py-3 text-center text-sm font-semibold text-white">
              Checkout (COD)
            </Link>
          </div>
        </div>
      )}
    </main>
  );
}
