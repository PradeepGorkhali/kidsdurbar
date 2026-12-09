import mongoose from 'mongoose';

const storeDocSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    payload: { type: mongoose.Schema.Types.Mixed, required: true },
  },
  { timestamps: true }
);

export const StoreDocModel = mongoose.models.StoreDoc || mongoose.model('StoreDoc', storeDocSchema);

const userSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    firebaseUID: { type: String, sparse: true, index: true },
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, default: '' },
    photoURL: { type: String, default: '' },
    role: { type: String, enum: ['customer', 'admin'], default: 'customer' },
    passwordHash: { type: String, default: '' },
    isBlocked: { type: Boolean, default: false },
    addresses: { type: [mongoose.Schema.Types.Mixed], default: [] },
    wishlist: { type: [String], default: [] },
    createdAt: { type: String, default: () => new Date().toISOString() },
  },
  { timestamps: true }
);

export const UserModel = mongoose.models.KdUser || mongoose.model('KdUser', userSchema);

const categorySchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    description: { type: String, default: '' },
    ageRange: { type: String, default: '1–12 yrs' },
    image: { type: String, default: '' },
    showInMenu: { type: Boolean, default: true },
    menuOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const CategoryModel = mongoose.models.KdCategory || mongoose.model('KdCategory', categorySchema);

const productSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    description: { type: String, default: '' },
    shortDescription: { type: String, default: '' },
    categorySlug: { type: String, required: true },
    categoryName: { type: String, required: true },
    brandName: { type: String, default: 'Durbar Atelier' },
    ageGroup: { type: String, default: '2–10 yrs' },
    material: { type: String, default: '100% Organic Cotton' },
    price: { type: Number, required: true },
    compareAtPrice: { type: Number },
    images: { type: [String], default: [] },
    featured: { type: Boolean, default: true },
    isNewArrival: { type: Boolean, default: true },
    isBestSeller: { type: Boolean, default: false },
    rating: { type: Number, default: 5 },
    reviewCount: { type: Number, default: 0 },
    variants: { type: [mongoose.Schema.Types.Mixed], default: [] },
    createdAt: { type: String, default: () => new Date().toISOString() },
  },
  { timestamps: true }
);

export const ProductModel = mongoose.models.KdProduct || mongoose.model('KdProduct', productSchema);

const bannerSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    subtitle: { type: String, default: '' },
    ctaLabel: { type: String, default: 'Explore Collection' },
    ctaLink: { type: String, default: '/shop' },
    image: { type: String, required: true },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const BannerModel = mongoose.models.KdBanner || mongoose.model('KdBanner', bannerSchema);

const orderSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    orderNumber: { type: String, required: true, unique: true },
    clientOrderToken: { type: String, sparse: true },
    userId: { type: String },
    customerName: { type: String, required: true },
    customerEmail: { type: String, required: true },
    customerPhone: { type: String, required: true },
    shippingAddress: { type: mongoose.Schema.Types.Mixed, required: true },
    items: { type: [mongoose.Schema.Types.Mixed], required: true },
    subtotal: { type: Number, required: true },
    discountAmount: { type: Number, default: 0 },
    couponCode: { type: String },
    shippingZoneName: { type: String, default: 'Standard COD' },
    shippingCharge: { type: Number, default: 0 },
    totalAmount: { type: Number, required: true },
    paymentMethod: { type: String, default: 'COD' },
    paymentStatus: { type: String, default: 'Pending' },
    orderStatus: { type: String, default: 'Order Placed' },
    trackingNote: { type: String, default: '' },
    createdAt: { type: String, default: () => new Date().toISOString() },
    updatedAt: { type: String, default: () => new Date().toISOString() },
  },
  { timestamps: true }
);

export const OrderModel = mongoose.models.KdOrder || mongoose.model('KdOrder', orderSchema);

const reviewSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    productId: { type: String, required: true },
    authorName: { type: String, required: true },
    rating: { type: Number, required: true },
    title: { type: String, default: '' },
    comment: { type: String, required: true },
    verified: { type: Boolean, default: true },
    createdAt: { type: String, default: () => new Date().toISOString() },
  },
  { timestamps: true }
);

export const ReviewModel = mongoose.models.KdReview || mongoose.model('KdReview', reviewSchema);
