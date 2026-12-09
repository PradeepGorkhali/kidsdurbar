import { useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../services/api.js';
import { formatCurrency } from '../../utils/formatCurrency.js';
import { downloadOrderInvoicePdf } from '../../utils/invoicePdf.js';

export default function AdminOrdersTab({ orders, onReload }) {
  const [trackingNotes, setTrackingNotes] = useState({});

  const handleStatus = async (id, orderStatus, paymentStatus, trackingNote) => {
    try {
      await api.patch(`/orders/${id}/status`, { orderStatus, paymentStatus, trackingNote });
      toast.success('Order updated');
      onReload();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead className="bg-slate-50 border-b border-slate-200">
          <tr>
            <th className="px-4 py-3 font-semibold">Order</th>
            <th className="px-4 py-3 font-semibold">Customer</th>
            <th className="px-4 py-3 font-semibold text-right">Total</th>
            <th className="px-4 py-3 font-semibold">Status &amp; Tracking Update</th>
            <th className="px-4 py-3 font-semibold text-right">Invoice</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {orders.map((ord) => (
            <tr key={ord._id}>
              <td className="px-4 py-3 font-mono font-semibold">{ord.orderNumber}</td>
              <td className="px-4 py-3">{ord.customerName}</td>
              <td className="px-4 py-3 text-right tabular-nums font-bold">{formatCurrency(ord.totalAmount)}</td>
              <td className="px-4 py-3">
                <div className="min-w-52 space-y-2">
                  <select
                    value={ord.orderStatus}
                    onChange={(e) => handleStatus(ord._id, e.target.value, ord.paymentStatus, trackingNotes[ord._id] ?? ord.trackingNote ?? '')}
                    className="w-full rounded border border-slate-200 px-2 py-1 text-xs"
                  >
                    {['Order Placed', 'Confirmed', 'Packed', 'Shipped', 'Delivered', 'Cancelled'].map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                  <input
                    value={trackingNotes[ord._id] ?? ord.trackingNote ?? ''}
                    onChange={(e) => setTrackingNotes((notes) => ({ ...notes, [ord._id]: e.target.value }))}
                    placeholder="Customer tracking update"
                    className="w-full rounded border border-slate-200 px-2 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => handleStatus(ord._id, ord.orderStatus, ord.paymentStatus, trackingNotes[ord._id] ?? ord.trackingNote ?? '')}
                    className="rounded bg-emerald-900 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-800"
                  >
                    Save Update
                  </button>
                </div>
              </td>
              <td className="px-4 py-3 text-right">
                <button onClick={() => downloadOrderInvoicePdf(ord)} className="text-emerald-900 font-semibold hover:underline">
                  PDF
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
