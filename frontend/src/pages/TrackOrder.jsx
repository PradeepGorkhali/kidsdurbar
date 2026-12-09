import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Check, PackageCheck, Search, XCircle } from 'lucide-react';
import api from '../services/api.js';

const ORDER_STEPS = ['Order Placed', 'Confirmed', 'Packed', 'Shipped', 'Delivered'];

export default function TrackOrder() {
  const location = useLocation();
  const [orderNumber, setOrderNumber] = useState(location.state?.orderNumber || '');
  const [email, setEmail] = useState(location.state?.email || '');
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleTrack = async (event) => {
    event.preventDefault();
    setLoading(true);
    setOrder(null);
    setError('');
    try {
      const { data } = await api.post('/orders/track', { orderNumber, email });
      setOrder(data.order);
    } catch (requestError) {
      setError(
        requestError.message === 'Request failed with status code 404'
          ? 'The tracking endpoint was not found. Restart the backend so it loads the latest tracking route.'
          : requestError.message
      );
    } finally {
      setLoading(false);
    }
  };

  const currentStep = order ? ORDER_STEPS.indexOf(order.orderStatus) : -1;
  const progress = currentStep < 0 ? 0 : (currentStep / (ORDER_STEPS.length - 1)) * 100;

  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-6">
      <header className="space-y-2 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-900">
          <PackageCheck className="h-6 w-6" />
        </div>
        <h1 className="font-display text-3xl font-bold">Track Your Order</h1>
        <p className="text-sm text-slate-600">Enter your order number and checkout email to see the latest status.</p>
      </header>

      <form onSubmit={handleTrack} className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4 shadow-sm">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1.5 text-xs font-semibold text-slate-700">
            Order number
            <input
              required
              autoComplete="off"
              value={orderNumber}
              onChange={(event) => setOrderNumber(event.target.value)}
              placeholder="e.g. KD-123456"
              className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal"
            />
          </label>
          <label className="space-y-1.5 text-xs font-semibold text-slate-700">
            Checkout email
            <input
              required
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="parent@example.com"
              className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal"
            />
          </label>
        </div>
        <button
          type="submit"
          disabled={loading}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-900 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-800 disabled:cursor-wait disabled:opacity-70 sm:w-auto"
        >
          <Search className="h-4 w-4" />
          {loading ? 'Loading...' : 'Track Order'}
        </button>
        {loading && (
          <div
            role="progressbar"
            aria-label="Loading order status"
            className="h-1.5 overflow-hidden rounded-full bg-emerald-100"
          >
            <div className="h-full w-1/3 rounded-full bg-emerald-700 animate-[track-loading_1.2s_ease-in-out_infinite]" />
          </div>
        )}
        {error && <p role="alert" className="text-sm font-medium text-red-700">{error}</p>}
      </form>

      {order && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7 space-y-6 shadow-sm" aria-live="polite">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Order number</p>
              <h2 className="mt-1 font-mono text-lg font-bold">{order.orderNumber}</h2>
            </div>
            <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-900">
              {order.orderStatus}
            </span>
          </div>

          {order.orderStatus === 'Cancelled' ? (
            <div className="flex items-start gap-3 rounded-xl border border-red-100 bg-red-50 p-4 text-red-800">
              <XCircle className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <p className="font-semibold">This order was cancelled</p>
                <p className="mt-1 text-sm">{order.trackingNote || 'Contact customer support if you need more information.'}</p>
              </div>
            </div>
          ) : (
            <div>
              <div className="relative grid grid-cols-5 gap-1">
                <div className="absolute left-[10%] right-[10%] top-4 h-1 rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full bg-emerald-700 transition-all duration-500"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                {ORDER_STEPS.map((step, index) => {
                  const isComplete = index <= currentStep;
                  return (
                    <div key={step} className="relative flex flex-col items-center gap-2 text-center">
                      <span className={`flex h-9 w-9 items-center justify-center rounded-full border-2 ${
                        isComplete
                          ? 'border-emerald-700 bg-emerald-700 text-white'
                          : 'border-slate-200 bg-white text-slate-400'
                      }`}>
                        {isComplete ? <Check className="h-4 w-4" /> : <span className="text-xs">{index + 1}</span>}
                      </span>
                      <span className={`text-[10px] leading-tight sm:text-xs ${isComplete ? 'font-semibold text-emerald-900' : 'text-slate-500'}`}>
                        {step}
                      </span>
                    </div>
                  );
                })}
              </div>
              <div className="mt-6 rounded-xl bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Latest update</p>
                <p className="mt-1 text-sm text-slate-800">{order.trackingNote || order.orderStatus}</p>
                <p className="mt-2 text-xs text-slate-500">
                  Updated {new Date(order.updatedAt || order.createdAt).toLocaleString()}
                </p>
              </div>
            </div>
          )}
        </section>
      )}
    </main>
  );
}
