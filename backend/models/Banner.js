import mongoose from 'mongoose';

const bannerSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    subtitle: { type: String, default: '' },
    ctaLabel: { type: String, default: 'Shop Collection' },
    ctaLink: { type: String, default: '/shop' },
    image: {
      url: { type: String, required: true },
      publicId: { type: String, default: '' },
    },
    placement: { type: String, enum: ['hero', 'promo', 'category'], default: 'hero' },
    displayOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model('Banner', bannerSchema);
