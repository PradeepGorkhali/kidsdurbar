import { Link } from 'react-router-dom';
import { X, Plus, Minus, Trash2 } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { formatCurrency } from '../../utils/formatCurrency.js';

export default function CartDrawer() {
  const { cart, cartOpen, setCartOpen, updateCartQty, removeFromCart } = useStore();
  if (!cartOpen) return null;
  const subtotal = cart.reduce((s, i) => s + i.unitPrice * i.quantity, 0);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/50">
      <div className="w-full max-w-md bg-white h-full flex flex-col shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h2 className="font-display text-lg font-semibold text-slate-900">Shopping Bag</h2>
          <button onClick={() => setCartOpen(false)} className="p-2 text-slate-500 hover:bg-slate-100 rounded-lg">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {cart.length === 0 ? (
            <p className="text-center py-12 text-sm text-slate-500">Your bag is empty.</p>
          ) : (
            cart.map((item) => (
              <div key={item.variantId} className="flex gap-4 pb-4 border-b border-slate-100">
                <img src={item.image} alt={item.name} className="h-20 w-20 rounded-xl border border-slate-200 object-cover bg-slate-100 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">{item.name}</p>
                  <p className="text-xs text-slate-500">{item.size} · {item.color}</p>
                  <div className="mt-2 flex items-center justify-between">
                    <div className="inline-flex items-center rounded border border-slate-200">
                      <button onClick={() => updateCartQty(item.variantId, item.quantity - 1)} className="p-1"><Minus className="h-3 w-3" /></button>
                      <span className="px-2 text-xs tabular-nums">{item.quantity}</span>
                      <button onClick={() => updateCartQty(item.variantId, item.quantity + 1)} className="p-1"><Plus className="h-3 w-3" /></button>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold tabular-nums">{formatCurrency(item.unitPrice * item.quantity)}</span>
                      <button onClick={() => removeFromCart(item.variantId)} className="text-slate-400 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {cart.length > 0 && (
          <div className="border-t border-slate-200 p-6 space-y-3">
            <div className="flex justify-between text-sm font-bold">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatCurrency(subtotal)}</span>
            </div>
            <Link
              to="/checkout"
              onClick={() => setCartOpen(false)}
              className="block w-full text-center rounded-lg bg-emerald-900 py-3 text-xs font-semibold text-white hover:bg-emerald-800"
            >
              Proceed to COD Checkout
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
