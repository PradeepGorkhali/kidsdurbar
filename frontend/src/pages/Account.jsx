import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import api from '../services/api.js';
import { formatCurrency } from '../utils/formatCurrency.js';
import { downloadOrderInvoicePdf } from '../utils/invoicePdf.js';

export default function Account() {
  const { user, logout } = useAuth();
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    api.get('/orders/mine').then(({ data }) => setOrders(data.orders || [])).catch(() => {});
  }, []);

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold">{user?.name}</h1>
          <p className="text-xs text-slate-500">{user?.email} · {user?.role}</p>
        </div>
        <button onClick={logout} className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold">
          Sign Out
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
        <h2 className="font-display text-lg font-bold">Order History ({orders.length})</h2>
        {orders.map((o) => (
          <div key={o._id} className="border-t border-slate-100 pt-3 flex items-center justify-between text-sm">
            <div>
              <p className="font-mono font-bold">{o.orderNumber}</p>
              <p className="text-xs text-slate-500">{o.orderStatus} · {o.paymentMethod}</p>
            </div>
            <div className="flex items-center gap-4">
              <span className="font-bold tabular-nums">{formatCurrency(o.totalAmount)}</span>
              <Link
                to="/track-order"
                state={{ orderNumber: o.orderNumber, email: o.customerEmail }}
                className="text-xs font-semibold text-emerald-900 underline"
              >
                Track
              </Link>
              <button onClick={() => downloadOrderInvoicePdf(o)} className="text-xs font-semibold text-emerald-900 underline">
                PDF Invoice
              </button>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
