import { asyncHandler } from '../utils/asyncHandler.js';
import User from '../models/User.js';
import AdminActivityLog from '../models/AdminActivityLog.js';

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone, photoURL } = req.body || {};
  const user = await User.findById(req.user._id);
  if (name) user.name = String(name).trim();
  if (phone !== undefined) user.phone = String(phone).trim();
  if (photoURL !== undefined) user.photoURL = String(photoURL).trim();
  await user.save();
  res.json({ user });
});

export const addAddress = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  const { label, fullName, phone, line1, line2, city, state, postalCode, isDefault } = req.body || {};
  if (isDefault) {
    user.addresses.forEach((a) => { a.isDefault = false; });
  }
  user.addresses.push({
    label: label || 'Home',
    fullName: fullName || user.name,
    phone: phone || user.phone || '',
    line1,
    line2: line2 || '',
    city,
    state,
    postalCode,
    isDefault: Boolean(isDefault) || user.addresses.length === 0,
  });
  await user.save();
  res.status(201).json({ addresses: user.addresses });
});

export const deleteAddress = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  user.addresses = user.addresses.filter((a) => String(a._id) !== req.params.addressId);
  await user.save();
  res.json({ addresses: user.addresses });
});

// Admin endpoints
export const listCustomers = asyncHandler(async (_req, res) => {
  const users = await User.find().sort({ createdAt: -1 }).select('-__v');
  res.json({ users });
});

export const createUserByAdmin = asyncHandler(async (req, res) => {
  const { name, email, phone, role } = req.body || {};
  if (!name || !email) {
    return res.status(400).json({ error: 'Name and email are required.' });
  }
  const normalizedEmail = String(email).trim().toLowerCase();
  const exists = await User.findOne({ email: normalizedEmail });
  if (exists) {
    return res.status(409).json({ error: 'A user with this email already exists.' });
  }
  const newUser = await User.create({
    firebaseUID: `pending-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: String(name).trim(),
    email: normalizedEmail,
    phone: String(phone || '').trim(),
    role: role === 'admin' || normalizedEmail === 'adhikaripradeep11@gmail.com' ? 'admin' : 'customer',
  });

  await AdminActivityLog.create({
    adminUser: req.user._id,
    actorEmail: req.user.email,
    action: `Created ${newUser.role} user`,
    entityType: 'User',
    entityId: String(newUser._id),
    details: newUser.email,
  });

  res.status(201).json({ user: newUser });
});

export const updateUserRole = asyncHandler(async (req, res) => {
  const target = await User.findById(req.params.id);
  if (!target) return res.status(404).json({ error: 'User not found.' });
  if (target.email?.toLowerCase() === 'adhikaripradeep11@gmail.com') {
    return res.status(400).json({ error: 'Primary admin role cannot be revoked.' });
  }
  target.role = req.body?.role === 'admin' ? 'admin' : 'customer';
  await target.save();
  res.json({ user: target });
});

export const toggleBlockUser = asyncHandler(async (req, res) => {
  const target = await User.findById(req.params.id);
  if (!target) return res.status(404).json({ error: 'User not found.' });
  target.isBlocked = !target.isBlocked;
  await target.save();

  await AdminActivityLog.create({
    adminUser: req.user._id,
    actorEmail: req.user.email,
    action: target.isBlocked ? 'Blocked user' : 'Unblocked user',
    entityType: 'User',
    entityId: String(target._id),
    details: target.email,
  });

  res.json({ user: target });
});
