import { asyncHandler } from '../utils/asyncHandler.js';
import Order from '../models/Order.js';
import StoreSettings from '../models/StoreSettings.js';
import User from '../models/User.js';
import Notification from '../models/Notification.js';
import AdminActivityLog from '../models/AdminActivityLog.js';
import { createOrder } from '../services/orderService.js';
import { generateInvoicePdfStream } from '../services/invoiceService.js';

const createOrderPlacedNotifications = async (order) => {
  try {
    const admins = await User.find({ role: 'admin', isBlocked: { $ne: true } }).select('_id').lean();
    let customerId = order.user;
    if (!customerId) {
      const customer = await User.findOne({ email: order.customerEmail }).select('_id').lean();
      customerId = customer?._id;
    }

    const notifications = admins.map((admin) => ({
      user: admin._id,
      title: 'New order received',
      message: `Order ${order.orderNumber} was placed by ${order.customerName}.`,
      type: 'order',
    }));
    if (customerId) {
      notifications.push({
        user: customerId,
        title: 'Order placed',
        message: `Your order ${order.orderNumber} has been received.`,
        type: 'order',
      });
    }
    if (notifications.length) await Notification.insertMany(notifications);
  } catch (error) {
    console.error(`Failed to create notifications for order ${order.orderNumber}:`, error);
  }
};

const createOrderStatusNotification = async (order, previousStatus) => {
  if (order.orderStatus === previousStatus) return;
  try {
    let customerId = order.user;
    if (!customerId) {
      const customer = await User.findOne({ email: order.customerEmail }).select('_id').lean();
      customerId = customer?._id;
    }
    if (!customerId) return;
    await Notification.create({
      user: customerId,
      title: 'Order status updated',
      message: `Your order ${order.orderNumber} is now ${order.orderStatus}.`,
      type: 'order',
    });
  } catch (error) {
    console.error(`Failed to create status notification for order ${order.orderNumber}:`, error);
  }
};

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

  if (!deduplicated) await createOrderPlacedNotifications(order);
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

  const previousStatus = order.orderStatus;
  if (orderStatus) order.orderStatus = orderStatus;
  if (paymentStatus) order.paymentStatus = paymentStatus;
  if (trackingNote !== undefined) order.trackingNote = trackingNote;
  await order.save();
  await createOrderStatusNotification(order, previousStatus);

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

export const updateAdminOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found.' });

  const { customerName, customerEmail, customerPhone, shippingAddress, orderStatus, paymentStatus, trackingNote } = req.body || {};
  const previousStatus = order.orderStatus;
  if (customerName !== undefined) order.customerName = String(customerName).trim();
  if (customerEmail !== undefined) order.customerEmail = String(customerEmail).trim().toLowerCase();
  if (customerPhone !== undefined) order.customerPhone = String(customerPhone).trim();
  if (shippingAddress && typeof shippingAddress === 'object') {
    for (const field of ['line1', 'line2', 'city', 'state', 'postalCode', 'country']) {
      if (shippingAddress[field] !== undefined) order.shippingAddress[field] = String(shippingAddress[field]).trim();
    }
  }
  if (orderStatus !== undefined) order.orderStatus = orderStatus;
  if (paymentStatus !== undefined) order.paymentStatus = paymentStatus;
  if (trackingNote !== undefined) order.trackingNote = String(trackingNote).trim();

  await order.save();
  await createOrderStatusNotification(order, previousStatus);
  await AdminActivityLog.create({
    adminUser: req.user._id,
    actorEmail: req.user.email,
    action: `Edited order ${order.orderNumber}`,
    entityType: 'Order',
    entityId: String(order._id),
    details: `${order.orderStatus} · ${order.paymentStatus}`,
  });

  res.json({ order });
});

export const deleteAdminOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found.' });
  await order.deleteOne();
  await AdminActivityLog.create({
    adminUser: req.user._id,
    actorEmail: req.user.email,
    action: `Deleted order ${order.orderNumber}`,
    entityType: 'Order',
    entityId: String(order._id),
    details: order.customerEmail,
  });
  res.json({ deleted: true });
});
