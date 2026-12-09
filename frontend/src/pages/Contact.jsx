import { useState } from 'react';
import { Mail, MapPin, Phone, Send } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api.js';
import { useStore } from '../context/StoreContext.jsx';

export default function Contact() {
  const { settings, supportContacts } = useStore();
  const [form, setForm] = useState({ name: '', email: '', phone: '', subject: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const email = supportContacts.find((contact) => contact.type === 'email')?.value || settings?.supportEmail;
  const phone = supportContacts.find((contact) => contact.type === 'phone')?.value || settings?.supportPhone;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/settings/contact', form);
      toast.success('Thanks for reaching out. We will be in touch soon.');
      setForm({ name: '', email: '', phone: '', subject: '', message: '' });
    } catch (error) {
      toast.error(error.message || 'Your message could not be sent.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="mb-8 max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-800">We’re here to help</p>
        <h1 className="mt-2 font-display text-3xl font-bold text-slate-900 sm:text-4xl">Contact Us</h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">
          Questions about a product, sizing, or an order? Send us a message and our team will get back to you.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-5">
        <section className="space-y-4 lg:col-span-2">
          <div className="rounded-2xl bg-emerald-950 p-6 text-white sm:p-8">
            <h2 className="font-display text-xl font-bold">Talk to our team</h2>
            <p className="mt-2 text-sm leading-6 text-emerald-100">
              Need help with an order? Include your order number in the message so we can assist faster.
            </p>
            <div className="mt-7 space-y-4 text-sm">
              {email && (
                <a href={`mailto:${email}`} className="flex items-center gap-3 text-emerald-50 hover:text-white">
                  <Mail className="h-4 w-4 shrink-0" /><span className="break-all">{email}</span>
                </a>
              )}
              {phone && (
                <a href={`tel:${phone.replace(/\s+/g, '')}`} className="flex items-center gap-3 text-emerald-50 hover:text-white">
                  <Phone className="h-4 w-4 shrink-0" /><span>{phone}</span>
                </a>
              )}
              <div className="flex items-center gap-3 text-emerald-50">
                <MapPin className="h-4 w-4 shrink-0" /><span>Customer support · Online store</span>
              </div>
            </div>
          </div>
        </section>

        <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-8 lg:col-span-3">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-1.5 text-xs font-semibold text-slate-700">
              Your name
              <input type="text" required maxLength={100} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal outline-none focus:border-emerald-800" />
            </label>
            <label className="space-y-1.5 text-xs font-semibold text-slate-700">
              Email address
              <input type="email" required maxLength={254} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal outline-none focus:border-emerald-800" />
            </label>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-1.5 text-xs font-semibold text-slate-700">
              Phone (optional)
              <input type="tel" maxLength={40} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal outline-none focus:border-emerald-800" />
            </label>
            <label className="space-y-1.5 text-xs font-semibold text-slate-700">
              Subject (optional)
              <input type="text" maxLength={120} value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal outline-none focus:border-emerald-800" />
            </label>
          </div>
          <label className="block space-y-1.5 text-xs font-semibold text-slate-700">
            Message
            <textarea required rows={6} maxLength={3000} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="w-full resize-y rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal outline-none focus:border-emerald-800" />
          </label>
          <div className="flex items-center justify-between gap-4">
            <span className="text-xs text-slate-500">{form.message.length}/3000 characters</span>
            <button type="submit" disabled={submitting} className="inline-flex items-center gap-2 rounded-lg bg-emerald-900 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60">
              <Send className="h-4 w-4" />{submitting ? 'Sending...' : 'Send message'}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
