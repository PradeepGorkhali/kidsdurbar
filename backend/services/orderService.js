import mongoose from 'mongoose';
import Product from '../models/Product.js';
import ProductVariant from '../models/ProductVariant.js';
import Coupon from '../models/Coupon.js';
import CouponUsage from '../models/CouponUsage.js';
import ShippingRate from '../models/ShippingRate.js';
import StoreSettings from '../models/StoreSettings.js';
import Order from '../models/Order.js';

export function calculateDiscount(coupon, subtotal) {
  if (!coupon || !coupon.isActive || subtotal < coupon.minOrderAmount) return 0;
  if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) return 0;
  if (coupon.usageLimit && coupon.usageCount >= coupon.usageLimit) return 0;

  let discount = coupon.type === 'percent' ? Math.round((subtotal * coupon.value) / 100) : coupon.value;
  if (coupon.maxDiscountAmount && discount > coupon.maxDiscountAmount) {
    discount = coupon.maxDiscountAmount;
  }
  return Math.min(discount, subtotal);
}

export async function createOrder({
  clientOrderToken,
  userId,
  customerName,
  customerEmail,
  customerPhone,
  shippingAddress,
  items,
  couponCode,
  shippingRateId,
  paymentMethod = 'COD',
}) {
  // Prevent duplicate submissions
  if (clientOrderToken) {
    const existing = await Order.findOne({ clientOrderToken });
    if (existing) return { order: existing, deduplicated: true };
  }

  const chosenMethod = ['COD', 'ESEWA', 'KHALTI'].includes(String(paymentMethod).toUpperCase())
    ? String(paymentMethod).toUpperCase()
    : 'COD';

  const session = await mongoose.startSession().catch(() => null);
  const runTransaction = async () => {
    const settings = await StoreSettings.findOne().session(session || null);
    if (chosenMethod === 'COD' && settings?.codEnabled === false) {
      const err = new Error('Cash on Delivery is currently disabled.');
      err.statusCode = 400;
      throw err;
    }
    if (chosenMethod === 'ESEWA' && !settings?.paymentGateways?.esewa?.enabled) {
      const err = new Error('eSewa payment gateway is currently disabled.');
      err.statusCode = 400;
      throw err;
    }
    if (chosenMethod === 'KHALTI' && !settings?.paymentGateways?.khalti?.enabled) {
      const err = new Error('Khalti payment gateway is currently disabled.');
      err.statusCode = 400;
      throw err;
    }

    const rateDoc = shippingRateId
      ? await ShippingRate.findOne({ _id: shippingRateId, isActive: true }).session(session || null)
      : await ShippingRate.findOne({ isActive: true }).session(session || null);
    if (shippingRateId && !rateDoc) {
      const err = new Error('Selected shipping tier is disabled or unavailable.');
      err.statusCode = 400;
      throw err;
    }

    const allowedMethods = rateDoc?.supportedPayments?.length
      ? rateDoc.supportedPayments
      : ['COD', 'ESEWA', 'KHALTI'];
    if (!allowedMethods.includes(chosenMethod)) {
      const err = new Error(`${chosenMethod} is not supported for this shipping tier.`);
      err.statusCode = 400;
      throw err;
    }

    let subtotal = 0;
    const snapshots = [];

    for (const item of items) {
      const qty = Math.max(1, Math.floor(Number(item.quantity || 1)));
      const variant = await ProductVariant.findById(item.variantId).session(session || null);
      if (!variant || !variant.isActive) {
        const err = new Error('Selected product variant is unavailable.');
        err.statusCode = 400;
        throw err;
      }
      if (variant.stock < qty) {
        const err = new Error(`Insufficient stock for SKU ${variant.sku}. Available: ${variant.stock}.`);
        err.statusCode = 400;
        throw err;
      }

      const product = await Product.findById(variant.product).session(session || null);
      if (!product || !product.isActive) {
        const err = new Error('Product is no longer available.');
        err.statusCode = 400;
        throw err;
      }

      // Atomic stock decrement
      const updatedVariant = await ProductVariant.findOneAndUpdate(
        { _id: variant._id, stock: { $gte: qty } },
        { $inc: { stock: -qty } },
        { new: true, session: session || undefined }
      );
      if (!updatedVariant) {
        const err = new Error(`Stock changed for SKU ${variant.sku}. Please retry.`);
        err.statusCode = 409;
        throw err;
      }

      const lineTotal = variant.price * qty;
      subtotal += lineTotal;
      snapshots.push({
        product: product._id,
        variant: variant._id,
        productName: product.name,
        sku: variant.sku,
        size: variant.size,
        color: variant.color,
        imageUrl: variant.image?.url || product.images?.[0]?.url || '',
        unitPrice: variant.price,
        quantity: qty,
        lineTotal,
      });
    }

    let discountAmount = 0;
    let appliedCoupon = null;
    if (couponCode) {
      const coupon = await Coupon.findOne({ code: String(couponCode).trim().toUpperCase(), isActive: true }).session(session || null);
      discountAmount = calculateDiscount(coupon, subtotal);
      if (discountAmount > 0 && coupon) {
        appliedCoupon = coupon;
        await Coupon.updateOne({ _id: coupon._id }, { $inc: { usageCount: 1 } }, { session: session || undefined });
      }
    }

    const freeThreshold = settings?.freeShippingThreshold ?? 1499;
    const netAfterDiscount = Math.max(0, subtotal - discountAmount);
    const tierRate = rateDoc ? rateDoc.rate : (settings?.codShippingCost ?? 100);
    const shippingCharge =
      settings?.freeShippingEnabled || (freeThreshold > 0 && netAfterDiscount >= freeThreshold)
        ? 0
        : tierRate;
    const totalAmount = netAfterDiscount + shippingCharge;
    const orderNumber = `KD-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;

    const [order] = await Order.create(
      [
        {
          orderNumber,
          invoiceNumber: `INV-${orderNumber}`,
          clientOrderToken: clientOrderToken || undefined,
          user: userId || undefined,
          customerName,
          customerEmail,
          customerPhone,
          shippingAddress,
          items: snapshots,
          subtotal,
          discountAmount,
          couponCode: appliedCoupon?.code || '',
          shippingZoneName: rateDoc?.title || 'Standard Delivery',
          shippingCharge,
          totalAmount,
          paymentMethod: chosenMethod,
          paymentStatus: 'Pending',
          orderStatus: 'Order Placed',
        },
      ],
      { session: session || undefined }
    );

    if (appliedCoupon) {
      await CouponUsage.create(
        [
          {
            coupon: appliedCoupon._id,
            user: userId || undefined,
            order: order._id,
            discountApplied: discountAmount,
          },
        ],
        { session: session || undefined }
      );
    }

    return { order, deduplicated: false };
  };

  if (session) {
    try {
      let result;
      await session.withTransaction(async () => {
        result = await runTransaction();
      });
      return result;
    } catch (err) {
      // Fallback for standalone MongoDB topology that doesn't support replica-set transactions
      if (err?.codeName === 'IllegalOperation' || String(err?.message).includes('Transaction numbers')) {
        return runTransaction();
      }
      throw err;
    } finally {
      session.endSession();
    }
  }

  return runTransaction();
}
