import { asyncHandler } from '../utils/asyncHandler.js';
import User from '../models/User.js';

export const syncAuthProfile = asyncHandler(async (req, res) => {
  const { name, phone, photoURL } = req.body || {};
  const user = req.user;

  if (name) user.name = String(name).trim();
  if (phone !== undefined) user.phone = String(phone).trim();
  if (photoURL !== undefined) user.photoURL = String(photoURL).trim();
  await user.save();

  res.json({
    user: {
      id: user._id,
      firebaseUID: user.firebaseUID,
      name: user.name,
      email: user.email,
      phone: user.phone,
      photoURL: user.photoURL,
      role: user.role,
      addresses: user.addresses,
    },
  });
});

export const getCurrentUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('-__v');
  res.json({ user });
});
