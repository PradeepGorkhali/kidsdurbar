import { asyncHandler } from '../utils/asyncHandler.js';
import Coupon from '../models/Coupon.js';
import ShippingZone from '../models/ShippingZone.js';
import ShippingRate from '../models/ShippingRate.js';
import ProductVariant from '../models/ProductVariant.js';
import Cart from '../models/Cart.js';
import Wishlist from '../models/Wishlist.js';
import { calculateDiscount } from '../services/orderService.js';

// Coupons
export const validateCoupon = asyncHandler(async (req, res) => {
  const { code, subtotal } = req.body;
  const coupon = await Coupon.findOne({ code: String(code || '').trim().toUpperCase(), isActive: true });
  if (!coupon) return res.status(404).json({ error: 'Invalid or expired coupon code.' });

  const discountAmount = calculateDiscount(coupon, Number(subtotal || 0));
  if (discountAmount === 0) {
    return res.status(400).json({ error: `Minimum order of NPR ${coupon.minOrderAmount} required.` });
  }
  res.json({ coupon, discountAmount });
});

export const listCoupons = asyncHandler(async (_req, res) => {
  const coupons = await Coupon.find().sort({ createdAt: -1 });
  res.json({ coupons });
});

export const createCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.create(req.body);
  res.status(201).json({ coupon });
});

export const updateCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findByIdAndUpdate(
    req.params.id,
    {
      ...(req.body.code !== undefined ? { code: String(req.body.code).trim().toUpperCase() } : {}),
      ...(req.body.type !== undefined ? { type: req.body.type === 'fixed' ? 'fixed' : 'percent' } : {}),
      ...(req.body.value !== undefined ? { value: Number(req.body.value) } : {}),
      ...(req.body.minOrderAmount !== undefined ? { minOrderAmount: Number(req.body.minOrderAmount) } : {}),
      ...(req.body.isActive !== undefined ? { isActive: Boolean(req.body.isActive) } : {}),
    },
    { new: true, runValidators: true }
  );
  if (!coupon) return res.status(404).json({ error: 'Coupon not found.' });
  res.json({ coupon });
});

export const deleteCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findByIdAndDelete(req.params.id);
  if (!coupon) return res.status(404).json({ error: 'Coupon not found.' });
  res.json({ deleted: true });
});

export const toggleCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findById(req.params.id);
  if (!coupon) return res.status(404).json({ error: 'Coupon not found.' });
  coupon.isActive = !coupon.isActive;
  await coupon.save();
  res.json({ coupon });
});

// Shipping
export const listShippingOptions = asyncHandler(async (_req, res) => {
  const [zones, rates] = await Promise.all([
    ShippingZone.find({ isActive: true }),
    ShippingRate.find({ isActive: true }).populate('zone', 'name'),
  ]);
  res.json({ zones, rates });
});

export const listAllShippingRates = asyncHandler(async (_req, res) => {
  const [zones, rates] = await Promise.all([
    ShippingZone.find(),
    ShippingRate.find().populate('zone', 'name').sort({ createdAt: -1 }),
  ]);
  res.json({ zones, rates });
});

export const createShippingZone = asyncHandler(async (req, res) => {
  const zone = await ShippingZone.create(req.body);
  res.status(201).json({ zone });
});

export const createShippingRate = asyncHandler(async (req, res) => {
  const { title, regions, rate, estimatedDays, supportedPayments, isActive, zone } = req.body || {};
  const cleanPayments = Array.isArray(supportedPayments) && supportedPayments.length > 0
    ? supportedPayments.filter((p) => ['COD', 'ESEWA', 'KHALTI'].includes(p))
    : ['COD', 'ESEWA', 'KHALTI'];
  const doc = await ShippingRate.create({
    ...(zone ? { zone } : {}),
    title: String(title || '').trim(),
    regions: String(regions || 'Nepal Nationwide').trim(),
    rate: Math.max(0, Number(rate || 0)),
    estimatedDays: String(estimatedDays || '2–5 business days').trim(),
    supportedPayments: cleanPayments,
    codSupported: cleanPayments.includes('COD'),
    isActive: isActive !== undefined ? Boolean(isActive) : true,
  });
  res.status(201).json({ rate: doc });
});

