import { Fragment, useState } from 'react';
import toast from 'react-hot-toast';
import { Edit3, LoaderCircle, Trash2 } from 'lucide-react';
import api from '../../services/api.js';
import { formatCurrency } from '../../utils/formatCurrency.js';
import { downloadOrderInvoicePdf } from '../../utils/invoicePdf.js';

export default function AdminOrdersTab({ orders, onReload }) {
  const [trackingNotes, setTrackingNotes] = useState({});
  const [editingOrder, setEditingOrder] = useState(null);
  const [busyActions, setBusyActions] = useState({});

  const runAction = async (key, action) => {
    setBusyActions((current) => ({ ...current, [key]: true }));
    try {
      await action();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyActions((current) => ({ ...current, [key]: false }));
    }
  };

  const handleStatus = (id, orderStatus, paymentStatus, trackingNote) =>
    runAction(`status:${id}`, async () => {
      await api.patch(`/orders/${id}/status`, { orderStatus, paymentStatus, trackingNote });
      toast.success('Order updated');
      await onReload();
    });

  const handleEdit = async (event) => {
    event.preventDefault();
    await runAction(`edit:${editingOrder._id}`, async () => {
      await api.put(`/orders/${editingOrder._id}`, editingOrder);
      toast.success('Order details updated');
      setEditingOrder(null);
      await onReload();
    });
  };

  const handleDelete = (order) => {
    if (!window.confirm(`Delete order ${order.orderNumber}? This cannot be undone.`)) return;
    runAction(`delete:${order._id}`, async () => {
      await api.delete(`/orders/${order._id}`);
      toast.success('Order deleted');
      await onReload();
    });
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
            <th className="px-4 py-3 font-semibold text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {orders.map((ord) => (
            <Fragment key={ord._id}>
              <tr>
                <td className="px-4 py-3 font-mono font-semibold">{ord.orderNumber}</td>
                <td className="px-4 py-3">{ord.customerName}</td>
                <td className="px-4 py-3 text-right tabular-nums font-bold">{formatCurrency(ord.totalAmount)}</td>
                <td className="px-4 py-3">
                  <div className="min-w-52 space-y-2">
                    <select
                      value={ord.orderStatus}
                      disabled={Boolean(busyActions[`status:${ord._id}`])}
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
                      disabled={Boolean(busyActions[`status:${ord._id}`])}
                      onClick={() => handleStatus(ord._id, ord.orderStatus, ord.paymentStatus, trackingNotes[ord._id] ?? ord.trackingNote ?? '')}
                      className="inline-flex items-center gap-1.5 rounded bg-emerald-900 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                    >
                      {busyActions[`status:${ord._id}`] && <LoaderCircle className="h-3 w-3 animate-spin" />}
                      Save Update
                    </button>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-2">
                    <button type="button" onClick={() => downloadOrderInvoicePdf(ord)} className="font-semibold text-emerald-900 hover:underline">PDF</button>
                    <button
                      type="button"
                      onClick={() => setEditingOrder({ ...ord, shippingAddress: { ...ord.shippingAddress } })}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold hover:bg-slate-50"
                    >
                      <Edit3 className="h-3.5 w-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      disabled={Boolean(busyActions[`delete:${ord._id}`])}
                      onClick={() => handleDelete(ord)}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-100 px-2.5 py-1.5 font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
                    >
                      {busyActions[`delete:${ord._id}`] ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
              {editingOrder?._id === ord._id && (
                <tr>
                  <td colSpan="5" className="bg-slate-50 px-4 py-4">
                    <form onSubmit={handleEdit} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <input required value={editingOrder.customerName} onChange={(e) => setEditingOrder({ ...editingOrder, customerName: e.target.value })} placeholder="Customer name" className="rounded border border-slate-200 px-3 py-2" />
                      <input required type="email" value={editingOrder.customerEmail} onChange={(e) => setEditingOrder({ ...editingOrder, customerEmail: e.target.value })} placeholder="Customer email" className="rounded border border-slate-200 px-3 py-2" />
                      <input required value={editingOrder.customerPhone} onChange={(e) => setEditingOrder({ ...editingOrder, customerPhone: e.target.value })} placeholder="Customer phone" className="rounded border border-slate-200 px-3 py-2" />
                      {['line1', 'line2', 'city', 'state', 'postalCode', 'country'].map((field) => (
                        <input
                          key={field}
                          required={field !== 'line2'}
                          value={editingOrder.shippingAddress?.[field] || ''}
                          onChange={(e) => setEditingOrder({ ...editingOrder, shippingAddress: { ...editingOrder.shippingAddress, [field]: e.target.value } })}
                          placeholder={field === 'line1' ? 'Address line 1' : field === 'line2' ? 'Address line 2' : field}
                          className="rounded border border-slate-200 px-3 py-2"
                        />
                      ))}
                      <select value={editingOrder.orderStatus} onChange={(e) => setEditingOrder({ ...editingOrder, orderStatus: e.target.value })} className="rounded border border-slate-200 bg-white px-3 py-2">
                        {['Order Placed', 'Confirmed', 'Packed', 'Shipped', 'Delivered', 'Cancelled'].map((status) => <option key={status}>{status}</option>)}
                      </select>
                      <select value={editingOrder.paymentStatus} onChange={(e) => setEditingOrder({ ...editingOrder, paymentStatus: e.target.value })} className="rounded border border-slate-200 bg-white px-3 py-2">
                        {['Pending', 'Paid', 'Refunded'].map((status) => <option key={status}>{status}</option>)}
                      </select>
                      <textarea value={editingOrder.trackingNote || ''} onChange={(e) => setEditingOrder({ ...editingOrder, trackingNote: e.target.value })} placeholder="Tracking note" className="rounded border border-slate-200 px-3 py-2 sm:col-span-3" />
                      <div className="flex justify-end gap-2 sm:col-span-3">
                        <button type="button" onClick={() => setEditingOrder(null)} className="rounded border border-slate-200 px-3 py-2 font-semibold">Cancel</button>
                        <button type="submit" disabled={Boolean(busyActions[`edit:${ord._id}`])} className="inline-flex items-center gap-2 rounded bg-emerald-900 px-4 py-2 font-semibold text-white disabled:opacity-60">
                          {busyActions[`edit:${ord._id}`] && <LoaderCircle className="h-4 w-4 animate-spin" />}
                          Save Order
                        </button>
                      </div>
                    </form>
                  </td>
                </tr>
              )}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
}
