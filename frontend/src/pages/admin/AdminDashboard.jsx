import { useCallback, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { Download, Edit3, LoaderCircle, Mail, Phone, Trash2, Truck, Upload, X } from 'lucide-react';
import api from '../../services/api.js';
import { useStore } from '../../context/StoreContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { formatCurrency } from '../../utils/formatCurrency.js';
import AdminProductsTab from '../../components/admin/AdminProductsTab.jsx';
import AdminOrdersTab from '../../components/admin/AdminOrdersTab.jsx';
import NotificationBell from '../../components/common/NotificationBell.jsx';

export default function AdminDashboard() {
  const { user: currentAdmin } = useAuth();
  const {
    products,
    categories,
    banners,
    testimonials,
    allHeroTags,
    allCourierPartners,
    supportContacts,
    settings,
    refreshStore,
  } = useStore();
  const [tab, setTab] = useState('analytics');
  const [report, setReport] = useState(null);
  const [reportPeriod, setReportPeriod] = useState('daily');
  const [reportDate, setReportDate] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  });
  const [downloadingReport, setDownloadingReport] = useState(false);
  const [busyActions, setBusyActions] = useState({});
  const previewUrls = useRef(new Set());
  const [orders, setOrders] = useState([]);
  const [users, setUsers] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [shippingRates, setShippingRates] = useState([]);

  const [newCat, setNewCat] = useState({
    name: '',
    ageRange: '1–12 yrs',
    description: '',
    showInMenu: true,
    displayOrder: 0,
    file: null,
    subcategories: '',
  });
  const [editingCategory, setEditingCategory] = useState(null);
  const [newUser, setNewUser] = useState({ name: '', email: '', phone: '', role: 'customer' });
  const [editingUser, setEditingUser] = useState(null);
  const [bannerDrafts, setBannerDrafts] = useState({});
  const [newBanner, setNewBanner] = useState({ title: '', subtitle: '', ctaLabel: 'Explore Collection', ctaLink: '/shop', file: null, preview: '' });
  const [newHeroTag, setNewHeroTag] = useState({ title: '', subtitle: '', icon: 'truck', active: true });
  const [editingHeroTag, setEditingHeroTag] = useState(null);
  const [newCourier, setNewCourier] = useState({ name: '', tagline: 'Express Logistics Partner', logo: '', website: '', file: null });
  const [editingCourier, setEditingCourier] = useState(null);
  const [newSupportContact, setNewSupportContact] = useState({ type: 'email', label: 'Customer Care', value: '' });
  const [editingSupportContact, setEditingSupportContact] = useState(null);
  const [newTestimonial, setNewTestimonial] = useState({ name: '', role: 'Parent', city: 'New Delhi', quote: '', rating: 5 });
  const [editingTestimonial, setEditingTestimonial] = useState(null);
  const [newCoupon, setNewCoupon] = useState({ code: '', type: 'percent', value: '15', minOrderAmount: '999' });
  const [editingCoupon, setEditingCoupon] = useState(null);
  const [newTier, setNewTier] = useState({
    title: '',
    regions: 'Nepal Nationwide',
    rate: '100',
    estimatedDays: '2–5 business days',
    supportedPayments: ['COD', 'ESEWA', 'KHALTI'],
  });
  const [editingTier, setEditingTier] = useState(null);
  const [gatewayForm, setGatewayForm] = useState({
    codEnabled: true,
    esewaEnabled: false,
    esewaLabel: 'eSewa Digital Wallet',
    esewaMode: 'sandbox',
    esewaMerchantCode: '',
    esewaPublicKey: '',
    esewaSecretKey: '',
    esewaHasSecret: false,
    esewaSecretMask: '',
    khaltiEnabled: false,
    khaltiLabel: 'Khalti Digital Wallet',
    khaltiMode: 'sandbox',
    khaltiPublicKey: '',
    khaltiSecretKey: '',
    khaltiHasSecret: false,
    khaltiSecretMask: '',
  });
  const [settingsDraft, setSettingsDraft] = useState({
    storeName: settings?.storeName || 'Kids Durbar',
    codShippingCost: settings?.codShippingCost ?? 100,
    freeShippingEnabled: settings?.freeShippingEnabled ?? false,
    freeShippingThreshold: settings?.freeShippingThreshold ?? 1499,
    announcementText: settings?.announcementText || '',
    underConstructionEnabled: settings?.underConstructionEnabled ?? false,
    underConstructionMessage: settings?.underConstructionMessage || "We're making a few improvements. Please check back soon.",
  });

  const runBusyAction = async (key, action) => {
    setBusyActions((current) => ({ ...current, [key]: true }));
    try {
      return await action();
    } finally {
      setBusyActions((current) => ({ ...current, [key]: false }));
    }
  };

  const createImagePreview = (file) => {
    const url = URL.createObjectURL(file);
    previewUrls.current.add(url);
    return url;
  };

  const releaseImagePreview = (url) => {
    if (previewUrls.current.has(url)) {
      URL.revokeObjectURL(url);
      previewUrls.current.delete(url);
    }
  };

  useEffect(() => () => {
    previewUrls.current.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  const loadAdmin = useCallback(async () => {
    try {
      const [repRes, ordRes, usrRes, cupRes, shipRes, gwRes] = await Promise.all([
        api.get('/reports'),
        api.get('/orders'),
        api.get('/users'),
        api.get('/coupons'),
        api.get('/shipping/all'),
        api.get('/settings/payment-gateways'),
      ]);
      setReport(repRes.data);
      setOrders(ordRes.data.orders || []);
      setUsers(usrRes.data.users || []);
      setCoupons(cupRes.data.coupons || []);
      setShippingRates(shipRes.data.rates || []);
      const pg = gwRes.data.paymentGateways;
      if (pg) {
        setGatewayForm({
          codEnabled: Boolean(pg.cod?.enabled),
          esewaEnabled: Boolean(pg.esewa?.enabled),
          esewaLabel: pg.esewa?.label || 'eSewa Digital Wallet',
          esewaMode: pg.esewa?.mode || 'sandbox',
          esewaMerchantCode: pg.esewa?.merchantCode || '',
          esewaPublicKey: pg.esewa?.publicKey || '',
          esewaSecretKey: '',
          esewaHasSecret: Boolean(pg.esewa?.hasSecretKey),
          esewaSecretMask: pg.esewa?.secretKeyMask || '',
          khaltiEnabled: Boolean(pg.khalti?.enabled),
          khaltiLabel: pg.khalti?.label || 'Khalti Digital Wallet',
          khaltiMode: pg.khalti?.mode || 'sandbox',
          khaltiPublicKey: pg.khalti?.publicKey || '',
          khaltiSecretKey: '',
          khaltiHasSecret: Boolean(pg.khalti?.hasSecretKey),
          khaltiSecretMask: pg.khalti?.secretKeyMask || '',
        });
      }
    } catch {
      // handled by interceptor
    }
  }, []);

  useEffect(() => {
    loadAdmin();
  }, [loadAdmin]);

  const handleDownloadReport = async () => {
    setDownloadingReport(true);
    try {
      const { data, headers } = await api.get('/reports/export', {
        params: { period: reportPeriod, date: reportDate },
        responseType: 'blob',
      });
      const url = URL.createObjectURL(data);
      const link = document.createElement('a');
      const filename = headers['content-disposition']?.match(/filename="?([^";]+)"?/i)?.[1];
      link.href = url;
      link.download = filename || `kids-durbar-${reportPeriod}-report-${reportDate}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.success('Report downloaded');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDownloadingReport(false);
    }
  };

  useEffect(() => {
    if (settings) {
      setSettingsDraft({
        storeName: settings.storeName || 'Kids Durbar',
        codShippingCost: settings.codShippingCost ?? 100,
        freeShippingEnabled: settings.freeShippingEnabled ?? false,
        freeShippingThreshold: settings.freeShippingThreshold ?? 1499,
        announcementText: settings.announcementText || '',
        underConstructionEnabled: settings.underConstructionEnabled ?? false,
        underConstructionMessage: settings.underConstructionMessage || "We're making a few improvements. Please check back soon.",
      });
    }
  }, [settings]);

  useEffect(() => {
    const map = {};
    banners.forEach((b) => {
      map[b._id] = { ...b, file: null, preview: b.image?.url || '' };
    });
    setBannerDrafts(map);
  }, [banners]);

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    try {
      const formData = new FormData();
      formData.append('name', newCat.name);
      formData.append('ageRange', newCat.ageRange);
      formData.append('description', newCat.description);
      formData.append('showInMenu', String(newCat.showInMenu));
      formData.append('displayOrder', String(newCat.displayOrder));
      formData.append('subcategories', newCat.subcategories);
      if (newCat.file) formData.append('image', newCat.file);
      await api.post('/categories', formData);
      toast.success('Category created');
      setNewCat({
        name: '',
        ageRange: '1–12 yrs',
        description: '',
        showInMenu: true,
        displayOrder: categories.length,
        file: null,
        subcategories: '',
      });
      refreshStore();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    if (!editingCategory) return;
    try {
      const formData = new FormData();
      formData.append('name', editingCategory.name);
      formData.append('ageRange', editingCategory.ageRange || '');
      formData.append('description', editingCategory.description || '');
      formData.append('showInMenu', String(editingCategory.showInMenu !== false));
      formData.append('displayOrder', String(editingCategory.displayOrder ?? 0));
      formData.append(
        'subcategories',
        JSON.stringify(
          (editingCategory.subcategories || []).map((item, index) =>
            typeof item === 'string'
              ? { name: item, displayOrder: index }
              : { name: item.name, displayOrder: item.displayOrder ?? index }
          )
        )
      );
      if (editingCategory.file) formData.append('image', editingCategory.file);
      await api.put(`/categories/${editingCategory._id}`, formData);
      toast.success('Category and menu updated');
      setEditingCategory(null);
      refreshStore();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDeleteCategory = async (id) => {
    try {
      await api.delete(`/categories/${id}`);
      toast.success('Category deleted');
      refreshStore();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    try {
      await runBusyAction('user:create', async () => {
        await api.post('/users/admin', newUser);
        toast.success('User created');
        setNewUser({ name: '', email: '', phone: '', role: 'customer' });
        await loadAdmin();
      });
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleSaveUser = async (e) => {
    e.preventDefault();
    try {
      await runBusyAction(`user:save:${editingUser._id}`, async () => {
        await api.patch(`/users/${editingUser._id}/admin`, editingUser);
        toast.success('User updated');
        setEditingUser(null);
        await loadAdmin();
      });
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDeleteUser = async (user) => {
    if (!window.confirm(`Delete user ${user.name} (${user.email})? This cannot be undone.`)) return;
    try {
      await runBusyAction(`user:delete:${user._id}`, async () => {
        await api.delete(`/users/${user._id}`);
        toast.success('User deleted');
        if (editingUser?._id === user._id) setEditingUser(null);
        await loadAdmin();
      });
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleToggleUserBlock = async (user) => {
    try {
      await runBusyAction(`user:block:${user._id}`, async () => {
        await api.patch(`/users/${user._id}/block`);
        toast.success(user.isBlocked ? 'User enabled' : 'User disabled');
        await loadAdmin();
      });
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleSaveTestimonial = async (e) => {
    e.preventDefault();
    try {
      if (editingTestimonial) {
        await api.put(`/testimonials/${editingTestimonial}`, newTestimonial);
        toast.success('Homepage review updated');
      } else {
        await api.post('/testimonials', newTestimonial);
        toast.success('Homepage review added');
      }
      setEditingTestimonial(null);
      setNewTestimonial({ name: '', role: 'Parent', city: 'New Delhi', quote: '', rating: 5 });
      refreshStore();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDeleteTestimonial = async (testimonial) => {
    if (!window.confirm(`Delete the homepage review from ${testimonial.name}?`)) return;
    try {
      await api.delete(`/testimonials/${testimonial._id}`);
      if (editingTestimonial === testimonial._id) {
        setEditingTestimonial(null);
        setNewTestimonial({ name: '', role: 'Parent', city: 'New Delhi', quote: '', rating: 5 });
      }
      toast.success('Homepage review deleted');
      refreshStore();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleSaveBanner = async (id) => {
    const d = bannerDrafts[id];
    if (!d) return;
    try {
      await runBusyAction(`banner:save:${id}`, async () => {
        const fd = new FormData();
        fd.append('title', d.title);
        fd.append('subtitle', d.subtitle || '');
        fd.append('ctaLabel', d.ctaLabel || 'Explore Collection');
        fd.append('ctaLink', d.ctaLink || '/shop');
        if (d.file) fd.append('image', d.file);
        const { data } = await api.put(`/banners/${id}`, fd, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 120000 });
        releaseImagePreview(d.preview);
        setBannerDrafts((current) => ({
          ...current,
          [id]: { ...current[id], file: null, preview: data.banner.image?.url || current[id]?.preview || '' },
        }));
        toast.success('Hero banner updated');
        await refreshStore();
      });
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleAddBanner = async (e) => {
    e.preventDefault();
    try {
      await runBusyAction('banner:create', async () => {
        const fd = new FormData();
        fd.append('title', newBanner.title);
        fd.append('subtitle', newBanner.subtitle);
        fd.append('ctaLabel', newBanner.ctaLabel);
        fd.append('ctaLink', newBanner.ctaLink);
        if (newBanner.file) fd.append('image', newBanner.file);
        await api.post('/banners', fd, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 120000 });
        releaseImagePreview(newBanner.preview);
        toast.success('Hero banner added');
        setNewBanner({ title: '', subtitle: '', ctaLabel: 'Explore Collection', ctaLink: '/shop', file: null, preview: '' });
        await refreshStore();
      });
    } catch (err) {
      toast.error(err.message);
    }
  };

  const salesTrend = report?.salesTrend || [];
  const maxRevenue = Math.max(1, ...salesTrend.map((day) => day.revenue));
  const maxOrders = Math.max(1, ...salesTrend.map((day) => day.orders));

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center justify-between gap-3">
          <h1 className="font-display text-2xl font-bold">Kids Durbar Admin Dashboard</h1>
          <NotificationBell />
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {['analytics', 'products', 'categories', 'hero', 'orders', 'users', 'coupons', 'shipping', 'settings'].map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold capitalize whitespace-nowrap ${tab === t ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200'}`}
            >
              {t === 'shipping' ? 'Shipping & Pay' : t}
            </button>
          ))}
        </div>
      </div>

      {tab === 'analytics' && report && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-500">Revenue</p>
              <p className="text-xl font-bold tabular-nums">{formatCurrency(report.kpis.totalRevenue)}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-500">Orders</p>
              <p className="text-xl font-bold tabular-nums">{report.kpis.totalOrders}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-500">Products</p>
              <p className="text-xl font-bold tabular-nums">{report.kpis.productCount}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-500">Customers</p>
              <p className="text-xl font-bold tabular-nums">{report.kpis.customerCount}</p>
            </div>
          </div>

          <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Download sales report</h2>
                <p className="mt-1 text-xs text-slate-500">Choose a date within the period. Weeks run Monday–Sunday; report ranges use UTC.</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="sr-only" htmlFor="report-period">Report period</label>
                <select
                  id="report-period"
                  value={reportPeriod}
                  onChange={(e) => setReportPeriod(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                >
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                  <option value="annual">Annual</option>
                </select>
                <label className="sr-only" htmlFor="report-date">Date within report period</label>
                <input
                  id="report-date"
                  type="date"
                  required
                  value={reportDate}
                  onChange={(e) => setReportDate(e.target.value)}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={handleDownloadReport}
                  disabled={downloadingReport || !reportDate}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:cursor-wait disabled:opacity-60"
                >
                  <Download className="h-3.5 w-3.5" />
                  {downloadingReport ? 'Preparing...' : 'Download CSV'}
                </button>
              </div>
            </div>
          </section>

          <div className="grid gap-4 lg:grid-cols-2">
            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
              <div className="mb-4">
                <h2 className="text-sm font-bold text-slate-900">Revenue trend</h2>
                <p className="mt-1 text-xs text-slate-500">Daily revenue · last 14 days (UTC)</p>
              </div>
              <div className="overflow-x-auto">
                <div className="flex h-40 min-w-[680px] items-end gap-2">
                  {salesTrend.map((day) => {
                    const height = day.revenue > 0 ? Math.max(4, (day.revenue / maxRevenue) * 100) : 0;
                    return (
                      <div key={day.date} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                        <div
                          className="flex h-32 w-full items-end rounded-t bg-slate-50"
                          title={`${day.date}: ${formatCurrency(day.revenue)}`}
                          aria-label={`${day.date}: ${formatCurrency(day.revenue)}`}
                        >
                          <div className="w-full rounded-t bg-emerald-800" style={{ height: `${height}%` }} />
                        </div>
                        <span className="text-[10px] text-slate-500">
                          {new Date(`${day.date}T12:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
              <div className="mb-4">
                <h2 className="text-sm font-bold text-slate-900">Order trend</h2>
                <p className="mt-1 text-xs text-slate-500">Daily orders · last 14 days (UTC)</p>
              </div>
              <div className="overflow-x-auto">
                <div className="flex h-40 min-w-[680px] items-end gap-2">
                  {salesTrend.map((day) => {
                    const height = day.orders > 0 ? Math.max(4, (day.orders / maxOrders) * 100) : 0;
                    return (
                      <div key={day.date} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                        <div
                          className="flex h-32 w-full items-end rounded-t bg-slate-50"
                          title={`${day.date}: ${day.orders} orders`}
                          aria-label={`${day.date}: ${day.orders} orders`}
                        >
                          <div className="w-full rounded-t bg-sky-700" style={{ height: `${height}%` }} />
                        </div>
                        <span className="text-[10px] text-slate-500">
                          {new Date(`${day.date}T12:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          </div>
        </div>
      )}

      {tab === 'products' && (
        <AdminProductsTab
          products={products}
          categories={categories}
          onReload={() => {
            refreshStore();
            loadAdmin();
          }}
        />
      )}

      {tab === 'categories' && (
        <div className="space-y-6">
          <form onSubmit={handleCreateCategory} className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
            <h2 className="text-sm font-bold text-slate-900">Create Category and Menu Link</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input type="text" required placeholder="Category Name" value={newCat.name} onChange={(e) => setNewCat({ ...newCat, name: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2 text-xs" />
              <input type="text" placeholder="Age Range (1–12 yrs)" value={newCat.ageRange} onChange={(e) => setNewCat({ ...newCat, ageRange: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2 text-xs" />
              <input type="text" placeholder="Description" value={newCat.description} onChange={(e) => setNewCat({ ...newCat, description: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2 text-xs" />
            </div>
            <input
              type="text"
              placeholder="Subcategories, comma separated (T-Shirts, Sets & Suits, Jeans)"
              value={newCat.subcategories}
              onChange={(e) => setNewCat({ ...newCat, subcategories: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
            />
            <div className="flex flex-wrap items-center gap-5 text-xs text-slate-700">
              <label className="inline-flex items-center gap-2">
                <input type="checkbox" checked={newCat.showInMenu} onChange={(e) => setNewCat({ ...newCat, showInMenu: e.target.checked })} className="accent-emerald-900" />
                Show in header menu
              </label>
              <label className="inline-flex items-center gap-2">
                Menu position
                <input type="number" min="0" value={newCat.displayOrder} onChange={(e) => setNewCat({ ...newCat, displayOrder: Number(e.target.value) })} className="w-20 rounded-lg border border-slate-200 px-2 py-1.5" />
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 font-semibold hover:bg-slate-50">
                <Upload className="h-3.5 w-3.5" />
                {newCat.file ? newCat.file.name : 'Upload category image'}
                <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => setNewCat({ ...newCat, file: e.target.files?.[0] || null })} />
              </label>
              <button type="submit" className="rounded-lg bg-emerald-900 px-4 py-2 text-xs font-semibold text-white">Create Category</button>
            </div>
          </form>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {categories.map((c) => (
              <div key={c._id} className="rounded-xl border border-slate-200 bg-white p-4 flex items-center gap-3 text-xs">
                {c.image?.url && <img src={c.image.url} alt="" className="h-14 w-14 rounded-lg border border-slate-100 object-cover" />}
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-slate-900">{c.name}</p>
                  <p className="text-slate-500">{c.ageRange} · {c.description}</p>
                  <p className="mt-1 text-slate-500">{c.showInMenu === false ? 'Hidden from header' : `Menu position ${c.displayOrder ?? 0}`}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button type="button" onClick={() => setEditingCategory({ ...c, file: null })} aria-label={`Edit ${c.name}`} className="text-emerald-900 hover:text-emerald-700">
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button type="button" onClick={() => handleDeleteCategory(c._id)} aria-label={`Delete ${c.name}`} className="text-slate-400 hover:text-red-600">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
          {editingCategory && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
              <form onSubmit={handleSaveCategory} className="w-full max-w-xl space-y-4 rounded-2xl bg-white p-6 shadow-2xl">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-lg font-bold text-slate-900">Edit Category Menu</h3>
                  <button type="button" onClick={() => setEditingCategory(null)} aria-label="Close category editor"><X className="h-5 w-5" /></button>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    Category name
                    <input type="text" required value={editingCategory.name} onChange={(e) => setEditingCategory({ ...editingCategory, name: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 font-normal" />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    Age range
                    <input type="text" value={editingCategory.ageRange || ''} onChange={(e) => setEditingCategory({ ...editingCategory, ageRange: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 font-normal" />
                  </label>
                </div>
                <label className="block space-y-1 text-xs font-semibold text-slate-700">
                  Description
                  <textarea rows={2} value={editingCategory.description || ''} onChange={(e) => setEditingCategory({ ...editingCategory, description: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 font-normal" />
                </label>
                <label className="block space-y-1 text-xs font-semibold text-slate-700">
                  Subcategories
                  <input
                    type="text"
                    value={(editingCategory.subcategories || []).map((item) => typeof item === 'string' ? item : item.name).join(', ')}
                    onChange={(e) => setEditingCategory({
                      ...editingCategory,
                      subcategories: e.target.value.split(',').map((name, index) => ({
                        name: name.trim(),
                        slug: name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
                        displayOrder: index,
                      })).filter((item) => item.name),
                    })}
                    placeholder="T-Shirts, Sets & Suits, Jeans"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 font-normal"
                  />
                </label>
                <div className="flex flex-wrap items-center gap-5 text-xs text-slate-700">
                  <label className="inline-flex items-center gap-2">
                    <input type="checkbox" checked={editingCategory.showInMenu !== false} onChange={(e) => setEditingCategory({ ...editingCategory, showInMenu: e.target.checked })} className="accent-emerald-900" />
                    Show in header menu
                  </label>
                  <label className="inline-flex items-center gap-2">
                    Menu position
                    <input type="number" min="0" value={editingCategory.displayOrder ?? 0} onChange={(e) => setEditingCategory({ ...editingCategory, displayOrder: Number(e.target.value) })} className="w-20 rounded-lg border border-slate-200 px-2 py-1.5" />
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 font-semibold hover:bg-slate-50">
                    <Upload className="h-3.5 w-3.5" />
                    {editingCategory.file?.name || 'Upload category image'}
                    <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => setEditingCategory({ ...editingCategory, file: e.target.files?.[0] || null })} />
                  </label>
                  {editingCategory.image?.url && <img src={editingCategory.image.url} alt={`${editingCategory.name} category`} className="h-12 w-12 rounded-lg object-cover" />}
                </div>
                <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
                  <button type="button" onClick={() => setEditingCategory(null)} className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold">Cancel</button>
                  <button type="submit" className="rounded-lg bg-emerald-900 px-4 py-2 text-xs font-semibold text-white">Save Category</button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}

      {tab === 'hero' && (
        <div className="space-y-6">
          {banners.map((b) => {
            const d = bannerDrafts[b._id] || b;
            return (
              <div key={b._id} className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 text-xs">
                <input type="text" value={d.title || ''} onChange={(e) => setBannerDrafts((p) => ({ ...p, [b._id]: { ...d, title: e.target.value } }))} className="w-full rounded-lg border border-slate-200 px-3 py-2 font-semibold" />
                <textarea rows={2} value={d.subtitle || ''} onChange={(e) => setBannerDrafts((p) => ({ ...p, [b._id]: { ...d, subtitle: e.target.value } }))} className="w-full rounded-lg border border-slate-200 px-3 py-2" />
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="space-y-1">
                    <span className="font-semibold text-slate-600">Hero button text</span>
                    <input type="text" value={d.ctaLabel || ''} onChange={(e) => setBannerDrafts((p) => ({ ...p, [b._id]: { ...d, ctaLabel: e.target.value } }))} className="w-full rounded-lg border border-slate-200 px-3 py-2" />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold text-slate-600">Hero button link</span>
                    <input type="text" value={d.ctaLink || ''} onChange={(e) => setBannerDrafts((p) => ({ ...p, [b._id]: { ...d, ctaLink: e.target.value } }))} placeholder="/shop" className="w-full rounded-lg border border-slate-200 px-3 py-2" />
                  </label>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex min-w-0 flex-wrap items-center gap-3">
                    <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2">
                      <Upload className="h-3.5 w-3.5" />
                      <span>{d.file ? d.file.name : 'Choose hero image (JPG, PNG, WEBP; max 5 MB)'}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          if (!file) return;
                          if (file.size > 5 * 1024 * 1024) {
                            toast.error('Hero image must be 5 MB or smaller.');
                            return;
                          }
                          releaseImagePreview(bannerDrafts[b._id]?.preview);
                          const preview = createImagePreview(file);
                          setBannerDrafts((p) => ({
                            ...p,
                            [b._id]: { ...(p[b._id] || b), file, preview },
                          }));
                        }}
                      />
                    </label>
                    {d.preview && <img src={d.preview} alt={`Preview of ${d.title || 'hero slide'}`} className="h-16 w-28 rounded-lg border border-slate-200 object-cover" />}
                  </div>
                  <button
                    type="button"
                    disabled={Boolean(busyActions[`banner:save:${b._id}`])}
                    onClick={() => handleSaveBanner(b._id)}
                    className="inline-flex items-center gap-2 rounded-lg bg-emerald-900 px-4 py-2 font-semibold text-white disabled:opacity-60"
                  >
                    {busyActions[`banner:save:${b._id}`] && <LoaderCircle className="h-4 w-4 animate-spin" />}
                    Save Hero Slide
                  </button>
                </div>
              </div>
            );
          })}

          <form onSubmit={handleAddBanner} className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 text-xs">
            <h3 className="font-bold">Add Hero Slide</h3>
            <input type="text" required placeholder="Hero Heading" value={newBanner.title} onChange={(e) => setNewBanner({ ...newBanner, title: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2" />
            <input type="text" placeholder="Hero Paragraph" value={newBanner.subtitle} onChange={(e) => setNewBanner({ ...newBanner, subtitle: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2" />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="space-y-1">
                <span className="font-semibold text-slate-600">Hero button text</span>
                <input type="text" value={newBanner.ctaLabel} onChange={(e) => setNewBanner({ ...newBanner, ctaLabel: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2" />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-600">Hero button link</span>
                <input type="text" value={newBanner.ctaLink} onChange={(e) => setNewBanner({ ...newBanner, ctaLink: e.target.value })} placeholder="/shop" className="w-full rounded-lg border border-slate-200 px-3 py-2" />
              </label>
            </div>
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2">
                  <Upload className="h-3.5 w-3.5" />
                  <span>{newBanner.file ? newBanner.file.name : 'Choose hero image (JPG, PNG, WEBP; max 5 MB)'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    required
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (!file) return;
                      if (file.size > 5 * 1024 * 1024) {
                        toast.error('Hero image must be 5 MB or smaller.');
                        return;
                      }
                      releaseImagePreview(newBanner.preview);
                      const preview = createImagePreview(file);
                      setNewBanner((current) => ({ ...current, file, preview }));
                    }}
                  />
                </label>
                {newBanner.preview && <img src={newBanner.preview} alt="New hero image preview" className="h-16 w-28 rounded-lg border border-slate-200 object-cover" />}
              </div>
              <button type="submit" disabled={Boolean(busyActions['banner:create'])} className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 font-semibold text-white disabled:opacity-60">
                {busyActions['banner:create'] && <LoaderCircle className="h-4 w-4 animate-spin" />}
                Add Hero Slide
              </button>
            </div>
          </form>

          <form onSubmit={handleSaveTestimonial} className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 text-xs">
            <h3 className="font-bold">{editingTestimonial ? 'Edit Homepage Review' : 'Add Parent Review'} ({testimonials.length} active)</h3>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <input type="text" required placeholder="Parent Name" value={newTestimonial.name} onChange={(e) => setNewTestimonial({ ...newTestimonial, name: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2" />
              <input type="text" placeholder="Role" value={newTestimonial.role} onChange={(e) => setNewTestimonial({ ...newTestimonial, role: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2" />
              <input type="text" placeholder="City" value={newTestimonial.city} onChange={(e) => setNewTestimonial({ ...newTestimonial, city: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2" />
              <select value={newTestimonial.rating} onChange={(e) => setNewTestimonial({ ...newTestimonial, rating: Number(e.target.value) })} className="rounded-lg border border-slate-200 bg-white px-3 py-2">
                {[5, 4, 3, 2, 1].map((rating) => <option key={rating} value={rating}>{rating} / 5 stars</option>)}
              </select>
            </div>
            <textarea required rows={2} placeholder="Review Quote" value={newTestimonial.quote} onChange={(e) => setNewTestimonial({ ...newTestimonial, quote: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2" />
            <div className="flex gap-2">
              <button type="submit" className="rounded-lg bg-emerald-900 px-4 py-2 font-semibold text-white">{editingTestimonial ? 'Save Changes' : 'Add Review'}</button>
              {editingTestimonial && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingTestimonial(null);
                    setNewTestimonial({ name: '', role: 'Parent', city: 'New Delhi', quote: '', rating: 5 });
                  }}
                  className="rounded-lg border border-slate-200 px-4 py-2 font-semibold"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
          <div className="space-y-3">
            {testimonials.map((testimonial) => (
              <div key={testimonial._id} className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 text-xs sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                  <p className="font-bold text-slate-900">{testimonial.name} · {testimonial.rating}/5</p>
                  <p className="text-slate-500">{[testimonial.role, testimonial.city].filter(Boolean).join(' · ')}</p>
                  <p className="text-slate-700">{testimonial.quote}</p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingTestimonial(testimonial._id);
                      setNewTestimonial({
                        name: testimonial.name || '',
                        role: testimonial.role || '',
                        city: testimonial.city || '',
                        quote: testimonial.quote || '',
                        rating: testimonial.rating || 5,
                      });
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Edit3 className="h-3.5 w-3.5" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteTestimonial(testimonial)}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-100 px-3 py-2 font-semibold text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Hero Highlight Tags CRUD */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4 text-xs">
            <h3 className="font-bold text-sm text-slate-900">Homepage Highlight Tags (Below Hero)</h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await runBusyAction('hero-tag:create', async () => {
                    await api.post('/settings/hero-tags', newHeroTag);
                    toast.success('Hero tag added');
                    setNewHeroTag({ title: '', subtitle: '', icon: 'truck', active: true });
                    await refreshStore();
                  });
                } catch (err) {
                  toast.error(err.message);
                }
              }}
              className="grid grid-cols-1 sm:grid-cols-4 gap-3"
            >
              <input type="text" required placeholder="Title" value={newHeroTag.title} onChange={(e) => setNewHeroTag({ ...newHeroTag, title: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2" />
              <input type="text" required placeholder="Subtitle" value={newHeroTag.subtitle} onChange={(e) => setNewHeroTag({ ...newHeroTag, subtitle: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2" />
              <select value={newHeroTag.icon} onChange={(e) => setNewHeroTag({ ...newHeroTag, icon: e.target.value })} className="rounded-lg border border-slate-200 bg-white px-3 py-2">
                <option value="truck">Truck</option>
                <option value="shield">Shield</option>
                <option value="file">Invoice</option>
                <option value="refresh">Exchange</option>
                <option value="tag">Tag</option>
                <option value="star">Star</option>
                <option value="wallet">Wallet</option>
                <option value="package">Package</option>
              </select>
              <button type="submit" disabled={Boolean(busyActions['hero-tag:create'])} className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-900 px-4 py-2 font-semibold text-white disabled:opacity-60">
                {busyActions['hero-tag:create'] && <LoaderCircle className="h-4 w-4 animate-spin" />}
                Add Tag
              </button>
            </form>

            {editingHeroTag && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    await runBusyAction(`hero-tag:save:${editingHeroTag.id}`, async () => {
                      await api.put(`/settings/hero-tags/${editingHeroTag.id}`, editingHeroTag);
                      toast.success('Hero tag updated');
                      setEditingHeroTag(null);
                      await refreshStore();
                    });
                  } catch (err) {
                    toast.error(err.message);
                  }
                }}
                className="grid grid-cols-1 sm:grid-cols-4 gap-3 rounded-lg border border-emerald-200 bg-emerald-50/50 p-3"
              >
                <input type="text" required value={editingHeroTag.title} onChange={(e) => setEditingHeroTag({ ...editingHeroTag, title: e.target.value })} className="rounded-lg border border-slate-200 bg-white px-3 py-2" />
                <input type="text" required value={editingHeroTag.subtitle} onChange={(e) => setEditingHeroTag({ ...editingHeroTag, subtitle: e.target.value })} className="rounded-lg border border-slate-200 bg-white px-3 py-2" />
                <select value={editingHeroTag.icon} onChange={(e) => setEditingHeroTag({ ...editingHeroTag, icon: e.target.value })} className="rounded-lg border border-slate-200 bg-white px-3 py-2">
                  <option value="truck">Truck</option>
                  <option value="shield">Shield</option>
                  <option value="file">Invoice</option>
                  <option value="refresh">Exchange</option>
                  <option value="tag">Tag</option>
                  <option value="star">Star</option>
                  <option value="wallet">Wallet</option>
                  <option value="package">Package</option>
                </select>
                <div className="flex gap-2">
                  <button type="submit" disabled={Boolean(busyActions[`hero-tag:save:${editingHeroTag.id}`])} className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-emerald-900 px-3 py-2 font-semibold text-white disabled:opacity-60">
                    {busyActions[`hero-tag:save:${editingHeroTag.id}`] && <LoaderCircle className="h-4 w-4 animate-spin" />}
                    Save
                  </button>
                  <button type="button" onClick={() => setEditingHeroTag(null)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 font-semibold">Cancel</button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {allHeroTags.map((tag) => (
                <div key={tag.id} className="rounded-lg border border-slate-200 p-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900 truncate">{tag.title}</p>
                    <p className="text-slate-500 truncate">{tag.subtitle}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button type="button" onClick={() => setEditingHeroTag({ ...tag })} className="rounded border border-slate-200 px-2 py-1 font-semibold">Edit</button>
                    <button
                      type="button"
                      disabled={Boolean(busyActions[`hero-tag:toggle:${tag.id}`])}
                      onClick={async () => {
                        try {
                          await runBusyAction(`hero-tag:toggle:${tag.id}`, async () => {
                            await api.put(`/settings/hero-tags/${tag.id}`, { active: !tag.active });
                            await refreshStore();
                          });
                        } catch (err) {
                          toast.error(err.message);
                        }
                      }}
                      className={`inline-flex items-center gap-1 rounded px-2 py-1 font-semibold disabled:opacity-60 ${tag.active ? 'bg-emerald-50 text-emerald-900' : 'bg-slate-100 text-slate-500'}`}
                    >
                      {busyActions[`hero-tag:toggle:${tag.id}`] && <LoaderCircle className="h-3 w-3 animate-spin" />}
                      {tag.active ? 'Active' : 'Hidden'}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await runBusyAction(`hero-tag:delete:${tag.id}`, async () => {
                            await api.delete(`/settings/hero-tags/${tag.id}`);
                            toast.success('Hero tag deleted');
                            await refreshStore();
                          });
                        } catch (err) {
                          toast.error(err.message);
                        }
                      }}
                      disabled={Boolean(busyActions[`hero-tag:delete:${tag.id}`])}
                      className="rounded border border-red-100 bg-red-50 p-1.5 text-red-700 disabled:opacity-60"
                    >
                      {busyActions[`hero-tag:delete:${tag.id}`] ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'orders' && <AdminOrdersTab orders={orders} onReload={loadAdmin} />}

      {tab === 'users' && (
        <div className="space-y-6">
          <form onSubmit={handleCreateUser} className="rounded-xl border border-slate-200 bg-white p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 text-xs">
            <input type="text" required placeholder="Name" value={newUser.name} onChange={(e) => setNewUser({ ...newUser, name: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2" />
            <input type="email" required placeholder="Email" value={newUser.email} onChange={(e) => setNewUser({ ...newUser, email: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2" />
            <input type="tel" placeholder="Phone" value={newUser.phone} onChange={(e) => setNewUser({ ...newUser, phone: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2" />
            <select value={newUser.role} onChange={(e) => setNewUser({ ...newUser, role: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2 bg-white">
              <option value="customer">Customer</option>
              <option value="admin">Admin</option>
            </select>
            <button type="submit" disabled={Boolean(busyActions['user:create'])} className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-900 px-4 py-2 font-semibold text-white disabled:opacity-60">
              {busyActions['user:create'] && <LoaderCircle className="h-4 w-4 animate-spin" />}
              Create User
            </button>
          </form>
          {editingUser && (
            <form onSubmit={handleSaveUser} className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
              <input required value={editingUser.name} onChange={(e) => setEditingUser({ ...editingUser, name: e.target.value })} placeholder="Name" className="rounded-lg border border-slate-200 bg-white px-3 py-2" />
              <input value={editingUser.email} readOnly aria-label="User email (read only)" className="rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-slate-500" />
              <input type="tel" value={editingUser.phone || ''} onChange={(e) => setEditingUser({ ...editingUser, phone: e.target.value })} placeholder="Phone" className="rounded-lg border border-slate-200 bg-white px-3 py-2" />
              <select
                value={editingUser.role}
                disabled={editingUser.email?.toLowerCase() === 'adhikaripradeep11@gmail.com'}
                onChange={(e) => setEditingUser({ ...editingUser, role: e.target.value })}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 disabled:opacity-60"
              >
                <option value="customer">Customer</option>
                <option value="admin">Admin</option>
              </select>
              <div className="flex justify-end gap-2 sm:col-span-4">
                <button type="button" onClick={() => setEditingUser(null)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 font-semibold">Cancel</button>
                <button type="submit" disabled={Boolean(busyActions[`user:save:${editingUser._id}`])} className="inline-flex items-center gap-2 rounded-lg bg-emerald-900 px-4 py-2 font-semibold text-white disabled:opacity-60">
                  {busyActions[`user:save:${editingUser._id}`] && <LoaderCircle className="h-4 w-4 animate-spin" />}
                  Save User
                </button>
              </div>
            </form>
          )}
          <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100 text-xs">
            {users.map((u) => (
              <div key={u._id} className="p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-bold text-slate-900">{u.name} ({u.role})</p>
                  <p className="text-slate-500">{u.email}{u.phone ? ` · ${u.phone}` : ''}{u.isBlocked ? ' · Disabled' : ''}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => setEditingUser({ ...u })} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 font-semibold hover:bg-slate-50">
                    <Edit3 className="h-3.5 w-3.5" /> Edit
                  </button>
                  {u.email?.toLowerCase() !== 'adhikaripradeep11@gmail.com' && u._id !== currentAdmin?._id && (
                    <>
                      <button
                        type="button"
                        disabled={Boolean(busyActions[`user:block:${u._id}`])}
                        onClick={() => handleToggleUserBlock(u)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 font-semibold disabled:opacity-60"
                      >
                        {busyActions[`user:block:${u._id}`] && <LoaderCircle className="h-3.5 w-3.5 animate-spin" />}
                        {u.isBlocked ? 'Enable' : 'Disable'}
                      </button>
                        <button
                          type="button"
                          disabled={Boolean(busyActions[`user:delete:${u._id}`])}
                          onClick={() => handleDeleteUser(u)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-red-100 px-3 py-1.5 font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
                        >
                          {busyActions[`user:delete:${u._id}`] ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                          Delete
                        </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      {tab === 'coupons' && (
        <div className="space-y-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await api.post('/coupons', {
                  ...newCoupon,
                  code: newCoupon.code.trim().toUpperCase(),
                  value: Number(newCoupon.value),
                  minOrderAmount: Number(newCoupon.minOrderAmount || 0),
                });
                toast.success('Coupon created');
                setNewCoupon({ code: '', type: 'percent', value: '15', minOrderAmount: '999' });
                loadAdmin();
              } catch (err) {
                toast.error(err.message);
              }
            }}
            className="rounded-xl border border-slate-200 bg-white p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 text-xs"
          >
            <input type="text" required placeholder="CODE" value={newCoupon.code} onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2 font-mono uppercase" />
            <select value={newCoupon.type} onChange={(e) => setNewCoupon({ ...newCoupon, type: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2 bg-white">
              <option value="percent">Percent (%)</option>
              <option value="fixed">Fixed (NPR)</option>
            </select>
            <input type="number" required placeholder="Value" value={newCoupon.value} onChange={(e) => setNewCoupon({ ...newCoupon, value: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2" />
            <input type="number" placeholder="Min Order (NPR)" value={newCoupon.minOrderAmount} onChange={(e) => setNewCoupon({ ...newCoupon, minOrderAmount: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2" />
            <button type="submit" className="rounded-lg bg-emerald-900 px-4 py-2 font-semibold text-white">Add Coupon</button>
          </form>

          {editingCoupon && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await api.put(`/coupons/${editingCoupon._id}`, editingCoupon);
                  toast.success('Coupon updated');
                  setEditingCoupon(null);
                  loadAdmin();
                } catch (err) {
                  toast.error(err.message);
                }
              }}
              className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 text-xs"
            >
              <input type="text" required value={editingCoupon.code} onChange={(e) => setEditingCoupon({ ...editingCoupon, code: e.target.value.toUpperCase() })} className="rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono uppercase" />
              <select value={editingCoupon.type} onChange={(e) => setEditingCoupon({ ...editingCoupon, type: e.target.value })} className="rounded-lg border border-slate-200 bg-white px-3 py-2">
                <option value="percent">Percent (%)</option>
                <option value="fixed">Fixed (NPR)</option>
              </select>
              <input type="number" required value={editingCoupon.value} onChange={(e) => setEditingCoupon({ ...editingCoupon, value: Number(e.target.value) })} className="rounded-lg border border-slate-200 bg-white px-3 py-2" />
              <input type="number" value={editingCoupon.minOrderAmount} onChange={(e) => setEditingCoupon({ ...editingCoupon, minOrderAmount: Number(e.target.value) })} className="rounded-lg border border-slate-200 bg-white px-3 py-2" />
              <div className="flex gap-2">
                <button type="submit" className="flex-1 rounded-lg bg-emerald-900 px-3 py-2 font-semibold text-white">Save</button>
                <button type="button" onClick={() => setEditingCoupon(null)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 font-semibold">Cancel</button>
              </div>
            </form>
          )}

          <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100 text-xs">
            {coupons.map((c) => (
              <div key={c._id} className="p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="font-mono font-bold text-slate-900">{c.code}</p>
                  <p className="text-slate-500">
                    {c.type === 'percent' ? `${c.value}% off` : `${formatCurrency(c.value)} off`} · Min {formatCurrency(c.minOrderAmount)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => setEditingCoupon({ ...c })} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 font-semibold">
                    <Edit3 className="h-3.5 w-3.5" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await api.patch(`/coupons/${c._id}/toggle`);
                      loadAdmin();
                    }}
                    className={`rounded-lg px-3 py-1.5 font-semibold ${c.isActive ? 'bg-emerald-50 text-emerald-900' : 'bg-slate-100 text-slate-500'}`}
                  >
                    {c.isActive ? 'Active' : 'Paused'}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await api.delete(`/coupons/${c._id}`);
                      toast.success('Coupon deleted');
                      loadAdmin();
                    }}
                    className="rounded-lg border border-red-100 bg-red-50 px-2.5 py-1.5 text-red-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'shipping' && (
        <div className="space-y-8">
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-900">Shipping Tiers Management</h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await api.post('/shipping/rates', {
                    title: newTier.title.trim(),
                    regions: newTier.regions.trim(),
                    rate: Number(newTier.rate || 0),
                    estimatedDays: newTier.estimatedDays.trim(),
                    supportedPayments: newTier.supportedPayments,
                  });
                  toast.success('Shipping tier added');
                  setNewTier({
                    title: '',
                    regions: 'Nepal Nationwide',
                    rate: '100',
                    estimatedDays: '2–5 business days',
                    supportedPayments: ['COD', 'ESEWA', 'KHALTI'],
                  });
                  loadAdmin();
                  refreshStore();
                } catch (err) {
                  toast.error(err.message);
                }
              }}
              className="grid grid-cols-1 sm:grid-cols-6 gap-3 text-xs items-end"
            >
              <input type="text" required placeholder="Tier Name (e.g. Kathmandu Express)" value={newTier.title} onChange={(e) => setNewTier({ ...newTier, title: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2 sm:col-span-2" />
              <input type="text" placeholder="Regions" value={newTier.regions} onChange={(e) => setNewTier({ ...newTier, regions: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2" />
              <input type="number" min={0} required placeholder="Rate (NPR)" value={newTier.rate} onChange={(e) => setNewTier({ ...newTier, rate: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2" />
              <input type="text" placeholder="Delivery Window" value={newTier.estimatedDays} onChange={(e) => setNewTier({ ...newTier, estimatedDays: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2" />
              <button type="submit" className="rounded-lg bg-emerald-900 px-4 py-2 font-semibold text-white">Add Tier</button>
              <div className="sm:col-span-6 flex flex-wrap gap-4 pt-1">
                {['COD', 'ESEWA', 'KHALTI'].map((pm) => {
                  const checked = newTier.supportedPayments.includes(pm);
                  return (
                    <label key={pm} className="inline-flex items-center gap-1.5 text-slate-700 font-medium">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => {
                          const next = checked
                            ? newTier.supportedPayments.filter((x) => x !== pm)
                            : [...newTier.supportedPayments, pm];
                          if (next.length > 0) setNewTier({ ...newTier, supportedPayments: next });
                        }}
                        className="accent-emerald-900"
                      />
                      <span>{pm === 'COD' ? 'Cash on Delivery' : pm === 'ESEWA' ? 'eSewa' : 'Khalti'}</span>
                    </label>
                  );
                })}
              </div>
            </form>

            {editingTier && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    await api.put(`/shipping/rates/${editingTier._id}`, editingTier);
                    toast.success('Shipping tier updated');
                    setEditingTier(null);
                    loadAdmin();
                    refreshStore();
                  } catch (err) {
                    toast.error(err.message);
                  }
                }}
                className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 grid grid-cols-1 sm:grid-cols-6 gap-3 text-xs items-end"
              >
                <input type="text" required value={editingTier.title} onChange={(e) => setEditingTier({ ...editingTier, title: e.target.value })} className="rounded-lg border border-slate-200 bg-white px-3 py-2 sm:col-span-2" />
                <input type="text" value={editingTier.regions || ''} onChange={(e) => setEditingTier({ ...editingTier, regions: e.target.value })} className="rounded-lg border border-slate-200 bg-white px-3 py-2" />
                <input type="number" min={0} required value={editingTier.rate} onChange={(e) => setEditingTier({ ...editingTier, rate: Number(e.target.value) })} className="rounded-lg border border-slate-200 bg-white px-3 py-2" />
                <input type="text" value={editingTier.estimatedDays || ''} onChange={(e) => setEditingTier({ ...editingTier, estimatedDays: e.target.value })} className="rounded-lg border border-slate-200 bg-white px-3 py-2" />
                <div className="flex gap-2">
                  <button type="submit" className="flex-1 rounded-lg bg-emerald-900 px-3 py-2 font-semibold text-white">Save</button>
                  <button type="button" onClick={() => setEditingTier(null)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 font-semibold">Cancel</button>
                </div>
                <div className="sm:col-span-6 flex flex-wrap gap-4 pt-1">
                  {['COD', 'ESEWA', 'KHALTI'].map((pm) => {
                    const list = editingTier.supportedPayments || ['COD', 'ESEWA', 'KHALTI'];
                    const checked = list.includes(pm);
                    return (
                      <label key={pm} className="inline-flex items-center gap-1.5 text-slate-700 font-medium">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => {
                            const next = checked ? list.filter((x) => x !== pm) : [...list, pm];
                            if (next.length > 0) setEditingTier({ ...editingTier, supportedPayments: next });
                          }}
                          className="accent-emerald-900"
                        />
                        <span>{pm === 'COD' ? 'Cash on Delivery' : pm === 'ESEWA' ? 'eSewa' : 'Khalti'}</span>
                      </label>
                    );
                  })}
                </div>
              </form>
            )}

            <div className="divide-y divide-slate-100 text-xs">
              {shippingRates.map((tier) => (
                <div key={tier._id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">{tier.title}</span>
                      <span className="font-mono font-semibold text-emerald-900">{formatCurrency(tier.rate)}</span>
                      <span className={`px-2 py-0.5 rounded font-semibold ${tier.isActive ? 'bg-emerald-50 text-emerald-900' : 'bg-slate-100 text-slate-500'}`}>
                        {tier.isActive ? 'Enabled' : 'Disabled'}
                      </span>
                    </div>
                    <p className="text-slate-500 mt-0.5">{tier.regions || 'Nepal Nationwide'} · {tier.estimatedDays}</p>
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      {(tier.supportedPayments || ['COD', 'ESEWA', 'KHALTI']).map((pm) => (
                        <span key={pm} className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                          {pm === 'COD' ? 'COD' : pm === 'ESEWA' ? 'eSewa' : 'Khalti'}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => setEditingTier({ ...tier })} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 font-semibold">
                      <Edit3 className="h-3.5 w-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await api.patch(`/shipping/rates/${tier._id}`);
                        loadAdmin();
                        refreshStore();
                      }}
                      className={`rounded-lg px-3 py-1.5 font-semibold ${tier.isActive ? 'bg-emerald-50 text-emerald-900' : 'bg-slate-100 text-slate-600'}`}
                    >
                      {tier.isActive ? 'Disable' : 'Enable'}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await api.delete(`/shipping/rates/${tier._id}`);
                        toast.success('Shipping tier deleted');
                        loadAdmin();
                        refreshStore();
                      }}
                      className="rounded-lg border border-red-100 bg-red-50 px-2.5 py-1.5 text-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await api.put('/settings/payment-gateways', {
                  codEnabled: gatewayForm.codEnabled,
                  esewa: {
                    enabled: gatewayForm.esewaEnabled,
                    label: gatewayForm.esewaLabel,
                    mode: gatewayForm.esewaMode,
                    merchantCode: gatewayForm.esewaMerchantCode,
                    publicKey: gatewayForm.esewaPublicKey,
                    ...(gatewayForm.esewaSecretKey ? { secretKey: gatewayForm.esewaSecretKey } : {}),
                  },
                  khalti: {
                    enabled: gatewayForm.khaltiEnabled,
                    label: gatewayForm.khaltiLabel,
                    mode: gatewayForm.khaltiMode,
                    publicKey: gatewayForm.khaltiPublicKey,
                    ...(gatewayForm.khaltiSecretKey ? { secretKey: gatewayForm.khaltiSecretKey } : {}),
                  },
                });
                toast.success('Payment gateway keys saved');
                loadAdmin();
                refreshStore();
              } catch (err) {
                toast.error(err.message);
              }
            }}
            className="rounded-xl border border-slate-200 bg-white p-5 space-y-5 text-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-slate-900">Payment Gateways (COD, eSewa &amp; Khalti)</h2>
              <label className="inline-flex items-center gap-2 font-semibold text-slate-800">
                <input type="checkbox" checked={gatewayForm.codEnabled} onChange={(e) => setGatewayForm({ ...gatewayForm, codEnabled: e.target.checked })} className="accent-emerald-900" />
                <span>Enable Cash on Delivery</span>
              </label>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="inline-flex items-center gap-2 font-bold text-sm text-slate-900">
                    <input type="checkbox" checked={gatewayForm.esewaEnabled} onChange={(e) => setGatewayForm({ ...gatewayForm, esewaEnabled: e.target.checked })} className="accent-emerald-900" />
                    <span>Enable eSewa</span>
                  </label>
                  <select value={gatewayForm.esewaMode} onChange={(e) => setGatewayForm({ ...gatewayForm, esewaMode: e.target.value })} className="rounded-lg border border-slate-200 px-2.5 py-1 bg-white">
                    <option value="sandbox">Sandbox</option>
                    <option value="live">Live Production</option>
                  </select>
                </div>
                <input type="text" placeholder="Display Label" value={gatewayForm.esewaLabel} onChange={(e) => setGatewayForm({ ...gatewayForm, esewaLabel: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2" />
                <input type="text" placeholder="Merchant / Product Code" value={gatewayForm.esewaMerchantCode} onChange={(e) => setGatewayForm({ ...gatewayForm, esewaMerchantCode: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono" />
                <input type="text" placeholder="Public Key (optional)" value={gatewayForm.esewaPublicKey} onChange={(e) => setGatewayForm({ ...gatewayForm, esewaPublicKey: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono" />
                <input type="password" autoComplete="new-password" placeholder={gatewayForm.esewaHasSecret ? `Saved (${gatewayForm.esewaSecretMask}) — enter new key to replace` : 'eSewa Secret Key'} value={gatewayForm.esewaSecretKey} onChange={(e) => setGatewayForm({ ...gatewayForm, esewaSecretKey: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono" />
              </div>

              <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="inline-flex items-center gap-2 font-bold text-sm text-slate-900">
                    <input type="checkbox" checked={gatewayForm.khaltiEnabled} onChange={(e) => setGatewayForm({ ...gatewayForm, khaltiEnabled: e.target.checked })} className="accent-emerald-900" />
                    <span>Enable Khalti</span>
                  </label>
                  <select value={gatewayForm.khaltiMode} onChange={(e) => setGatewayForm({ ...gatewayForm, khaltiMode: e.target.value })} className="rounded-lg border border-slate-200 px-2.5 py-1 bg-white">
                    <option value="sandbox">Sandbox</option>
                    <option value="live">Live Production</option>
                  </select>
                </div>
                <input type="text" placeholder="Display Label" value={gatewayForm.khaltiLabel} onChange={(e) => setGatewayForm({ ...gatewayForm, khaltiLabel: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2" />
                <input type="text" placeholder="Khalti Live Public Key" value={gatewayForm.khaltiPublicKey} onChange={(e) => setGatewayForm({ ...gatewayForm, khaltiPublicKey: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono" />
                <input type="password" autoComplete="new-password" placeholder={gatewayForm.khaltiHasSecret ? `Saved (${gatewayForm.khaltiSecretMask}) — enter new key to replace` : 'Khalti Live Secret Key'} value={gatewayForm.khaltiSecretKey} onChange={(e) => setGatewayForm({ ...gatewayForm, khaltiSecretKey: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono" />
              </div>
            </div>

            <button type="submit" className="rounded-lg bg-emerald-900 px-5 py-2.5 text-xs font-semibold text-white">Save Payment Gateways</button>
          </form>

          {/* Courier Partners CRUD */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4 text-xs">
            <h2 className="font-display text-lg font-bold text-slate-900">Courier Partners (Footer Logistics Strip)</h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const fd = new FormData();
                fd.append('name', newCourier.name);
                fd.append('tagline', newCourier.tagline);
                fd.append('website', newCourier.website);
                if (newCourier.file) fd.append('logo', newCourier.file);
                else if (newCourier.logo) fd.append('logo', newCourier.logo);
                await api.post('/settings/couriers', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
                toast.success('Courier partner added');
                setNewCourier({ name: '', tagline: 'Express Logistics Partner', logo: '', website: '', file: null });
                refreshStore();
              }}
              className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/70 p-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input type="text" required placeholder="Courier Name (e.g. Nepal Can Move)" value={newCourier.name} onChange={(e) => setNewCourier({ ...newCourier, name: e.target.value })} className="rounded-lg border border-slate-200 bg-white px-3 py-2" />
                <input type="text" placeholder="Tagline" value={newCourier.tagline} onChange={(e) => setNewCourier({ ...newCourier, tagline: e.target.value })} className="rounded-lg border border-slate-200 bg-white px-3 py-2" />
                <input type="text" placeholder="Logo URL (optional)" value={newCourier.logo} onChange={(e) => setNewCourier({ ...newCourier, logo: e.target.value })} className="rounded-lg border border-slate-200 bg-white px-3 py-2" />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 cursor-pointer font-semibold">
                  <Upload className="h-3.5 w-3.5" />
                  <span>{newCourier.file ? newCourier.file.name : 'Upload Courier Logo'}</span>
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => setNewCourier({ ...newCourier, file: e.target.files?.[0] || null })} />
                </label>
                <button type="submit" className="rounded-lg bg-emerald-900 px-4 py-2 font-semibold text-white">Add Courier</button>
              </div>
            </form>

            {editingCourier && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const fd = new FormData();
                  fd.append('name', editingCourier.name);
                  fd.append('tagline', editingCourier.tagline || '');
                  fd.append('website', editingCourier.website || '');
                  if (editingCourier.file) fd.append('logo', editingCourier.file);
                  else fd.append('logo', editingCourier.logo || '');
                  await api.put(`/settings/couriers/${editingCourier.id}`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
                  toast.success('Courier partner updated');
                  setEditingCourier(null);
                  refreshStore();
                }}
                className="space-y-3 rounded-lg border border-emerald-200 bg-emerald-50/50 p-4"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-emerald-950">Edit Courier: {editingCourier.name}</h3>
                  <button type="button" onClick={() => setEditingCourier(null)}><X className="h-4 w-4 text-slate-500" /></button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input type="text" required value={editingCourier.name} onChange={(e) => setEditingCourier({ ...editingCourier, name: e.target.value })} className="rounded-lg border border-slate-200 bg-white px-3 py-2" />
                  <input type="text" value={editingCourier.tagline || ''} onChange={(e) => setEditingCourier({ ...editingCourier, tagline: e.target.value })} className="rounded-lg border border-slate-200 bg-white px-3 py-2" />
                  <input type="text" placeholder="Logo URL" value={editingCourier.logo || ''} onChange={(e) => setEditingCourier({ ...editingCourier, logo: e.target.value })} className="rounded-lg border border-slate-200 bg-white px-3 py-2" />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 cursor-pointer font-semibold">
                    <Upload className="h-3.5 w-3.5" />
                    <span>{editingCourier.file ? editingCourier.file.name : 'Replace Logo File'}</span>
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => setEditingCourier({ ...editingCourier, file: e.target.files?.[0] || null })} />
                  </label>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => setEditingCourier(null)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 font-semibold">Cancel</button>
                    <button type="submit" className="rounded-lg bg-emerald-900 px-4 py-2 font-semibold text-white">Save Courier</button>
                  </div>
                </div>
              </form>
            )}

            <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
              {allCourierPartners.map((c) => (
                <div key={c.id} className="p-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-10 w-12 rounded border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden">
                      {c.logo ? (
                        <img src={c.logo} alt={c.name} referrerPolicy="no-referrer" className="h-8 w-10 object-contain" />
                      ) : (
                        <Truck className="h-4 w-4 text-emerald-900" />
                      )}
                    </div>
                    <div>
                      <p className="font-bold text-slate-900">{c.name}</p>
                      <p className="text-slate-500">{c.tagline}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => setEditingCourier({ ...c, file: null })} className="rounded border border-slate-200 px-2.5 py-1.5 font-semibold">Edit</button>
                    <button
                      type="button"
                      onClick={async () => {
                        await api.put(`/settings/couriers/${c.id}`, { active: !c.active });
                        refreshStore();
                      }}
                      className={`rounded px-2.5 py-1.5 font-semibold ${c.active ? 'bg-emerald-50 text-emerald-900' : 'bg-slate-100 text-slate-500'}`}
                    >
                      {c.active ? 'Visible' : 'Hidden'}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await api.delete(`/settings/couriers/${c.id}`);
                        toast.success('Courier deleted');
                        refreshStore();
                      }}
                      className="rounded border border-red-100 bg-red-50 p-1.5 text-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'settings' && (
        <div className="space-y-6 max-w-2xl">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await api.put('/settings', settingsDraft);
                toast.success('Store & shipping settings saved');
                refreshStore();
              } catch (err) {
                toast.error(err.message);
              }
            }}
            className="rounded-xl border border-slate-200 bg-white p-6 space-y-4 text-sm"
          >
            <h2 className="font-display text-lg font-bold text-slate-900">Store &amp; Cash on Delivery Shipping</h2>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">Store Name</label>
              <input type="text" value={settingsDraft.storeName} onChange={(e) => setSettingsDraft({ ...settingsDraft, storeName: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2" />
            </div>
            <label className="flex items-center gap-2 text-sm font-medium text-slate-800">
              <input type="checkbox" checked={settingsDraft.freeShippingEnabled} onChange={(e) => setSettingsDraft({ ...settingsDraft, freeShippingEnabled: e.target.checked })} className="accent-emerald-900" />
              <span>Make All Shipping Free (NPR 0 on all COD orders)</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">COD Shipping Cost (NPR)</label>
                <input type="number" min={0} disabled={settingsDraft.freeShippingEnabled} value={settingsDraft.freeShippingEnabled ? 0 : settingsDraft.codShippingCost} onChange={(e) => setSettingsDraft({ ...settingsDraft, codShippingCost: Math.max(0, Number(e.target.value)) })} className="w-full rounded-lg border border-slate-200 px-3 py-2 disabled:opacity-60" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">Free Shipping Threshold (NPR)</label>
                <input type="number" min={0} disabled={settingsDraft.freeShippingEnabled} value={settingsDraft.freeShippingThreshold} onChange={(e) => setSettingsDraft({ ...settingsDraft, freeShippingThreshold: Math.max(0, Number(e.target.value)) })} className="w-full rounded-lg border border-slate-200 px-3 py-2 disabled:opacity-60" />
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">Announcement Banner</label>
              <input type="text" value={settingsDraft.announcementText} onChange={(e) => setSettingsDraft({ ...settingsDraft, announcementText: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2" />
            </div>
            <div className="space-y-3 rounded-lg border border-amber-200 bg-amber-50 p-4">
              <label className="flex items-center gap-2 text-sm font-medium text-slate-800">
                <input
                  type="checkbox"
                  checked={settingsDraft.underConstructionEnabled}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, underConstructionEnabled: e.target.checked })}
                  className="accent-emerald-900"
                />
                <span>Enable Under Construction mode</span>
              </label>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700" htmlFor="under-construction-message">Storefront message</label>
                <input
                  id="under-construction-message"
                  type="text"
                  maxLength={200}
                  value={settingsDraft.underConstructionMessage}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, underConstructionMessage: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <p className="text-xs text-slate-600">Visitors will see this message instead of the storefront while the mode is enabled. The admin portal remains accessible.</p>
            </div>
            <button type="submit" className="rounded-lg bg-emerald-900 px-5 py-2.5 text-xs font-semibold text-white">Save Store Settings</button>
          </form>

          {/* Footer Support Email & Mobile Numbers CRUD */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4 text-xs">
            <h2 className="font-display text-lg font-bold text-slate-900">Footer Support Email &amp; Mobile Numbers</h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await api.post('/settings/support-contacts', newSupportContact);
                toast.success('Support contact added');
                setNewSupportContact({
                  type: newSupportContact.type,
                  label: newSupportContact.type === 'email' ? 'Customer Care' : 'Support Mobile',
                  value: '',
                });
                refreshStore();
              }}
              className="grid grid-cols-1 sm:grid-cols-4 gap-3"
            >
              <select
                value={newSupportContact.type}
                onChange={(e) => setNewSupportContact({ ...newSupportContact, type: e.target.value, label: e.target.value === 'email' ? 'Customer Care' : 'Support Mobile' })}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2"
              >
                <option value="email">Support Email</option>
                <option value="phone">Mobile Number</option>
              </select>
              <input type="text" placeholder="Label" value={newSupportContact.label} onChange={(e) => setNewSupportContact({ ...newSupportContact, label: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2" />
              <input type={newSupportContact.type === 'email' ? 'email' : 'text'} required placeholder={newSupportContact.type === 'email' ? 'care@kidsdurbar.com' : '+977 98...'} value={newSupportContact.value} onChange={(e) => setNewSupportContact({ ...newSupportContact, value: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2" />
              <button type="submit" className="rounded-lg bg-emerald-900 px-4 py-2 font-semibold text-white">Add Contact</button>
            </form>

            {editingSupportContact && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await api.put(`/settings/support-contacts/${editingSupportContact.id}`, editingSupportContact);
                  toast.success('Support contact updated');
                  setEditingSupportContact(null);
                  refreshStore();
                }}
                className="grid grid-cols-1 sm:grid-cols-4 gap-3 rounded-lg border border-emerald-200 bg-emerald-50/50 p-3"
              >
                <select value={editingSupportContact.type} onChange={(e) => setEditingSupportContact({ ...editingSupportContact, type: e.target.value })} className="rounded-lg border border-slate-200 bg-white px-3 py-2">
                  <option value="email">Support Email</option>
                  <option value="phone">Mobile Number</option>
                </select>
                <input type="text" value={editingSupportContact.label} onChange={(e) => setEditingSupportContact({ ...editingSupportContact, label: e.target.value })} className="rounded-lg border border-slate-200 bg-white px-3 py-2" />
                <input type="text" required value={editingSupportContact.value} onChange={(e) => setEditingSupportContact({ ...editingSupportContact, value: e.target.value })} className="rounded-lg border border-slate-200 bg-white px-3 py-2" />
                <div className="flex gap-2">
                  <button type="submit" className="flex-1 rounded-lg bg-emerald-900 px-3 py-2 font-semibold text-white">Save</button>
                  <button type="button" onClick={() => setEditingSupportContact(null)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 font-semibold">Cancel</button>
                </div>
              </form>
            )}

            <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
              {supportContacts.map((sc) => (
                <div key={sc.id} className="p-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {sc.type === 'email' ? <Mail className="h-4 w-4 text-emerald-900 shrink-0" /> : <Phone className="h-4 w-4 text-emerald-900 shrink-0" />}
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 truncate">{sc.value}</p>
                      <p className="text-slate-500 truncate">{sc.label}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button type="button" onClick={() => setEditingSupportContact({ ...sc })} className="rounded border border-slate-200 px-2.5 py-1 font-semibold">Edit</button>
                    <button
                      type="button"
                      onClick={async () => {
                        await api.delete(`/settings/support-contacts/${sc.id}`);
                        toast.success('Support contact deleted');
                        refreshStore();
                      }}
                      className="rounded border border-red-100 bg-red-50 p-1.5 text-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