export const updateShippingRate = asyncHandler(async (req, res) => {
  const doc = await ShippingRate.findById(req.params.id);
  if (!doc) return res.status(404).json({ error: 'Shipping tier not found.' });
  const { title, regions, rate, estimatedDays, supportedPayments, isActive } = req.body || {};
  if (title !== undefined) doc.title = String(title).trim();
  if (regions !== undefined) doc.regions = String(regions).trim();
  if (rate !== undefined) doc.rate = Math.max(0, Number(rate));
  if (estimatedDays !== undefined) doc.estimatedDays = String(estimatedDays).trim();
  if (isActive !== undefined) doc.isActive = Boolean(isActive);
  if (Array.isArray(supportedPayments) && supportedPayments.length > 0) {
    doc.supportedPayments = supportedPayments.filter((p) => ['COD', 'ESEWA', 'KHALTI'].includes(p));
    doc.codSupported = doc.supportedPayments.includes('COD');
  }
  await doc.save();
  res.json({ rate: doc });
});

export const toggleShippingRate = asyncHandler(async (req, res) => {
  const doc = await ShippingRate.findById(req.params.id);
  if (!doc) return res.status(404).json({ error: 'Shipping tier not found.' });
  doc.isActive = !doc.isActive;
  await doc.save();
  res.json({ rate: doc });
});

export const deleteShippingRate = asyncHandler(async (req, res) => {
  const doc = await ShippingRate.findByIdAndDelete(req.params.id);
  if (!doc) return res.status(404).json({ error: 'Shipping tier not found.' });
  res.json({ deleted: true });
});

// Inventory
export const listInventory = asyncHandler(async (_req, res) => {
  const variants = await ProductVariant.find().populate('product', 'name slug').sort({ stock: 1 });
  res.json({ variants });
});

export const updateVariantStock = asyncHandler(async (req, res) => {
  const stock = Number(req.body.stock);
  if (!Number.isInteger(stock) || stock < 0) {
    return res.status(400).json({ error: 'Stock must be a non-negative whole number.' });
  }
  const update = {
    stock,
    ...(req.body.price !== undefined ? { price: Number(req.body.price) } : {}),
  };
  const variant = await ProductVariant.findByIdAndUpdate(
    req.params.variantId,
    { $set: update },
    { new: true, runValidators: true }
  );
  if (!variant) return res.status(404).json({ error: 'Variant not found.' });
  res.json({ variant });
});

// Cart
export const getCart = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id }).populate('items.product items.variant');
  res.json({ cart: cart || { user: req.user._id, items: [] } });
});

export const syncCart = asyncHandler(async (req, res) => {
  const { items = [], couponCode = '' } = req.body;
  const cart = await Cart.findOneAndUpdate(
    { user: req.user._id },
    { items, couponCode },
    { upsert: true, new: true }
  ).populate('items.product items.variant');
  res.json({ cart });
});

// Wishlist
export const getWishlist = asyncHandler(async (req, res) => {
  const wishlist = await Wishlist.findOne({ user: req.user._id }).populate('products');
  res.json({ wishlist: wishlist || { user: req.user._id, products: [] } });
});

export const toggleWishlistProduct = asyncHandler(async (req, res) => {
  const { productId } = req.body;
  let wishlist = await Wishlist.findOne({ user: req.user._id });
  if (!wishlist) {
    wishlist = await Wishlist.create({ user: req.user._id, products: [productId] });
  } else {
    const exists = wishlist.products.some((id) => String(id) === String(productId));
    if (exists) wishlist.products.pull(productId);
    else wishlist.products.push(productId);
    await wishlist.save();
  }
  await wishlist.populate('products');
  res.json({ wishlist });
});
