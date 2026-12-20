import mongoose from 'mongoose';

const storeSettingsSchema = new mongoose.Schema(
  {
    storeName: { type: String, default: 'Kids Durbar' },
    tagline: { type: String, default: 'Heirloom Comfort for Little Royals' },
    supportEmail: { type: String, default: 'care@kidsdurbar.com' },
    supportPhone: { type: String, default: '+91 98110 44210' },
    currencyCode: { type: String, default: 'NPR' },
    currencySymbol: { type: String, default: 'NPR ' },
    codShippingCost: { type: Number, default: 100 },
    freeShippingEnabled: { type: Boolean, default: false },
    freeShippingThreshold: { type: Number, default: 1499 },
    codEnabled: { type: Boolean, default: true },
    underConstructionEnabled: { type: Boolean, default: false },
    underConstructionMessage: {
      type: String,
      trim: true,
      maxlength: 200,
      default: "We're making a few improvements. Please check back soon.",
    },
    paymentGateways: {
      esewa: {
        enabled: { type: Boolean, default: false },
        label: { type: String, default: 'eSewa Digital Wallet' },
        mode: { type: String, enum: ['sandbox', 'live'], default: 'sandbox' },
        merchantCode: { type: String, default: '' },
        publicKey: { type: String, default: '' },
        secretKey: { type: String, default: '' },
      },
      khalti: {
        enabled: { type: Boolean, default: false },
        label: { type: String, default: 'Khalti Digital Wallet' },
        mode: { type: String, enum: ['sandbox', 'live'], default: 'sandbox' },
        publicKey: { type: String, default: '' },
        secretKey: { type: String, default: '' },
      },
    },
    announcementText: { type: String, default: 'Free Cash on Delivery on orders above NPR 1,499 · Use code DURBAR10 for 10% off' },
    apkVersion: { type: String, default: '1.0.0' },
    apkDownloadUrl: { type: String, default: '/api/app/download-apk' },
    homepageSections: {
      showHero: { type: Boolean, default: true },
      showFeatured: { type: Boolean, default: true },
      showTestimonials: { type: Boolean, default: true },
    },
    storefrontMetaSeeded: { type: Boolean, default: false },
    heroTags: {
      type: [
        {
          id: { type: String, required: true },
          title: { type: String, required: true },
          subtitle: { type: String, default: '' },
          icon: {
            type: String,
            enum: ['truck', 'shield', 'file', 'refresh', 'tag', 'star', 'wallet', 'package'],
            default: 'truck',
          },
          active: { type: Boolean, default: true },
        },
      ],
      default: [
        { id: 'ht-1', title: 'Cash on Delivery', subtitle: 'Available nationwide', icon: 'truck', active: true },
        { id: 'ht-2', title: 'Certified Materials', subtitle: 'GOTS Cotton & FSC Wood', icon: 'shield', active: true },
        { id: 'ht-3', title: 'Instant PDF Invoice', subtitle: 'Generated for every order', icon: 'file', active: true },
        { id: 'ht-4', title: '7-Day Size Exchange', subtitle: 'Hassle-free doorstep pickup', icon: 'refresh', active: true },
      ],
    },
    courierPartners: {
      type: [
        {
          id: { type: String, required: true },
          name: { type: String, required: true },
          tagline: { type: String, default: '' },
          logo: { type: String, default: '' },
          logoPublicId: { type: String, default: '' },
          website: { type: String, default: '' },
          active: { type: Boolean, default: true },
        },
      ],
      default: [
        {
          id: 'cour-ncm',
          name: 'Nepal Can Move',
          tagline: 'Nationwide Express Logistics Partner',
          logo: '',
          website: 'https://www.nepalcanmove.com',
          active: true,
        },
      ],
    },
    supportContacts: {
      type: [
        {
          id: { type: String, required: true },
          type: { type: String, enum: ['email', 'phone'], required: true },
          label: { type: String, default: '' },
          value: { type: String, required: true },
        },
      ],
      default: [
        { id: 'sup-email-1', type: 'email', label: 'Customer Care', value: 'care@kidsdurbar.com' },
        { id: 'sup-phone-1', type: 'phone', label: 'Support Mobile', value: '+977 98110 44210' },
      ],
    },
  },
  { timestamps: true }
);

export default mongoose.model('StoreSettings', storeSettingsSchema);
