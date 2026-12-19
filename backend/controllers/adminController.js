import crypto from 'crypto';
import { asyncHandler } from '../utils/asyncHandler.js';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import ProductVariant from '../models/ProductVariant.js';
import User from '../models/User.js';
import StoreSettings from '../models/StoreSettings.js';
import NewsletterSubscriber from '../models/NewsletterSubscriber.js';
import ContactMessage from '../models/ContactMessage.js';
import AdminActivityLog from '../models/AdminActivityLog.js';
import { uploadBufferToCloudinary, deleteFromCloudinary, cloudinaryPublicIdFromUrl } from '../services/cloudinaryService.js';

const DEFAULT_HERO_TAGS = [
  { id: 'ht-1', title: 'Cash on Delivery', subtitle: 'Available nationwide', icon: 'truck', active: true },
  { id: 'ht-2', title: 'Certified Materials', subtitle: 'GOTS Cotton & FSC Wood', icon: 'shield', active: true },
  { id: 'ht-3', title: 'Instant PDF Invoice', subtitle: 'Generated for every order', icon: 'file', active: true },
  { id: 'ht-4', title: '7-Day Size Exchange', subtitle: 'Hassle-free doorstep pickup', icon: 'refresh', active: true },
];

const DEFAULT_COURIER_PARTNERS = [
  {
    id: 'cour-ncm',
    name: 'Nepal Can Move',
    tagline: 'Nationwide Express Logistics Partner',
    logo: '',
    website: 'https://www.nepalcanmove.com',
    active: true,
  },
];

const DEFAULT_SUPPORT_CONTACTS = [
  { id: 'sup-email-1', type: 'email', label: 'Customer Care', value: 'care@kidsdurbar.com' },
  { id: 'sup-phone-1', type: 'phone', label: 'Support Mobile', value: '+977 98110 44210' },
];

const ensureStorefrontMetaSeeded = async (settings) => {
  let dirty = false;
  if (!settings.storefrontMetaSeeded) {
    if (!Array.isArray(settings.heroTags) || settings.heroTags.length === 0) {
      settings.heroTags = DEFAULT_HERO_TAGS;
    }
    if (!Array.isArray(settings.courierPartners) || settings.courierPartners.length === 0) {
      settings.courierPartners = DEFAULT_COURIER_PARTNERS;
    }
    if (!Array.isArray(settings.supportContacts) || settings.supportContacts.length === 0) {
      settings.supportContacts = DEFAULT_SUPPORT_CONTACTS;
    }
    settings.storefrontMetaSeeded = true;
    dirty = true;
  }
  if (dirty) await settings.save();
  return settings;
};

const sanitizeGatewaysForPublic = (settings) => {
  const gw = settings?.paymentGateways || {};
  return {
    cod: {
      enabled: settings?.codEnabled !== false,
      label: 'Cash on Delivery',
    },
    esewa: {
      enabled: Boolean(gw?.esewa?.enabled),
      configured: Boolean(gw?.esewa?.merchantCode || gw?.esewa?.publicKey || gw?.esewa?.secretKey),
      label: gw?.esewa?.label || 'eSewa Digital Wallet',
      mode: gw?.esewa?.mode || 'sandbox',
    },
    khalti: {
      enabled: Boolean(gw?.khalti?.enabled),
      configured: Boolean(gw?.khalti?.publicKey || gw?.khalti?.secretKey),
      label: gw?.khalti?.label || 'Khalti Digital Wallet',
      mode: gw?.khalti?.mode || 'sandbox',
      publicKey: gw?.khalti?.enabled ? (gw?.khalti?.publicKey || '') : '',
    },
  };
};

