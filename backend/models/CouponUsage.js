import mongoose from 'mongoose';

const couponUsageSchema = new mongoose.Schema(
  {
    coupon: { type: mongoose.Schema.Types.ObjectId, ref: 'Coupon', required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
    discountApplied: { type: Number, required: true, min: 0 },
  },
  { timestamps: true }
);

export default mongoose.model('CouponUsage', couponUsageSchema);
