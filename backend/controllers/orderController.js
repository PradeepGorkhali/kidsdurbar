import { asyncHandler } from '../utils/asyncHandler.js';
import Order from '../models/Order.js';
import StoreSettings from '../models/StoreSettings.js';
import AdminActivityLog from '../models/AdminActivityLog.js';
import { createOrder } from '../services/orderService.js';
import { generateInvoicePdfStream } from '../services/invoiceService.js';

export const placeOrder = asyncHandler(async (req, res) => {
  const { clientOrderToken, customerName, customerEmail, customerPhone, shippingAddress, items, couponCode, shippingRateId, paymentMethod } = req.body;
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Order must contain at least one item.' });
  }

  const { order, deduplicated } = await createOrder({
    clientOrderToken,
    userId: req.user?._id,
    customerName,
    customerEmail,
    customerPhone,
    shippingAddress,
    items,
    couponCode,
    shippingRateId,
    paymentMethod,
  });

  res.status(deduplicated ? 200 : 201).json({ order, deduplicated });
});

export const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({
    $or: [{ user: req.user._id }, { customerEmail: req.user.email.toLowerCase() }],
  }).sort({ createdAt: -1 });
  res.json({ orders });
});

export const trackOrderByNumber = asyncHandler(async (req, res) => {
  const orderNumber = String(req.body.orderNumber).trim().toUpperCase();
  const customerEmail = String(req.body.email).trim().toLowerCase();
  const order = await Order.findOne({ orderNumber, customerEmail })
    .select('orderNumber orderStatus trackingNote createdAt updatedAt')
    .lean();
  if (!order) {
    return res.status(404).json({ error: 'Order not found. Check the order number and checkout email.' });
  }
  res.json({ order });
});

export const downloadInvoice = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found.' });

  const isOwner = req.user && (String(order.user) === String(req.user._id) || order.customerEmail === req.user.email);
  const isAdmin = req.user?.role === 'admin';
  if (!isOwner && !isAdmin) {
    return res.status(403).json({ error: 'Unauthorized to access this invoice.' });
  }

  const settings = await StoreSettings.findOne();
  generateInvoicePdfStream(order, settings || {}, res);
});

export const listAllOrders = asyncHandler(async (_req, res) => {
  const orders = await Order.find().sort({ createdAt: -1 });
  res.json({ orders });
});

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const { orderStatus, paymentStatus, trackingNote } = req.body;
  const order = await Order.findById(req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found.' });

  if (orderStatus) order.orderStatus = orderStatus;
  if (paymentStatus) order.paymentStatus = paymentStatus;
  if (trackingNote !== undefined) order.trackingNote = trackingNote;
  await order.save();

  await AdminActivityLog.create({
    adminUser: req.user._id,
    actorEmail: req.user.email,
    action: `Updated order ${order.orderNumber}`,
    entityType: 'Order',
    entityId: String(order._id),
    details: `${order.orderStatus} · ${order.paymentStatus}`,
  });

  res.json({ order });
});