const sanitizeGatewaysForAdmin = (settings) => {
  const gw = settings?.paymentGateways || {};
  const maskSecret = (val) => (val ? `••••${val.slice(-4)}` : '');
  return {
    cod: {
      enabled: settings?.codEnabled !== false,
      label: 'Cash on Delivery',
    },
    esewa: {
      enabled: Boolean(gw?.esewa?.enabled),
      configured: Boolean(gw?.esewa?.merchantCode || gw?.esewa?.publicKey || gw?.esewa?.secretKey),
      label: gw?.esewa?.label || 'eSewa Digital Wallet',
      mode: gw?.esewa?.mode || 'sandbox',
      merchantCode: gw?.esewa?.merchantCode || '',
      publicKey: gw?.esewa?.publicKey || '',
      hasSecretKey: Boolean(gw?.esewa?.secretKey),
      secretKeyMask: maskSecret(gw?.esewa?.secretKey),
    },
    khalti: {
      enabled: Boolean(gw?.khalti?.enabled),
      configured: Boolean(gw?.khalti?.publicKey || gw?.khalti?.secretKey),
      label: gw?.khalti?.label || 'Khalti Digital Wallet',
      mode: gw?.khalti?.mode || 'sandbox',
      publicKey: gw?.khalti?.publicKey || '',
      hasSecretKey: Boolean(gw?.khalti?.secretKey),
      secretKeyMask: maskSecret(gw?.khalti?.secretKey),
    },
  };
};

const stripGatewaySecrets = (settingsDoc) => {
  const plain = settingsDoc.toObject ? settingsDoc.toObject() : { ...settingsDoc };
  delete plain.paymentGateways;
  return plain;
};

export const getPublicSettings = asyncHandler(async (_req, res) => {
  let settings = await StoreSettings.findOne();
  if (!settings) {
    settings = await StoreSettings.create({ storefrontMetaSeeded: true });
  } else {
    await ensureStorefrontMetaSeeded(settings);
  }
  const heroTags = (settings.heroTags || []).filter((t) => t.active !== false);
  const courierPartners = (settings.courierPartners || []).filter((c) => c.active !== false);
  const supportContacts = settings.supportContacts || [];
  res.json({
    settings: stripGatewaySecrets(settings),
    paymentGateways: sanitizeGatewaysForPublic(settings),
    heroTags,
    courierPartners,
    supportContacts,
    allHeroTags: settings.heroTags || [],
    allCourierPartners: settings.courierPartners || [],
  });
});

export const getAdminPaymentGateways = asyncHandler(async (_req, res) => {
  let settings = await StoreSettings.findOne();
  if (!settings) settings = await StoreSettings.create({});
  res.json({ paymentGateways: sanitizeGatewaysForAdmin(settings) });
});

export const updatePaymentGateways = asyncHandler(async (req, res) => {
  let settings = await StoreSettings.findOne();
  if (!settings) settings = new StoreSettings();
  const { codEnabled, esewa, khalti } = req.body || {};
  if (codEnabled !== undefined) settings.codEnabled = Boolean(codEnabled);

  const prev = settings.paymentGateways || {};
  settings.paymentGateways = {
    esewa: {
      enabled: esewa?.enabled !== undefined ? Boolean(esewa.enabled) : Boolean(prev?.esewa?.enabled),
      label: esewa?.label !== undefined ? String(esewa.label).trim() || 'eSewa Digital Wallet' : prev?.esewa?.label || 'eSewa Digital Wallet',
      mode: esewa?.mode === 'live' ? 'live' : esewa?.mode === 'sandbox' ? 'sandbox' : prev?.esewa?.mode || 'sandbox',
      merchantCode: esewa?.merchantCode !== undefined ? String(esewa.merchantCode).trim() : prev?.esewa?.merchantCode || '',
      publicKey: esewa?.publicKey !== undefined ? String(esewa.publicKey).trim() : prev?.esewa?.publicKey || '',
      secretKey:
        esewa?.clearSecretKey
          ? ''
          : esewa?.secretKey !== undefined && String(esewa.secretKey).trim() !== ''
          ? String(esewa.secretKey).trim()
          : prev?.esewa?.secretKey || '',
    },
    khalti: {
      enabled: khalti?.enabled !== undefined ? Boolean(khalti.enabled) : Boolean(prev?.khalti?.enabled),
      label: khalti?.label !== undefined ? String(khalti.label).trim() || 'Khalti Digital Wallet' : prev?.khalti?.label || 'Khalti Digital Wallet',
      mode: khalti?.mode === 'live' ? 'live' : khalti?.mode === 'sandbox' ? 'sandbox' : prev?.khalti?.mode || 'sandbox',
      publicKey: khalti?.publicKey !== undefined ? String(khalti.publicKey).trim() : prev?.khalti?.publicKey || '',
      secretKey:
        khalti?.clearSecretKey
          ? ''
          : khalti?.secretKey !== undefined && String(khalti.secretKey).trim() !== ''
          ? String(khalti.secretKey).trim()
          : prev?.khalti?.secretKey || '',
    },
  };
  await settings.save();

  await AdminActivityLog.create({
    adminUser: req.user._id,
    actorEmail: req.user.email,
    action: 'Updated payment gateways',
    entityType: 'StoreSettings',
    entityId: String(settings._id),
  });

  res.json({ paymentGateways: sanitizeGatewaysForAdmin(settings) });
});

