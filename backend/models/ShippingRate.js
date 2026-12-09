import mongoose from 'mongoose';

const shippingRateSchema = new mongoose.Schema(
  {
    zone: { type: mongoose.Schema.Types.ObjectId, ref: 'ShippingZone', required: false, index: true },
    title: { type: String, required: true, trim: true },
    regions: { type: String, default: 'Nepal Nationwide', trim: true },
    rate: { type: Number, required: true, min: 0 },
    freeAboveAmount: { type: Number, default: 1499 },
    estimatedDays: { type: String, default: '2–5 business days' },
    codSupported: { type: Boolean, default: true },
    supportedPayments: {
      type: [String],
      enum: ['COD', 'ESEWA', 'KHALTI'],
      default: ['COD', 'ESEWA', 'KHALTI'],
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model('ShippingRate', shippingRateSchema);
