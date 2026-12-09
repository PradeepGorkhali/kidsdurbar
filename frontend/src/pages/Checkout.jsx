import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../services/api.js';
import { useStore } from '../context/StoreContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { formatCurrency } from '../utils/formatCurrency.js';
import { downloadOrderInvoicePdf } from '../utils/invoicePdf.js';

const PAYMENT_LABEL = {
  COD: 'Cash on Delivery',
  ESEWA: 'eSewa Digital Wallet',
  KHALTI: 'Khalti Digital Wallet',
};

export default function Checkout() {
  const { cart, clearCart, shippingRates, paymentGateways, settings, refreshStore } = useStore();
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [clientOrderToken] = useState(() => `kd-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
  const [form, setForm] = useState({
    customerName: user?.name || '',
    customerEmail: user?.email || '',
    customerPhone: user?.phone || '',
    line1: '',
    city: '',
    state: '',
    postalCode: '',
    shippingRateId: shippingRates[0]?._id || '',
  });
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [couponCode, setCouponCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  useEffect(() => {
    if (shippingRates.length > 0 && (!form.shippingRateId || !shippingRates.some((r) => r._id === form.shippingRateId))) {
      setForm((prev) => ({ ...prev, shippingRateId: shippingRates[0]._id }));
    }
  }, [shippingRates, form.shippingRateId]);

  const selectedTier = useMemo(
    () => shippingRates.find((r) => r._id === form.shippingRateId) || shippingRates[0] || null,
    [shippingRates, form.shippingRateId]
  );

  const availablePayments = useMemo(() => {
    const codEnabled = paymentGateways ? paymentGateways.cod?.enabled : settings?.codEnabled !== false;
    const esewaEnabled = Boolean(paymentGateways?.esewa?.enabled);
    const khaltiEnabled = Boolean(paymentGateways?.khalti?.enabled);
    const tierSupported = selectedTier?.supportedPayments?.length ? selectedTier.supportedPayments : ['COD', 'ESEWA', 'KHALTI'];

    const list = [];
    if (codEnabled && tierSupported.includes('COD')) {
      list.push({ id: 'COD', label: 'Cash on Delivery', configured: true });
    }
    if (esewaEnabled && tierSupported.includes('ESEWA')) {
      list.push({
        id: 'ESEWA',
        label: paymentGateways?.esewa?.label || 'eSewa Digital Wallet',
        mode: paymentGateways?.esewa?.mode,
        configured: Boolean(paymentGateways?.esewa?.configured),
      });
    }
    if (khaltiEnabled && tierSupported.includes('KHALTI')) {
      list.push({
        id: 'KHALTI',
        label: paymentGateways?.khalti?.label || 'Khalti Digital Wallet',
        mode: paymentGateways?.khalti?.mode,
        configured: Boolean(paymentGateways?.khalti?.configured),
      });
    }
    return list;
  }, [paymentGateways, settings?.codEnabled, selectedTier]);

  useEffect(() => {
    if (availablePayments.length > 0 && !availablePayments.some((m) => m.id === paymentMethod)) {
      setPaymentMethod(availablePayments[0].id);
    }
  }, [availablePayments, paymentMethod]);

  useEffect(() => {
    const gateway = searchParams.get('gateway');
    const orderNumber = searchParams.get('order');
    const status = searchParams.get('status');
    const pidx = searchParams.get('pidx');
    const data = searchParams.get('data');
    if (!gateway || !orderNumber) return;

    if (status === 'failed') {
      toast.error(`${gateway.toUpperCase()} payment failed or cancelled.`);
      setSearchParams({}, { replace: true });
      return;
    }

    if ((gateway === 'khalti' && pidx) || (gateway === 'esewa' && data)) {
      api
        .post('/payments/verify', { gateway, orderNumber, pidx, data })
        .then((res) => {
          setConfirmedOrder(res.data.order);
          clearCart();
          refreshStore();
          toast.success(`Payment verified for #${res.data.order.orderNumber}`);
        })
        .catch((err) => toast.error(err.message || 'Payment verification failed.'))
        .finally(() => setSearchParams({}, { replace: true }));
    }
  }, [searchParams, setSearchParams, clearCart, refreshStore]);

  const subtotal = cart.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  const freeThreshold = settings?.freeShippingThreshold ?? 1499;
  const tierRate = selectedTier ? selectedTier.rate : (settings?.codShippingCost ?? 100);
  const shippingCharge = settings?.freeShippingEnabled || (freeThreshold > 0 && subtotal >= freeThreshold) ? 0 : tierRate;
  const estimatedTotal = subtotal + shippingCharge;

  const submitEsewaForm = (gatewayUrl, formFields) => {
    const postForm = document.createElement('form');
    postForm.method = 'POST';
    postForm.action = gatewayUrl;
    Object.entries(formFields).forEach(([k, v]) => {
      const input = document.createElement('input');
      input.type = 'hidden';
      input.name = k;
      input.value = String(v);
      postForm.appendChild(input);
    });
    document.body.appendChild(postForm);
    postForm.submit();
  };

  const handleOrder = async (e) => {
    e.preventDefault();
    if (!selectedTier || availablePayments.length === 0) return;
    setSubmitting(true);
    try {
      const { data } = await api.post('/orders', {
        clientOrderToken,
        customerName: form.customerName,
        customerEmail: form.customerEmail,
        customerPhone: form.customerPhone,
        shippingAddress: {
          line1: form.line1,
          city: form.city,
          state: form.state,
          postalCode: form.postalCode,
        },
        items: cart.map((c) => ({ productId: c.productId, variantId: c.variantId, quantity: c.quantity })),
        couponCode: couponCode.trim() || undefined,
        shippingRateId: selectedTier._id,
        paymentMethod,
      });

      const order = data.order;
      if (paymentMethod === 'KHALTI') {
        try {
          const { data: pData } = await api.post('/payments/khalti/initiate', {
            orderNumber: order.orderNumber,
            originUrl: window.location.origin,
          });
          if (pData.payment_url) {
            window.location.assign(pData.payment_url);
            return;
          }
        } catch (err) {
          toast.error(err.message || 'Order saved, but Khalti checkout could not start.');
        }
      } else if (paymentMethod === 'ESEWA') {
        try {
          const { data: pData } = await api.post('/payments/esewa/initiate', {
            orderNumber: order.orderNumber,
            originUrl: window.location.origin,
          });
          if (pData.gatewayUrl && pData.formFields) {
            submitEsewaForm(pData.gatewayUrl, pData.formFields);
            return;
          }
        } catch (err) {
          toast.error(err.message || 'Order saved, but eSewa checkout could not start.');
        }
      } else {
        toast.success(`Order ${order.orderNumber} placed!`);
      }

      setConfirmedOrder(order);
      clearCart();
      refreshStore();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    return (
      <main className="max-w-2xl mx-auto px-4 py-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 space-y-5">
          <h1 className="font-display text-2xl font-bold text-emerald-900">
            Order #{confirmedOrder.orderNumber} Confirmed
          </h1>
          <p className="text-sm text-slate-600">
            Payment Method: {PAYMENT_LABEL[confirmedOrder.paymentMethod] || confirmedOrder.paymentMethod} ({confirmedOrder.paymentStatus}) · Total: {formatCurrency(confirmedOrder.totalAmount)}
          </p>
          <button
            onClick={() => downloadOrderInvoicePdf(confirmedOrder, settings || {})}
            className="rounded-lg bg-emerald-900 px-5 py-2.5 text-sm font-semibold text-white"
          >
            Download PDF Invoice
          </button>
          <Link
            to="/track-order"
            state={{ orderNumber: confirmedOrder.orderNumber, email: confirmedOrder.customerEmail }}
            className="ml-3 text-sm font-semibold text-emerald-900 underline underline-offset-4"
          >
            Track this order
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
      <h1 className="font-display text-3xl font-bold mb-6">Checkout</h1>
      <form onSubmit={handleOrder} className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input required placeholder="Full Name" value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          <input required placeholder="Phone" value={form.customerPhone} onChange={(e) => setForm({ ...form, customerPhone: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          <input required type="email" placeholder="Email" value={form.customerEmail} onChange={(e) => setForm({ ...form, customerEmail: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2 text-sm sm:col-span-2" />
          <input required placeholder="Address Line 1" value={form.line1} onChange={(e) => setForm({ ...form, line1: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2 text-sm sm:col-span-2" />
          <input required placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          <input required placeholder="Province / State" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          <input required placeholder="Postal Code" value={form.postalCode} onChange={(e) => setForm({ ...form, postalCode: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          <input placeholder="Coupon Code (optional)" value={couponCode} onChange={(e) => setCouponCode(e.target.value)} className="rounded-lg border border-slate-200 px-3 py-2 text-sm uppercase font-mono" />
        </div>

        <div className="space-y-2 pt-2">
          <h2 className="text-sm font-bold text-slate-900">Shipping Tier</h2>
          {shippingRates.length === 0 ? (
            <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3">No shipping tiers currently active.</p>
          ) : (
            <div className="space-y-2">
              {shippingRates.map((tier) => (
                <label key={tier._id} className={`flex items-center justify-between rounded-xl border p-3.5 text-xs cursor-pointer ${selectedTier?._id === tier._id ? 'border-emerald-900 bg-emerald-50/60' : 'border-slate-200'}`}>
                  <div className="flex items-center gap-3">
                    <input type="radio" name="shippingRate" checked={selectedTier?._id === tier._id} onChange={() => setForm({ ...form, shippingRateId: tier._id })} className="accent-emerald-900" />
                    <div>
                      <p className="font-bold text-slate-900">{tier.title}</p>
                      <p className="text-slate-500">{tier.regions || 'Nepal Nationwide'} · {tier.estimatedDays}</p>
                    </div>
                  </div>
                  <span className="font-bold text-emerald-900">{settings?.freeShippingEnabled ? 'FREE' : formatCurrency(tier.rate)}</span>
                </label>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-2 pt-2">
          <h2 className="text-sm font-bold text-slate-900">Payment Gateway</h2>
          {availablePayments.length === 0 ? (
            <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3">No payment gateways enabled for this shipping tier.</p>
          ) : (
            <div className="space-y-2">
              {availablePayments.map((m) => (
                <label key={m.id} className={`flex items-center justify-between rounded-xl border p-3.5 text-xs cursor-pointer ${paymentMethod === m.id ? 'border-emerald-900 bg-emerald-50/60' : 'border-slate-200'}`}>
                  <div className="flex items-center gap-3">
                    <input type="radio" name="paymentMethod" checked={paymentMethod === m.id} onChange={() => setPaymentMethod(m.id)} className="accent-emerald-900" />
                    <span className="font-bold text-slate-900">{m.label}</span>
                    {m.mode && <span className="uppercase text-[10px] font-mono bg-slate-100 px-1.5 py-0.5 rounded">{m.mode}</span>}
                  </div>
                  <span className={`font-semibold px-2 py-0.5 rounded ${m.configured ? 'bg-emerald-100 text-emerald-900' : 'bg-amber-100 text-amber-900'}`}>
                    {m.configured ? 'Ready' : 'Key Pending'}
                  </span>
                </label>
              ))}
            </div>
          )}
        </div>

        <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-500 block">Subtotal: {formatCurrency(subtotal)}</span>
            <span className="text-sm font-bold tabular-nums">Total ({paymentMethod}): {formatCurrency(estimatedTotal)}</span>
          </div>
          <button type="submit" disabled={submitting || cart.length === 0 || !selectedTier || availablePayments.length === 0} className="rounded-lg bg-emerald-900 px-6 py-3 text-sm font-semibold text-white disabled:opacity-60">
            {submitting ? 'Processing...' : paymentMethod === 'ESEWA' ? 'Pay with eSewa' : paymentMethod === 'KHALTI' ? 'Pay with Khalti' : 'Place COD Order'}
          </button>
        </div>
      </form>
    </main>
  );
}
