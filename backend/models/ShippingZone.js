import mongoose from 'mongoose';

const shippingZoneSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    regions: [{ type: String, trim: true }],
    postalPrefixes: [{ type: String, trim: true }],
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model('ShippingZone', shippingZoneSchema);