export const initiateEsewaPayment = asyncHandler(async (req, res) => {
  const { orderNumber, originUrl } = req.body || {};
  const order = await Order.findOne({ orderNumber });
  if (!order) return res.status(404).json({ error: 'Order not found.' });
  const settings = await StoreSettings.findOne();
  const esewa = settings?.paymentGateways?.esewa;
  if (!esewa?.enabled) return res.status(400).json({ error: 'eSewa gateway is disabled.' });
  if (!esewa.merchantCode || !esewa.secretKey) {
    return res.status(400).json({ error: 'eSewa Merchant Code and Secret Key must be configured in Admin Dashboard.' });
  }

  const baseUrl = String(originUrl || process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/$/, '');
  const txUuid = `${order.orderNumber}-${Date.now()}`;
  const totalAmt = String(order.totalAmount);
  const signedFieldNames = 'total_amount,transaction_uuid,product_code';
  const message = `total_amount=${totalAmt},transaction_uuid=${txUuid},product_code=${esewa.merchantCode}`;
  const signature = crypto.createHmac('sha256', esewa.secretKey).update(message).digest('base64');
  const gatewayUrl =
    esewa.mode === 'live'
      ? 'https://epay.esewa.com.np/api/epay/main/v2/form'
      : 'https://rc-epay.esewa.com.np/api/epay/main/v2/form';

  res.json({
    gatewayUrl,
    mode: esewa.mode,
    formFields: {
      amount: String(order.subtotal - order.discountAmount),
      tax_amount: '0',
      total_amount: totalAmt,
      transaction_uuid: txUuid,
      product_code: esewa.merchantCode,
      product_service_charge: '0',
      product_delivery_charge: String(order.shippingCharge),
      success_url: `${baseUrl}/checkout?gateway=esewa&order=${encodeURIComponent(order.orderNumber)}`,
      failure_url: `${baseUrl}/checkout?gateway=esewa&status=failed&order=${encodeURIComponent(order.orderNumber)}`,
      signed_field_names: signedFieldNames,
      signature,
    },
  });
});

export const initiateKhaltiPayment = asyncHandler(async (req, res) => {
  const { orderNumber, originUrl } = req.body || {};
  const order = await Order.findOne({ orderNumber });
  if (!order) return res.status(404).json({ error: 'Order not found.' });
  const settings = await StoreSettings.findOne();
  const khalti = settings?.paymentGateways?.khalti;
  if (!khalti?.enabled) return res.status(400).json({ error: 'Khalti gateway is disabled.' });
  if (!khalti.secretKey) {
    return res.status(400).json({ error: 'Khalti Secret Key must be configured in Admin Dashboard.' });
  }

  const baseUrl = String(originUrl || process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/$/, '');
  const endpoint =
    khalti.mode === 'live'
      ? 'https://khalti.com/api/v2/epayment/initiate/'
      : 'https://dev.khalti.com/api/v2/epayment/initiate/';

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { Authorization: `Key ${khalti.secretKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      return_url: `${baseUrl}/checkout?gateway=khalti&order=${encodeURIComponent(order.orderNumber)}`,
      website_url: baseUrl,
      amount: Math.round(order.totalAmount * 100),
      purchase_order_id: order.orderNumber,
      purchase_order_name: `${settings?.storeName || 'Kids Durbar'} Order ${order.orderNumber}`,
      customer_info: { name: order.customerName, email: order.customerEmail, phone: order.customerPhone },
    }),
  });
  const data = await response.json();
  if (!response.ok) {
    return res.status(response.status).json({ error: data?.detail || data?.message || 'Khalti initiation failed.' });
  }
  res.json(data);
});

export const verifyGatewayPayment = asyncHandler(async (req, res) => {
  const { gateway, orderNumber, pidx, data: esewaDataB64 } = req.body || {};
  const order = await Order.findOne({ orderNumber });
  if (!order) return res.status(404).json({ error: 'Order not found.' });
  const settings = await StoreSettings.findOne();

  if (gateway === 'khalti' && pidx) {
    const khalti = settings?.paymentGateways?.khalti;
    if (!khalti?.secretKey) return res.status(400).json({ error: 'Khalti Secret Key not configured.' });
    const lookupUrl =
      khalti.mode === 'live'
        ? 'https://khalti.com/api/v2/epayment/lookup/'
        : 'https://dev.khalti.com/api/v2/epayment/lookup/';
    const resp = await fetch(lookupUrl, {
      method: 'POST',
      headers: { Authorization: `Key ${khalti.secretKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ pidx }),
    });
    const lookup = await resp.json();
    if (!resp.ok || lookup?.status !== 'Completed') {
      return res.status(400).json({ error: `Khalti payment status: ${lookup?.status || 'Incomplete'}` });
    }
    order.paymentStatus = 'Paid';
    order.paymentRef = String(lookup.transaction_id || pidx);
    order.orderStatus = 'Confirmed';
    order.trackingNote = `Khalti payment verified (Ref: ${order.paymentRef})`;
    await order.save();
    return res.json({ verified: true, order });
  }

  if (gateway === 'esewa' && esewaDataB64) {
    const esewa = settings?.paymentGateways?.esewa;
    if (!esewa?.secretKey) return res.status(400).json({ error: 'eSewa Secret Key not configured.' });
    const decoded = JSON.parse(Buffer.from(String(esewaDataB64), 'base64').toString('utf8'));
    const fieldList = String(decoded.signed_field_names || '').split(',').filter(Boolean);
    const msg = fieldList.map((f) => `${f}=${decoded[f] ?? ''}`).join(',');
    const expectedSig = crypto.createHmac('sha256', esewa.secretKey).update(msg).digest('base64');
    if (decoded.signature !== expectedSig || decoded.status !== 'COMPLETE') {
      return res.status(400).json({ error: 'eSewa payment verification failed.' });
    }
    order.paymentStatus = 'Paid';
    order.paymentRef = String(decoded.transaction_code || decoded.transaction_uuid || '');
    order.orderStatus = 'Confirmed';
    order.trackingNote = `eSewa payment verified (Ref: ${order.paymentRef})`;
    await order.save();
    return res.json({ verified: true, order });
  }

  res.status(400).json({ error: 'Missing payment verification parameters.' });
});

export const updateStoreSettings = asyncHandler(async (req, res) => {
  let settings = await StoreSettings.findOne();
  if (!settings) settings = new StoreSettings();
  const { paymentGateways: _ignoreGw, ...safeUpdates } = req.body || {};
  Object.assign(settings, safeUpdates);
  await settings.save();

  await AdminActivityLog.create({
    adminUser: req.user._id,
    actorEmail: req.user.email,
    action: 'Updated store settings',
    entityType: 'StoreSettings',
    entityId: String(settings._id),
  });

  res.json({ settings: stripGatewaySecrets(settings) });
});

export const getAnalyticsReport = asyncHandler(async (_req, res) => {
  const trendStart = new Date();
  trendStart.setUTCHours(0, 0, 0, 0);
  trendStart.setUTCDate(trendStart.getUTCDate() - 13);

  const [orderTotals, productCount, customerCount, lowStock, trendRows] = await Promise.all([
    Order.aggregate([
      { $match: { orderStatus: { $ne: 'Cancelled' } } },
      { $group: { _id: null, totalRevenue: { $sum: '$totalAmount' }, totalOrders: { $sum: 1 } } },
    ]),
    Product.countDocuments({ isActive: true }),
    User.countDocuments({ role: 'customer' }),
    ProductVariant.find({ stock: { $lte: 10 } }).populate('product', 'name slug'),
    Order.aggregate([
      {
        $match: {
          orderStatus: { $ne: 'Cancelled' },
          createdAt: { $gte: trendStart },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: 'UTC' },
          },
          revenue: { $sum: '$totalAmount' },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
  ]);

  const trendByDate = new Map(trendRows.map((row) => [row._id, row]));
  const salesTrend = Array.from({ length: 14 }, (_, index) => {
    const date = new Date(trendStart);
    date.setUTCDate(date.getUTCDate() + index);
    const dateKey = date.toISOString().slice(0, 10);
    const data = trendByDate.get(dateKey);
    return {
      date: dateKey,
      revenue: data?.revenue || 0,
      orders: data?.orders || 0,
    };
  });
  const activityLogs = await AdminActivityLog.find().sort({ createdAt: -1 }).limit(30);

  res.json({
    kpis: {
      totalRevenue: orderTotals[0]?.totalRevenue || 0,
      totalOrders: orderTotals[0]?.totalOrders || 0,
      productCount,
      customerCount,
    },
    salesTrend,
    lowStock,
    activityLogs,
  });
});

export const downloadAnalyticsReport = asyncHandler(async (req, res) => {
  const period = String(req.query.period || '').toLowerCase();
  const dateInput = String(req.query.date || '');
  const validPeriods = ['daily', 'weekly', 'monthly', 'annual'];
  if (!validPeriods.includes(period)) {
    return res.status(400).json({ error: 'Period must be daily, weekly, monthly, or annual.' });
  }

  if (dateInput && !/^\d{4}-\d{2}-\d{2}$/.test(dateInput)) {
    return res.status(400).json({ error: 'Date must use YYYY-MM-DD format.' });
  }
  const anchorDate = dateInput
    ? new Date(`${dateInput}T00:00:00.000Z`)
    : new Date();
  if (Number.isNaN(anchorDate.getTime()) || (dateInput && anchorDate.toISOString().slice(0, 10) !== dateInput)) {
    return res.status(400).json({ error: 'Date is invalid.' });
  }

  let startDate = new Date(Date.UTC(anchorDate.getUTCFullYear(), anchorDate.getUTCMonth(), anchorDate.getUTCDate()));
  let endDate;
  if (period === 'daily') {
    endDate = new Date(startDate);
    endDate.setUTCDate(endDate.getUTCDate() + 1);
  } else if (period === 'weekly') {
    const daysSinceMonday = (startDate.getUTCDay() + 6) % 7;
    startDate.setUTCDate(startDate.getUTCDate() - daysSinceMonday);
    endDate = new Date(startDate);
    endDate.setUTCDate(endDate.getUTCDate() + 7);
  } else if (period === 'monthly') {
    startDate = new Date(Date.UTC(anchorDate.getUTCFullYear(), anchorDate.getUTCMonth(), 1));
    endDate = new Date(Date.UTC(anchorDate.getUTCFullYear(), anchorDate.getUTCMonth() + 1, 1));
  } else {
    startDate = new Date(Date.UTC(anchorDate.getUTCFullYear(), 0, 1));
    endDate = new Date(Date.UTC(anchorDate.getUTCFullYear() + 1, 0, 1));
  }

  const orders = await Order.find({ createdAt: { $gte: startDate, $lt: endDate } })
    .sort({ createdAt: 1 })
    .select('orderNumber createdAt customerName customerEmail customerPhone orderStatus paymentMethod paymentStatus items subtotal discountAmount shippingCharge totalAmount')
    .lean();

  const csvCell = (value) => {
    let text = String(value ?? '');
    if (typeof value === 'string' && /^[\t\r=+\-@]/.test(text)) text = `'${text}`;
    return `"${text.replace(/"/g, '""')}"`;
  };
  const headers = [
    'Order Number',
    'Created At (UTC)',
    'Customer Name',
    'Customer Email',
    'Customer Phone',
    'Order Status',
    'Payment Method',
    'Payment Status',
    'Items',
    'Subtotal',
    'Discount',
    'Shipping',
    'Total',
  ];
  const rows = orders.map((order) => [
    order.orderNumber,
    order.createdAt?.toISOString(),
    order.customerName,
    order.customerEmail,
    order.customerPhone,
    order.orderStatus,
    order.paymentMethod,
    order.paymentStatus,
    (order.items || []).map((item) => `${item.productName} x${item.quantity}`).join('; '),
    order.subtotal,
    order.discountAmount,
    order.shippingCharge,
    order.totalAmount,
  ]);
  const csv = [headers, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n');
  const filename = `kids-durbar-${period}-report-${startDate.toISOString().slice(0, 10)}.csv`;

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(`\uFEFF${csv}`);
});

export const subscribeNewsletter = asyncHandler(async (req, res) => {
  const { email } = req.body;
  await NewsletterSubscriber.findOneAndUpdate(
    { email: String(email).trim().toLowerCase() },
    { isActive: true },
    { upsert: true, new: true }
  );
  res.json({ subscribed: true });
});

export const submitContactMessage = asyncHandler(async (req, res) => {
  const msg = await ContactMessage.create(req.body);
  res.status(201).json({ message: msg });
});

// Hero Highlight Tags CRUD
const ALLOWED_HERO_ICONS = ['truck', 'shield', 'file', 'refresh', 'tag', 'star', 'wallet', 'package'];

export const createHeroTag = asyncHandler(async (req, res) => {
  const { title, subtitle, icon, active } = req.body || {};
  if (!title || !String(title).trim()) return res.status(400).json({ error: 'Tag title is required.' });
  let settings = await StoreSettings.findOne();
  if (!settings) settings = await StoreSettings.create({ storefrontMetaSeeded: true });
  await ensureStorefrontMetaSeeded(settings);

  const item = {
    id: `ht-${Date.now()}`,
    title: String(title).trim(),
    subtitle: String(subtitle || '').trim(),
    icon: ALLOWED_HERO_ICONS.includes(icon) ? icon : 'truck',
    active: active !== undefined ? Boolean(active) : true,
  };
  settings.heroTags.push(item);
  await settings.save();
  res.status(201).json({ heroTag: item, heroTags: settings.heroTags });
});

export const updateHeroTag = asyncHandler(async (req, res) => {
  const settings = await StoreSettings.findOne();
  if (!settings) return res.status(404).json({ error: 'Settings not found.' });
  const item = (settings.heroTags || []).find((t) => t.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Hero tag not found.' });
  const { title, subtitle, icon, active } = req.body || {};
  if (title !== undefined) item.title = String(title).trim();
  if (subtitle !== undefined) item.subtitle = String(subtitle).trim();
  if (icon !== undefined && ALLOWED_HERO_ICONS.includes(icon)) item.icon = icon;
  if (active !== undefined) item.active = Boolean(active);
  await settings.save();
  res.json({ heroTag: item, heroTags: settings.heroTags });
});

export const deleteHeroTag = asyncHandler(async (req, res) => {
  const settings = await StoreSettings.findOne();
  if (!settings) return res.status(404).json({ error: 'Settings not found.' });
  settings.heroTags = (settings.heroTags || []).filter((t) => t.id !== req.params.id);
  await settings.save();
  res.json({ deleted: true, heroTags: settings.heroTags });
});

// Courier Partners CRUD (with optional logo file upload or URL)
export const createCourierPartner = asyncHandler(async (req, res) => {
  const { name, tagline, logo, website, active } = req.body || {};
  if (!name || !String(name).trim()) return res.status(400).json({ error: 'Courier partner name is required.' });
  let settings = await StoreSettings.findOne();
  if (!settings) settings = await StoreSettings.create({ storefrontMetaSeeded: true });
  await ensureStorefrontMetaSeeded(settings);

  let logoUrl = logo ? String(logo).trim() : '';
  let logoPublicId = '';
  if (req.file) {
    const uploaded = await uploadBufferToCloudinary(req.file.buffer, 'kids-durbar/couriers');
    logoUrl = uploaded.url;
    logoPublicId = uploaded.publicId;
  }

  const courier = {
    id: `cour-${Date.now()}`,
    name: String(name).trim(),
    tagline: String(tagline || 'Logistics Partner').trim(),
    logo: logoUrl,
    logoPublicId,
    website: website ? String(website).trim() : '',
    active: active !== undefined ? active !== 'false' && active !== false : true,
  };
  settings.courierPartners.push(courier);
  await settings.save();
  res.status(201).json({ courierPartner: courier, courierPartners: settings.courierPartners });
});

export const updateCourierPartner = asyncHandler(async (req, res) => {
  const settings = await StoreSettings.findOne();
  if (!settings) return res.status(404).json({ error: 'Settings not found.' });
  const courier = (settings.courierPartners || []).find((c) => c.id === req.params.id);
  if (!courier) return res.status(404).json({ error: 'Courier partner not found.' });

  const { name, tagline, logo, website, active } = req.body || {};
  if (name !== undefined) courier.name = String(name).trim();
  if (tagline !== undefined) courier.tagline = String(tagline).trim();
  if (website !== undefined) courier.website = String(website).trim();
  if (active !== undefined) courier.active = active !== 'false' && active !== false;
  let previousLogoPublicId = '';
  if (req.file) {
    const uploaded = await uploadBufferToCloudinary(req.file.buffer, 'kids-durbar/couriers');
    previousLogoPublicId = courier.logoPublicId || cloudinaryPublicIdFromUrl(courier.logo);
    courier.logo = uploaded.url;
    courier.logoPublicId = uploaded.publicId;
  } else if (logo !== undefined) {
    const newLogo = String(logo).trim();
    if (newLogo !== courier.logo) {
      previousLogoPublicId = courier.logoPublicId || cloudinaryPublicIdFromUrl(courier.logo);
      courier.logo = newLogo;
      courier.logoPublicId = cloudinaryPublicIdFromUrl(newLogo);
    }
  }
  await settings.save();
  if (previousLogoPublicId && previousLogoPublicId !== courier.logoPublicId) {
    await deleteFromCloudinary(previousLogoPublicId);
  }
  res.json({ courierPartner: courier, courierPartners: settings.courierPartners });
});

export const deleteCourierPartner = asyncHandler(async (req, res) => {
  const settings = await StoreSettings.findOne();
  if (!settings) return res.status(404).json({ error: 'Settings not found.' });
  const courier = (settings.courierPartners || []).find((c) => c.id === req.params.id);
  if (!courier) return res.status(404).json({ error: 'Courier partner not found.' });
  settings.courierPartners = (settings.courierPartners || []).filter((c) => c.id !== req.params.id);
  await settings.save();
  const publicId = courier.logoPublicId || cloudinaryPublicIdFromUrl(courier.logo);
  if (publicId) await deleteFromCloudinary(publicId);
  res.json({ deleted: true, courierPartners: settings.courierPartners });
});

// Support Contacts CRUD (Footer Emails & Mobile Numbers)
const syncPrimarySupportFields = (settings) => {
  const list = settings.supportContacts || [];
  const firstEmail = list.find((s) => s.type === 'email');
  const firstPhone = list.find((s) => s.type === 'phone');
  settings.supportEmail = firstEmail ? firstEmail.value : '';
  settings.supportPhone = firstPhone ? firstPhone.value : '';
};

export const createSupportContact = asyncHandler(async (req, res) => {
  const { type, label, value } = req.body || {};
  if (!value || !String(value).trim()) return res.status(400).json({ error: 'Contact value is required.' });
  let settings = await StoreSettings.findOne();
  if (!settings) settings = await StoreSettings.create({ storefrontMetaSeeded: true });
  await ensureStorefrontMetaSeeded(settings);

  const contactType = type === 'phone' ? 'phone' : 'email';
  const item = {
    id: `sup-${Date.now()}`,
    type: contactType,
    label: String(label || (contactType === 'email' ? 'Support Email' : 'Support Mobile')).trim(),
    value: String(value).trim(),
  };
  settings.supportContacts.push(item);
  syncPrimarySupportFields(settings);
  await settings.save();
  res.status(201).json({ supportContact: item, supportContacts: settings.supportContacts });
});

export const updateSupportContact = asyncHandler(async (req, res) => {
  const settings = await StoreSettings.findOne();
  if (!settings) return res.status(404).json({ error: 'Settings not found.' });
  const item = (settings.supportContacts || []).find((s) => s.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Support contact not found.' });
  const { type, label, value } = req.body || {};
  if (type !== undefined) item.type = type === 'phone' ? 'phone' : 'email';
  if (label !== undefined) item.label = String(label).trim();
  if (value !== undefined) item.value = String(value).trim();
  syncPrimarySupportFields(settings);
  await settings.save();
  res.json({ supportContact: item, supportContacts: settings.supportContacts });
});

export const deleteSupportContact = asyncHandler(async (req, res) => {
  const settings = await StoreSettings.findOne();
  if (!settings) return res.status(404).json({ error: 'Settings not found.' });
  settings.supportContacts = (settings.supportContacts || []).filter((s) => s.id !== req.params.id);
  syncPrimarySupportFields(settings);
  await settings.save();
  res.json({ deleted: true, supportContacts: settings.supportContacts });
});
