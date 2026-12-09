import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import http from 'http';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import mongoose from 'mongoose';
import multer from 'multer';
import { initializeApp, getApps, getApp, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import {
  StoreDocModel,
  UserModel,
  CategoryModel,
  ProductModel,
  BannerModel,
  OrderModel,
  ReviewModel,
} from './server/models.ts';

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'store-db.json');
const UPLOAD_DIR = path.resolve(process.cwd(), 'public', 'uploads');
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const PRIMARY_ADMIN_EMAIL = 'adhikaripradeep11@gmail.com';

// Initialize Firebase Admin safely
let firebaseAdminApp: ReturnType<typeof initializeApp> | null = null;
const firebaseProjectId = process.env.FIREBASE_PROJECT_ID || 'ecommerce-53f4c';
const firebasePrivateKey = process.env.FIREBASE_PRIVATE_KEY || '';
const firebaseClientEmail = process.env.FIREBASE_CLIENT_EMAIL || '';

try {
  if (firebasePrivateKey && firebasePrivateKey.includes('BEGIN PRIVATE KEY')) {
    const serviceAccount = {
      projectId: firebaseProjectId,
      clientEmail: firebaseClientEmail,
      privateKey: firebasePrivateKey.replace(/\\n/g, '\n'),
    };
    firebaseAdminApp = getApps().length ? getApp() : initializeApp({ credential: cert(serviceAccount) });
  } else if (firebaseProjectId) {
    firebaseAdminApp = getApps().length ? getApp() : initializeApp({ projectId: firebaseProjectId });
  }
} catch (err) {
  console.warn('Firebase Admin init notice:', (err as Error).message);
}

interface Variant {
  id: string;
  sku: string;
  size: string;
  color: string;
  colorHex: string;
  price: number;
  compareAtPrice?: number;
  stock: number;
}

interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  shortDescription: string;
  categorySlug: string;
  categoryName: string;
  brandName: string;
  ageGroup: string;
  material: string;
  price: number;
  compareAtPrice?: number;
  images: string[];
  featured: boolean;
  isNewArrival: boolean;
  isBestSeller: boolean;
  rating: number;
  reviewCount: number;
  variants: Variant[];
  createdAt: string;
}

interface OrderItem {
  productId: string;
  variantId: string;
  name: string;
  sku: string;
  size: string;
  color: string;
  image: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

interface Order {
  id: string;
  orderNumber: string;
  clientOrderToken?: string;
  userId?: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: {
    line1: string;
    line2?: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
  items: OrderItem[];
  subtotal: number;
  discountAmount: number;
  couponCode?: string;
  shippingZoneName: string;
  shippingCharge: number;
  totalAmount: number;
  paymentMethod: 'COD' | 'ESEWA' | 'KHALTI';
  paymentStatus: 'Pending' | 'Paid' | 'Refunded';
  paymentRef?: string;
  orderStatus: 'Order Placed' | 'Confirmed' | 'Packed' | 'Shipped' | 'Delivered' | 'Cancelled';
  trackingNote?: string;
  createdAt: string;
  updatedAt: string;
}

interface UserRecord {
  id: string;
  firebaseUID?: string;
  name: string;
  email: string;
  phone: string;
  photoURL?: string;
  role: 'customer' | 'admin';
  passwordHash: string;
  isBlocked: boolean;
  addresses: Array<{
    id: string;
    label: string;
    line1: string;
    city: string;
    state: string;
    postalCode: string;
    phone: string;
    isDefault: boolean;
  }>;
  wishlist: string[];
  createdAt: string;
}

interface StoreDatabase {
  settings: {
    storeName: string;
    tagline: string;
    supportEmail: string;
    supportPhone: string;
    currencySymbol: string;
    freeShippingThreshold: number;
    codShippingCost: number;
    freeShippingEnabled: boolean;
    codEnabled: boolean;
    announcementText: string;
    apkVersion: string;
    apkSizeLabel: string;
    paymentGateways?: {
      esewa: {
        enabled: boolean;
        label: string;
        mode: 'sandbox' | 'live';
        merchantCode: string;
        publicKey: string;
        secretKey: string;
      };
      khalti: {
        enabled: boolean;
        label: string;
        mode: 'sandbox' | 'live';
        publicKey: string;
        secretKey: string;
      };
    };
  };
  banners: Array<{
    id: string;
    title: string;
    subtitle: string;
    ctaLabel: string;
    ctaLink: string;
    image: string;
    active: boolean;
  }>;
  categories: Array<{
    id: string;
    name: string;
    slug: string;
    description: string;
    ageRange: string;
    image?: string;
    showInMenu?: boolean;
    menuOrder?: number;
  }>;
  brands: Array<{
    id: string;
    name: string;
    slug: string;
    origin: string;
  }>;
  products: Product[];
  coupons: Array<{
    id: string;
    code: string;
    type: 'percent' | 'fixed';
    value: number;
    minOrderAmount: number;
    maxDiscountAmount?: number;
    active: boolean;
    usageCount: number;
    description: string;
  }>;
  shippingZones: Array<{
    id: string;
    name: string;
    regions: string;
    rate: number;
    estimatedDays: string;
    active: boolean;
    supportedPayments?: Array<'COD' | 'ESEWA' | 'KHALTI'>;
  }>;
  reviews: Array<{
    id: string;
    productId: string;
    authorName: string;
    rating: number;
    title: string;
    comment: string;
    verified: boolean;
    createdAt: string;
  }>;
  testimonials: Array<{
    id: string;
    name: string;
    role: string;
    city: string;
    quote: string;
    rating?: number;
  }>;
  heroTags: Array<{
    id: string;
    title: string;
    subtitle: string;
    icon: 'truck' | 'shield' | 'file' | 'refresh' | 'tag' | 'star' | 'wallet' | 'package';
    active: boolean;
  }>;
  courierPartners: Array<{
    id: string;
    name: string;
    tagline?: string;
    logo?: string;
    website?: string;
    active: boolean;
  }>;
  supportContacts: Array<{
    id: string;
    type: 'email' | 'phone';
    label: string;
    value: string;
  }>;
  orders: Order[];
  users: UserRecord[];
  newsletter: string[];
  contactMessages: Array<{
    id: string;
    name: string;
    email: string;
    phone?: string;
    subject?: string;
    message: string;
    createdAt: string;
  }>;
  activityLogs: Array<{
    id: string;
    actorEmail: string;
    action: string;
    target: string;
    createdAt: string;
  }>;
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, stored: string): boolean {
  if (!stored || !stored.includes(':')) return false;
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const hashBuf = Buffer.from(hash, 'hex');
  if (derived.length !== hashBuf.length) return false;
  return crypto.timingSafeEqual(derived, hashBuf);
}

function signToken(payload: { id: string; email: string; role: string }): string {
  const data = Buffer.from(JSON.stringify({ ...payload, exp: Date.now() + 7 * 86400_000 })).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
  return `${data}.${sig}`;
}

function verifySessionToken(token: string): { id: string; email: string; role: string } | null {
  try {
    const [data, sig] = token.split('.');
    if (!data || !sig) return null;
    const expected = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
    if (sig.length !== expected.length) return null;
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
    const decoded = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
    if (!decoded.exp || decoded.exp < Date.now()) return null;
    return { id: decoded.id, email: decoded.email, role: decoded.role };
  } catch {
    return null;
  }
}

function createInitialData(): StoreDatabase {
  const now = new Date().toISOString();
  return {
    settings: {
      storeName: 'Kids Durbar',
      tagline: 'Heirloom Comfort for Little Royals',
      supportEmail: 'care@kidsdurbar.com',
      supportPhone: '+977 98110 44210',
      currencySymbol: 'NPR',
      freeShippingThreshold: 1499,
      codShippingCost: 100,
      freeShippingEnabled: false,
      codEnabled: true,
      announcementText: 'Free Cash on Delivery on orders above NPR 1,499 · Use code DURBAR10 for 10% off',
      apkVersion: '1.0.0',
      apkSizeLabel: '14.2 MB',
      paymentGateways: {
        esewa: {
          enabled: false,
          label: 'eSewa Digital Wallet',
          mode: 'sandbox',
          merchantCode: '',
          publicKey: '',
          secretKey: '',
        },
        khalti: {
          enabled: false,
          label: 'Khalti Digital Wallet',
          mode: 'sandbox',
          publicKey: '',
          secretKey: '',
        },
      },
    },
    banners: [
      {
        id: 'ban-1',
        title: 'Tailored Organic Cotton & Heirloom Play',
        subtitle: 'Breathable natural fibers, non-toxic beechwood toys, and everyday essentials crafted for ages 1 to 12.',
        ctaLabel: 'Explore Collection',
        ctaLink: '/shop',
        image: '/src/assets/images/hero_kids_durbar_1796704499000.jpg',
        active: true,
      },
      {
        id: 'ban-2',
        title: 'The Festive Linen & Wooden Castle Edit',
        subtitle: 'Small-batch hand-finished kurta sets paired with Montessori wooden architecture.',
        ctaLabel: 'Shop Festive & Toys',
        ctaLink: '/shop?category=festive-wear',
        image: '/src/assets/images/product_linen_kurta_set_1796704502261.jpg',
        active: true,
      },
    ],
    categories: [
      { id: 'cat-1', name: 'Festive Wear', slug: 'festive-wear', description: 'Organic cotton-linen ethnic silhouettes', ageRange: '1–12 yrs' },
      { id: 'cat-2', name: 'Everyday Apparel', slug: 'everyday-apparel', description: 'Durable denims, tees, and cardigans', ageRange: '1–10 yrs' },
      { id: 'cat-3', name: 'Wooden Toys', slug: 'wooden-toys', description: 'Montessori beechwood & heirloom playsets', ageRange: '2–8 yrs' },
      { id: 'cat-4', name: 'School & Travel', slug: 'school-travel', description: 'Waxed canvas packs & field accessories', ageRange: '4–12 yrs' },
      { id: 'cat-5', name: 'Knitwear & Dresses', slug: 'knitwear-dresses', description: 'Cable-knit layers & botanical cottons', ageRange: '1–10 yrs' },
    ],
    brands: [
      { id: 'br-1', name: 'Durbar Atelier', slug: 'durbar-atelier', origin: 'Jaipur' },
      { id: 'br-2', name: 'Little Timber', slug: 'little-timber', origin: 'Channapatna' },
      { id: 'br-3', name: 'Field & Loom', slug: 'field-loom', origin: 'Bengaluru' },
    ],
    products: [
      {
        id: 'prod-1',
        name: 'Sage Organic Linen Kurta & Trouser Set',
        slug: 'sage-organic-linen-kurta-set',
        shortDescription: 'Hand-loomed breathable linen kurta with subtle zari neckline embroidery and elastic waist ivory trousers.',
        description: 'Tailored from GOTS-certified organic cotton-linen blend for all-day celebration comfort. Features coconut shell buttons, soft cotton lining, and relaxed-fit trousers with deep pockets.',
        categorySlug: 'festive-wear',
        categoryName: 'Festive Wear',
        brandName: 'Durbar Atelier',
        ageGroup: '2–10 yrs',
        material: '100% Organic Cotton-Linen',
        price: 1899,
        compareAtPrice: 2299,
        images: ['/src/assets/images/product_linen_kurta_set_1796704502261.jpg'],
        featured: true,
        isNewArrival: true,
        isBestSeller: true,
        rating: 4.9,
        reviewCount: 28,
        variants: [
          { id: 'v-101', sku: 'KD-KUR-SAG-2Y', size: '2-3Y', color: 'Sage Green', colorHex: '#7A9A78', price: 1899, compareAtPrice: 2299, stock: 14 },
          { id: 'v-102', sku: 'KD-KUR-SAG-4Y', size: '4-5Y', color: 'Sage Green', colorHex: '#7A9A78', price: 1899, compareAtPrice: 2299, stock: 19 },
          { id: 'v-103', sku: 'KD-KUR-SAG-6Y', size: '6-7Y', color: 'Sage Green', colorHex: '#7A9A78', price: 1999, compareAtPrice: 2399, stock: 11 },
          { id: 'v-104', sku: 'KD-KUR-IVR-4Y', size: '4-5Y', color: 'Warm Ivory', colorHex: '#EDE6D6', price: 1899, compareAtPrice: 2299, stock: 8 },
        ],
        createdAt: now,
      },
      {
        id: 'prod-2',
        name: 'Indigo Selvedge Denim Dungaree & Breton Tee',
        slug: 'indigo-denim-dungaree-set',
        shortDescription: 'Soft enzyme-washed organic denim overalls paired with a yarn-dyed navy stripe jersey tee.',
        description: 'Built for playground climbs and weekend outings. Adjustable solid brass clasps grow with your child, while reinforced knee stitching ensures hand-me-down longevity.',
        categorySlug: 'everyday-apparel',
        categoryName: 'Everyday Apparel',
        brandName: 'Field & Loom',
        ageGroup: '1–8 yrs',
        material: 'Organic Twill Denim & Combed Jersey',
        price: 1649,
        compareAtPrice: 1999,
        images: ['/src/assets/images/product_denim_dungaree_1796704504014.jpg'],
        featured: true,
        isNewArrival: true,
        isBestSeller: false,
        rating: 4.8,
        reviewCount: 19,
        variants: [
          { id: 'v-201', sku: 'KD-DUN-IND-2Y', size: '2-3Y', color: 'Deep Indigo', colorHex: '#23395D', price: 1649, compareAtPrice: 1999, stock: 16 },
          { id: 'v-202', sku: 'KD-DUN-IND-4Y', size: '4-5Y', color: 'Deep Indigo', colorHex: '#23395D', price: 1649, compareAtPrice: 1999, stock: 22 },
          { id: 'v-203', sku: 'KD-DUN-IND-6Y', size: '6-7Y', color: 'Deep Indigo', colorHex: '#23395D', price: 1749, compareAtPrice: 2099, stock: 9 },
        ],
        createdAt: now,
      },
      {
        id: 'prod-3',
        name: 'Royal Citadel 48-Piece Beechwood Castle Blocks',
        slug: 'royal-citadel-beechwood-castle-blocks',
        shortDescription: 'Hand-sanded European beechwood blocks finished with water-based child-safe mineral pigments.',
        description: 'Encourages spatial reasoning, open-ended storytelling, and architectural balance. Includes arches, turrets, linen pennants, wooden staircases, and a cotton drawstring storage sack.',
        categorySlug: 'wooden-toys',
        categoryName: 'Wooden Toys',
        brandName: 'Little Timber',
        ageGroup: '3–8 yrs',
        material: 'FSC Beechwood & Non-Toxic Mineral Stain',
        price: 2499,
        compareAtPrice: 2899,
        images: ['/src/assets/images/product_wooden_castle_toys_1796704501430.jpg'],
        featured: true,
        isNewArrival: false,
        isBestSeller: true,
        rating: 5.0,
        reviewCount: 42,
        variants: [
          { id: 'v-301', sku: 'KD-TOY-CAS-STD', size: '48-Piece Set', color: 'Pastel Earth', colorHex: '#C29B7B', price: 2499, compareAtPrice: 2899, stock: 25 },
          { id: 'v-302', sku: 'KD-TOY-CAS-DLX', size: '72-Piece Deluxe', color: 'Natural Beech', colorHex: '#D8B88A', price: 3299, compareAtPrice: 3799, stock: 10 },
        ],
        createdAt: now,
      },
      {
        id: 'prod-4',
        name: 'Little Adventurer Waxed-Canvas Backpack',
        slug: 'little-adventurer-waxed-canvas-backpack',
        shortDescription: 'Weather-resistant mustard cotton canvas daypack with saddle-tan trim and padded ergonomic straps.',
        description: 'Designed for preschool, weekend picnics, and travel. Fits a tiffin box, water flask, and sketchbook with an easy-pinch magnetic buckle concealed beneath classic brass straps.',
        categorySlug: 'school-travel',
        categoryName: 'School & Travel',
        brandName: 'Field & Loom',
        ageGroup: '4–11 yrs',
        material: '14oz Waxed Cotton Canvas & Vegan Leather',
        price: 1599,
        compareAtPrice: 1899,
        images: ['/src/assets/images/product_explorer_backpack_1796704500901.jpg'],
        featured: true,
        isNewArrival: true,
        isBestSeller: true,
        rating: 4.8,
        reviewCount: 31,
        variants: [
          { id: 'v-401', sku: 'KD-BAG-OCH-10L', size: '10L Junior', color: 'Ochre Mustard', colorHex: '#B6862C', price: 1599, compareAtPrice: 1899, stock: 18 },
          { id: 'v-402', sku: 'KD-BAG-FOR-12L', size: '12L Explorer', color: 'Forest Olive', colorHex: '#3A5A40', price: 1799, compareAtPrice: 2099, stock: 12 },
        ],
        createdAt: now,
      },
      {
        id: 'prod-5',
        name: 'Dusty Rose Cable-Knit Cardigan & Botanical Dress',
        slug: 'dusty-rose-cable-knit-cardigan-dress',
        shortDescription: 'Two-piece heirloom knit cardigan over a hand-printed botanical cotton A-line frock.',
        description: 'Knitted from ultra-soft combed organic cotton yarn that never itches sensitive skin. Can be worn together for cooler evenings or styled separately year-round.',
        categorySlug: 'knitwear-dresses',
        categoryName: 'Knitwear & Dresses',
        brandName: 'Durbar Atelier',
        ageGroup: '2–9 yrs',
        material: '100% Combed Organic Cotton',
        price: 2149,
        compareAtPrice: 2499,
        images: ['/src/assets/images/product_knit_cardigan_dress_1796704501484.jpg'],
        featured: true,
        isNewArrival: false,
        isBestSeller: true,
        rating: 4.9,
        reviewCount: 24,
        variants: [
          { id: 'v-501', sku: 'KD-KNT-ROS-2Y', size: '2-3Y', color: 'Dusty Rose', colorHex: '#B87A7C', price: 2149, compareAtPrice: 2499, stock: 11 },
          { id: 'v-502', sku: 'KD-KNT-ROS-4Y', size: '4-5Y', color: 'Dusty Rose', colorHex: '#B87A7C', price: 2149, compareAtPrice: 2499, stock: 15 },
          { id: 'v-503', sku: 'KD-KNT-ROS-6Y', size: '6-7Y', color: 'Dusty Rose', colorHex: '#B87A7C', price: 2249, compareAtPrice: 2599, stock: 7 },
        ],
        createdAt: now,
      },
      {
        id: 'prod-6',
        name: 'Archival Cotton Festive Kurta Trio Gift Box',
        slug: 'archival-cotton-festive-gift-box',
        shortDescription: 'Curated celebration box featuring our sage linen kurta set paired with mini wooden keepsakes.',
        description: 'Presented in a reusable linen-wrapped keepsake box, ready for birthdays, naming ceremonies, and festive gifting.',
        categorySlug: 'festive-wear',
        categoryName: 'Festive Wear',
        brandName: 'Durbar Atelier',
        ageGroup: '1–6 yrs',
        material: 'Organic Linen & Beechwood Keepsake',
        price: 2799,
        compareAtPrice: 3199,
        images: ['/src/assets/images/hero_kids_durbar_1796704499000.jpg'],
        featured: false,
        isNewArrival: true,
        isBestSeller: false,
        rating: 4.7,
        reviewCount: 12,
        variants: [
          { id: 'v-601', sku: 'KD-GFT-MIX-2Y', size: '2-3Y', color: 'Sage & Birch', colorHex: '#6B8E6E', price: 2799, compareAtPrice: 3199, stock: 9 },
          { id: 'v-602', sku: 'KD-GFT-MIX-4Y', size: '4-5Y', color: 'Sage & Birch', colorHex: '#6B8E6E', price: 2799, compareAtPrice: 3199, stock: 6 },
        ],
        createdAt: now,
      },
    ],
    coupons: [
      { id: 'cup-1', code: 'DURBAR10', type: 'percent', value: 10, minOrderAmount: 999, maxDiscountAmount: 500, active: true, usageCount: 18, description: '10% off orders above NPR 999 (up to NPR 500)' },
      { id: 'cup-2', code: 'WELCOME250', type: 'fixed', value: 250, minOrderAmount: 1999, active: true, usageCount: 7, description: 'Flat NPR 250 off on orders above NPR 1,999' },
    ],
    shippingZones: [
      {
        id: 'ship-cod',
        name: 'Cash on Delivery',
        regions: 'Doorstep COD Delivery',
        rate: 100,
        estimatedDays: '2–5 business days',
        active: true,
        supportedPayments: ['COD', 'ESEWA', 'KHALTI'],
      },
    ],
    reviews: [],
    testimonials: [],
    heroTags: [
      { id: 'tag-1', title: 'Cash on Delivery', subtitle: 'Nationwide doorstep delivery', icon: 'truck', active: true },
      { id: 'tag-2', title: 'Certified Materials', subtitle: 'Organic cotton & wood', icon: 'shield', active: true },
      { id: 'tag-3', title: 'Instant PDF Invoice', subtitle: 'Generated on every order', icon: 'file', active: true },
      { id: 'tag-4', title: '7-Day Size Exchange', subtitle: 'Easy doorstep pickup', icon: 'refresh', active: true },
    ],
    courierPartners: [
      {
        id: 'cour-ncm',
        name: 'Nepal Can Move',
        tagline: 'Nationwide Express Logistics Partner',
        logo: '',
        website: 'https://www.nepalcanmove.com',
        active: true,
      },
    ],
    supportContacts: [
      { id: 'sup-email-1', type: 'email', label: 'Customer Care', value: 'care@kidsdurbar.com' },
      { id: 'sup-phone-1', type: 'phone', label: 'Support Mobile', value: '+977 98110 44210' },
    ],
    orders: [
      {
        id: 'ord-1001',
        orderNumber: 'KD-2026-1042',
        customerName: 'Aarav Sharma',
        customerEmail: 'aarav.sharma@example.com',
        customerPhone: '+91 98201 55412',
        shippingAddress: {
          line1: '14B Gulmohar Enclave',
          city: 'New Delhi',
          state: 'Delhi',
          postalCode: '110049',
          country: 'India',
        },
        items: [
          {
            productId: 'prod-1',
            variantId: 'v-102',
            name: 'Sage Organic Linen Kurta & Trouser Set',
            sku: 'KD-KUR-SAG-4Y',
            size: '4-5Y',
            color: 'Sage Green',
            image: '/src/assets/images/product_linen_kurta_set_1796704502261.jpg',
            unitPrice: 1899,
            quantity: 1,
            lineTotal: 1899,
          },
        ],
        subtotal: 1899,
        discountAmount: 190,
        couponCode: 'DURBAR10',
        shippingZoneName: 'Metro Express (Delhi NCR, Mumbai, Bengaluru)',
        shippingCharge: 0,
        totalAmount: 1709,
        paymentMethod: 'COD',
        paymentStatus: 'Pending',
        orderStatus: 'Shipped',
        trackingNote: 'Dispatched via BlueDart Surface · AWB #BD7741290',
        createdAt: new Date(Date.now() - 86400_000 * 2).toISOString(),
        updatedAt: new Date(Date.now() - 3600_000 * 5).toISOString(),
      },
    ],
    users: [
      {
        id: 'usr-admin-pradeep',
        name: 'Pradeep Adhikari',
        email: PRIMARY_ADMIN_EMAIL,
        phone: '',
        role: 'admin',
        passwordHash: '',
        isBlocked: false,
        addresses: [],
        wishlist: [],
        createdAt: now,
      },
      {
        id: 'usr-customer-1',
        name: 'Aarav Sharma',
        email: 'aarav.sharma@example.com',
        phone: '+91 98201 55412',
        role: 'customer',
        passwordHash: hashPassword('CustomerDemo123!'),
        isBlocked: false,
        addresses: [
          {
            id: 'addr-1',
            label: 'Home',
            line1: '14B Gulmohar Enclave',
            city: 'New Delhi',
            state: 'Delhi',
            postalCode: '110049',
            phone: '+91 98201 55412',
            isDefault: true,
          },
        ],
        wishlist: ['prod-3', 'prod-5'],
        createdAt: now,
      },
    ],
    newsletter: ['aarav.sharma@example.com'],
    contactMessages: [],
    activityLogs: [
      { id: 'log-1', actorEmail: PRIMARY_ADMIN_EMAIL, action: 'Primary Admin provisioned', target: PRIMARY_ADMIN_EMAIL, createdAt: now },
    ],
  };
}

let mongoConnected = false;
let memoryCache: StoreDatabase | null = null;

function loadLocalCacheSync(): StoreDatabase {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    if (!fs.existsSync(DB_FILE)) {
      const initial = createInitialData();
      fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2));
      return initial;
    }
    return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  } catch (err) {
    console.warn('Local JSON cache read warning, using in-memory initial seed:', (err as Error).message);
    return createInitialData();
  }
}

async function initMongoAndLoadCache(): Promise<void> {
  if (!memoryCache) {
    memoryCache = loadLocalCacheSync();
  }

  const uri = process.env.MONGODB_URI?.trim();
  if (uri) {
    try {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000, connectTimeoutMS: 5000 });
      mongoConnected = true;
      console.log('Connected to MongoDB Atlas database');

      const existingMeta = await StoreDocModel.findOne({ key: 'meta' }).lean() as { payload?: Partial<StoreDatabase> } | null;
      if (!existingMeta) {
        const seed = createInitialData();
        await Promise.all([
          StoreDocModel.create({
            key: 'meta',
            payload: {
              settings: seed.settings,
              brands: seed.brands,
              coupons: seed.coupons,
              shippingZones: seed.shippingZones,
              testimonials: seed.testimonials,
              heroTags: seed.heroTags,
              courierPartners: seed.courierPartners,
              supportContacts: seed.supportContacts,
              newsletter: seed.newsletter,
              contactMessages: seed.contactMessages,
              activityLogs: seed.activityLogs,
            },
          }),
          UserModel.insertMany(seed.users),
          CategoryModel.insertMany(seed.categories),
          ProductModel.insertMany(seed.products),
          BannerModel.insertMany(seed.banners),
          OrderModel.insertMany(seed.orders),
          ReviewModel.insertMany(seed.reviews),
        ]);
        memoryCache = seed;
      } else {
        const [users, categories, products, banners, orders, reviews] = await Promise.all([
          UserModel.find().lean(),
          CategoryModel.find().lean(),
          ProductModel.find().lean(),
          BannerModel.find().lean(),
          OrderModel.find().lean(),
          ReviewModel.find().lean(),
        ]);
        const meta = existingMeta.payload || {};
        const fallback = createInitialData();
        memoryCache = {
          settings: meta.settings || fallback.settings,
          brands: meta.brands || fallback.brands,
          coupons: meta.coupons || fallback.coupons,
          shippingZones: meta.shippingZones || fallback.shippingZones,
          testimonials: meta.testimonials || fallback.testimonials,
          heroTags: meta.heroTags || fallback.heroTags,
          courierPartners: meta.courierPartners || fallback.courierPartners,
          supportContacts: meta.supportContacts || fallback.supportContacts,
          newsletter: meta.newsletter || [],
          contactMessages: meta.contactMessages || [],
          activityLogs: meta.activityLogs || [],
          users: (users as unknown as UserRecord[]).length ? (users as unknown as UserRecord[]) : fallback.users,
          categories: categories as unknown as StoreDatabase['categories'],
          products: products as unknown as Product[],
          banners: banners as unknown as StoreDatabase['banners'],
          orders: orders as unknown as Order[],
          reviews: reviews as unknown as StoreDatabase['reviews'],
        };
      }
    } catch (err) {
      console.error('MongoDB connection failed, falling back to local JSON store:', (err as Error).message);
      mongoConnected = false;
    }
  }

  if (memoryCache) {
    let dirty = false;
    if (memoryCache.settings.currencySymbol === '₹') {
      memoryCache.settings.currencySymbol = 'NPR';
      memoryCache.settings.announcementText = memoryCache.settings.announcementText.replace(/₹/g, 'NPR ');
      dirty = true;
    }
    const existingAdmin = memoryCache.users.find((u) => u.email.toLowerCase() === PRIMARY_ADMIN_EMAIL);
    if (!existingAdmin) {
      memoryCache.users.unshift({
        id: 'usr-admin-pradeep',
        name: 'Pradeep Adhikari',
        email: PRIMARY_ADMIN_EMAIL,
        phone: '',
        role: 'admin',
        passwordHash: '',
        isBlocked: false,
        addresses: [],
        wishlist: [],
        createdAt: new Date().toISOString(),
      });
      dirty = true;
    } else if (existingAdmin.role !== 'admin') {
      existingAdmin.role = 'admin';
      existingAdmin.isBlocked = false;
      dirty = true;
    }
    if (dirty) await persistDb(memoryCache);
  }
}

function readDb(): StoreDatabase {
  if (!memoryCache) {
    memoryCache = createInitialData();
  }
  return memoryCache;
}

async function persistDb(db: StoreDatabase): Promise<void> {
  memoryCache = db;
  if (mongoConnected) {
    try {
      await StoreDocModel.findOneAndUpdate(
        { key: 'meta' },
        {
          payload: {
            settings: db.settings,
            brands: db.brands,
            coupons: db.coupons,
            shippingZones: db.shippingZones,
            testimonials: db.testimonials,
            heroTags: db.heroTags,
            courierPartners: db.courierPartners,
            supportContacts: db.supportContacts,
            newsletter: db.newsletter,
            contactMessages: db.contactMessages,
            activityLogs: db.activityLogs,
          },
        },
        { upsert: true }
      );
      await Promise.all([
        UserModel.deleteMany({}).then(() => (db.users.length ? UserModel.insertMany(db.users) : null)),
        CategoryModel.deleteMany({}).then(() => (db.categories.length ? CategoryModel.insertMany(db.categories) : null)),
        ProductModel.deleteMany({}).then(() => (db.products.length ? ProductModel.insertMany(db.products) : null)),
        BannerModel.deleteMany({}).then(() => (db.banners.length ? BannerModel.insertMany(db.banners) : null)),
        OrderModel.deleteMany({}).then(() => (db.orders.length ? OrderModel.insertMany(db.orders) : null)),
        ReviewModel.deleteMany({}).then(() => (db.reviews.length ? ReviewModel.insertMany(db.reviews) : null)),
      ]);
      return;
    } catch (err) {
      console.error('MongoDB sync error:', (err as Error).message);
    }
  }

  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}

function writeDb(db: StoreDatabase): void {
  void persistDb(db);
}

interface AuthedRequest extends Request {
  authUser?: { id: string; email: string; role: string };
}

async function attachAuth(req: AuthedRequest, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    const token = header.slice(7).trim();
    const verified = verifySessionToken(token);
    if (verified) {
      req.authUser = verified;
      return next();
    }
    if (firebaseAdminApp) {
      try {
        const decoded = await getAuth(firebaseAdminApp).verifyIdToken(token);
        const db = readDb();
        const email = (decoded.email || '').toLowerCase();
        const user = db.users.find((u) => u.email.toLowerCase() === email || u.firebaseUID === decoded.uid);
        if (user && !user.isBlocked) {
          req.authUser = { id: user.id, email: user.email, role: email === PRIMARY_ADMIN_EMAIL ? 'admin' : user.role };
          return next();
        }
      } catch {
        // invalid token
      }
    }
  }
  next();
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  if (!req.authUser) return res.status(401).json({ error: 'Authentication required.' });
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  if (!req.authUser) return res.status(401).json({ error: 'Authentication required.' });
  if (req.authUser.role !== 'admin') return res.status(403).json({ error: 'Admin access required.' });
  next();
}

function calculateCouponDiscount(coupon: StoreDatabase['coupons'][number] | undefined, subtotal: number): number {
  if (!coupon || !coupon.active || subtotal < coupon.minOrderAmount) return 0;
  let discount = coupon.type === 'percent' ? Math.round((subtotal * coupon.value) / 100) : coupon.value;
  if (coupon.maxDiscountAmount && discount > coupon.maxDiscountAmount) {
    discount = coupon.maxDiscountAmount;
  }
  return Math.min(discount, subtotal);
}

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}
const uploadStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    const safeExt = ['.jpg', '.jpeg', '.png', '.webp', '.gif'].includes(ext) ? ext : '.jpg';
    cb(null, `kd-${Date.now()}-${crypto.randomBytes(4).toString('hex')}${safeExt}`);
  },
});
const uploadMiddleware = multer({
  storage: uploadStorage,
  limits: { fileSize: 5 * 1024 * 1024, files: 8 },
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) {
      return cb(new Error('Only image files are allowed.'));
    }
    cb(null, true);
  },
});

async function startServer() {
  memoryCache = loadLocalCacheSync();

  const app = express();
  app.use(express.json({ limit: '10mb' }));
  app.use('/uploads', express.static(UPLOAD_DIR));
  app.use('/src/assets/images', express.static(path.resolve(process.cwd(), 'src/assets/images')));
  app.use(attachAuth);

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'kids-durbar-api', database: mongoConnected ? 'mongodb' : 'local-json' });
  });

  const getPublicSettingsPayload = (db: StoreDatabase) => {
    const { paymentGateways: _secretGw, ...safeSettings } = db.settings;
    return safeSettings;
  };

  const sanitizeGatewaysForPublic = (db: StoreDatabase) => {
    const gw = db.settings.paymentGateways;
    const esewaConfigured = Boolean(gw?.esewa?.merchantCode || gw?.esewa?.publicKey || gw?.esewa?.secretKey);
    const khaltiConfigured = Boolean(gw?.khalti?.publicKey || gw?.khalti?.secretKey);
    return {
      cod: { enabled: db.settings.codEnabled, label: 'Cash on Delivery' },
      esewa: { enabled: Boolean(gw?.esewa?.enabled), configured: esewaConfigured, label: gw?.esewa?.label || 'eSewa Digital Wallet', mode: gw?.esewa?.mode || 'sandbox' },
      khalti: { enabled: Boolean(gw?.khalti?.enabled), configured: khaltiConfigured, label: gw?.khalti?.label || 'Khalti Digital Wallet', mode: gw?.khalti?.mode || 'sandbox', publicKey: gw?.khalti?.enabled ? (gw?.khalti?.publicKey || '') : '' },
    };
  };

  const sanitizeGatewaysForAdmin = (db: StoreDatabase) => {
    const gw = db.settings.paymentGateways;
    const maskSecret = (val?: string) => (val ? `••••${val.slice(-4)}` : '');
    return {
      cod: { enabled: db.settings.codEnabled, label: 'Cash on Delivery' },
      esewa: {
        enabled: Boolean(gw?.esewa?.enabled),
        configured: Boolean(gw?.esewa?.merchantCode || gw?.esewa?.publicKey || gw?.esewa?.secretKey),
        label: gw?.esewa?.label || 'eSewa Digital Wallet',
        mode: gw?.esewa?.mode || 'sandbox',
        merchantCode: gw?.esewa?.merchantCode || '',
        publicKey: gw?.esewa?.publicKey || '',
        hasSecretKey: Boolean(gw?.esewa?.secretKey),
        secretKeyMask: maskSecret(gw?.esewa?.secretKey),
      },
      khalti: {
        enabled: Boolean(gw?.khalti?.enabled),
        configured: Boolean(gw?.khalti?.publicKey || gw?.khalti?.secretKey),
        label: gw?.khalti?.label || 'Khalti Digital Wallet',
        mode: gw?.khalti?.mode || 'sandbox',
        publicKey: gw?.khalti?.publicKey || '',
        hasSecretKey: Boolean(gw?.khalti?.secretKey),
        secretKeyMask: maskSecret(gw?.khalti?.secretKey),
      },
    };
  };

  app.get('/api/settings', (_req, res) => {
    const db = readDb();
    const hasCustomAdmin = db.users.some((u) => u.role === 'admin' && Boolean(u.passwordHash)) || Boolean(process.env.ADMIN_PASSCODE);
    res.json({
      settings: getPublicSettingsPayload(db),
      banners: db.banners.filter((b) => b.active),
      heroTags: (db.heroTags || []).filter((t) => t.active),
      courierPartners: (db.courierPartners || []).filter((c) => c.active),
      supportContacts: db.supportContacts || [],
      categories: db.categories,
      brands: db.brands,
      testimonials: db.testimonials,
      reviews: db.reviews.slice(0, 12),
      shippingZones: db.shippingZones.filter((z) => z.active),
      paymentGateways: sanitizeGatewaysForPublic(db),
      adminClaimed: hasCustomAdmin,
      dbMode: mongoConnected ? 'mongodb' : 'local-json',
    });
  });

  app.post('/api/auth/firebase-sync', async (req, res) => {
    const authHeader = req.headers.authorization;
    let email = '';
    let uid = '';
    let name = '';
    let photoURL = '';

    if (authHeader && authHeader.startsWith('Bearer ') && firebaseAdminApp) {
      try {
        const idToken = authHeader.slice(7).trim();
        const decoded = await getAuth(firebaseAdminApp).verifyIdToken(idToken);
        email = (decoded.email || '').trim().toLowerCase();
        uid = decoded.uid;
        name = decoded.name || '';
        photoURL = decoded.picture || '';
      } catch {
        // fallback to body
      }
    }

    if (!email && req.body?.email) {
      email = String(req.body.email).trim().toLowerCase();
      name = req.body.name || '';
      uid = req.body.uid || '';
      photoURL = req.body.photoURL || '';
    }

    if (!email) {
      return res.status(400).json({ error: 'Email required for Firebase auth sync.' });
    }

    const db = readDb();
    let user = db.users.find((u) => u.email.toLowerCase() === email || (uid && u.firebaseUID === uid));
    const shouldBeAdmin = email === PRIMARY_ADMIN_EMAIL;

    if (!user) {
      user = {
        id: `usr-${crypto.randomUUID().slice(0, 8)}`,
        firebaseUID: uid || '',
        name: name || email.split('@')[0],
        email,
        phone: req.body?.phone || '',
        photoURL: photoURL || '',
        role: shouldBeAdmin ? 'admin' : 'customer',
        passwordHash: '',
        isBlocked: false,
        addresses: [],
        wishlist: [],
        createdAt: new Date().toISOString(),
      };
      db.users.unshift(user);
    } else {
      if (uid) user.firebaseUID = uid;
      if (name) user.name = name;
      if (photoURL) user.photoURL = photoURL;
      if (shouldBeAdmin) {
        user.role = 'admin';
        user.isBlocked = false;
      }
    }

    if (user.isBlocked) {
      return res.status(403).json({ error: 'This account is suspended. Contact store support.' });
    }

    await persistDb(db);
    const token = signToken({ id: user.id, email: user.email, role: user.role });
    res.json({
      token,
      user: {
        id: user.id,
        firebaseUID: user.firebaseUID,
        name: user.name,
        email: user.email,
        phone: user.phone,
        photoURL: user.photoURL,
        role: user.role,
        addresses: user.addresses,
        wishlist: user.wishlist,
      },
    });
  });

  app.post('/api/auth/register', async (req, res) => {
    const { name, email, phone, password } = req.body || {};
    if (!name || !email || !password || String(password).length < 6) {
      return res.status(400).json({ error: 'Name, valid email, and password (min 6 chars) are required.' });
    }
    const db = readDb();
    const normalizedEmail = String(email).trim().toLowerCase();
    if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }
    const newUser: UserRecord = {
      id: `usr-${crypto.randomUUID().slice(0, 8)}`,
      name: String(name).trim(),
      email: normalizedEmail,
      phone: String(phone || '').trim(),
      role: normalizedEmail === PRIMARY_ADMIN_EMAIL ? 'admin' : 'customer',
      passwordHash: hashPassword(String(password)),
      isBlocked: false,
      addresses: [],
      wishlist: [],
      createdAt: new Date().toISOString(),
    };
    db.users.unshift(newUser);
    await persistDb(db);
    const token = signToken({ id: newUser.id, email: newUser.email, role: newUser.role });
    res.status(201).json({
      token,
      user: { id: newUser.id, name: newUser.name, email: newUser.email, phone: newUser.phone, role: newUser.role, addresses: newUser.addresses, wishlist: newUser.wishlist },
    });
  });

  app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }
    const db = readDb();
    const normalizedEmail = String(email).trim().toLowerCase();

    if (process.env.ADMIN_PASSCODE && String(password) === process.env.ADMIN_PASSCODE) {
      let adminUser = db.users.find((u) => u.email.toLowerCase() === normalizedEmail && u.role === 'admin');
      if (!adminUser) {
        adminUser = {
          id: `usr-admin-${crypto.randomUUID().slice(0, 6)}`,
          name: 'Store Admin',
          email: normalizedEmail,
          phone: '',
          role: 'admin',
          passwordHash: hashPassword(String(password)),
          isBlocked: false,
          addresses: [],
          wishlist: [],
          createdAt: new Date().toISOString(),
        };
        db.users.unshift(adminUser);
        await persistDb(db);
      }
      const token = signToken({ id: adminUser.id, email: adminUser.email, role: 'admin' });
      return res.json({
        token,
        user: { id: adminUser.id, name: adminUser.name, email: adminUser.email, phone: adminUser.phone, role: 'admin', addresses: adminUser.addresses, wishlist: adminUser.wishlist },
      });
    }

    const user = db.users.find((u) => u.email.toLowerCase() === normalizedEmail);
    if (!user || !verifyPassword(String(password), user.passwordHash)) {
      return res.status(401).json({ error: 'Invalid email or password. Use Google Sign-In if registered via Gmail.' });
    }
    if (user.isBlocked) {
      return res.status(403).json({ error: 'This account is suspended. Contact store support.' });
    }
    const effectiveRole = normalizedEmail === PRIMARY_ADMIN_EMAIL ? 'admin' : user.role;
    const token = signToken({ id: user.id, email: user.email, role: effectiveRole });
    res.json({
      token,
      user: { id: user.id, name: user.name, email: user.email, phone: user.phone, role: effectiveRole, addresses: user.addresses, wishlist: user.wishlist },
    });
  });

  app.post('/api/auth/admin-claim', async (req, res) => {
    const db = readDb();
    const hasPasswordAdmin = db.users.some((u) => u.role === 'admin' && Boolean(u.passwordHash));
    if (process.env.ADMIN_PASSCODE || hasPasswordAdmin) {
      return res.status(403).json({ error: 'Admin password is already set. Please sign in.' });
    }
    const { name, email, password } = req.body || {};
    if (!email || !password || String(password).length < 8) {
      return res.status(400).json({ error: 'Email and password (min 8 chars) are required.' });
    }
    const normalizedEmail = String(email).trim().toLowerCase();
    let adminUser = db.users.find((u) => u.email.toLowerCase() === normalizedEmail);
    if (adminUser) {
      adminUser.role = 'admin';
      adminUser.passwordHash = hashPassword(String(password));
      if (name) adminUser.name = String(name).trim();
    } else {
      adminUser = {
        id: `usr-admin-${crypto.randomUUID().slice(0, 6)}`,
        name: String(name || 'Kids Durbar Admin').trim(),
        email: normalizedEmail,
        phone: '',
        role: 'admin',
        passwordHash: hashPassword(String(password)),
        isBlocked: false,
        addresses: [],
        wishlist: [],
        createdAt: new Date().toISOString(),
      };
      db.users.unshift(adminUser);
    }
    await persistDb(db);
    const token = signToken({ id: adminUser.id, email: adminUser.email, role: 'admin' });
    res.status(201).json({
      token,
      user: { id: adminUser.id, name: adminUser.name, email: adminUser.email, phone: adminUser.phone, role: 'admin', addresses: adminUser.addresses, wishlist: adminUser.wishlist },
    });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    const db = readDb();
    const user = db.users.find((u) => u.id === req.authUser?.id);
    if (!user) return res.status(404).json({ error: 'User not found.' });
    res.json({
      user: { id: user.id, name: user.name, email: user.email, phone: user.phone, photoURL: user.photoURL, role: user.role, addresses: user.addresses, wishlist: user.wishlist },
    });
  });

  app.get('/api/products', (req, res) => {
    const db = readDb();
    const { q, category, brand, featured, sort, maxPrice } = req.query;
    let list = [...db.products];
    if (q) {
      const needle = String(q).toLowerCase();
      list = list.filter((p) => p.name.toLowerCase().includes(needle) || p.categoryName.toLowerCase().includes(needle) || p.brandName.toLowerCase().includes(needle));
    }
    if (category && category !== 'all') {
      list = list.filter((p) => p.categorySlug === String(category));
    }
    if (brand && brand !== 'all') {
      list = list.filter((p) => p.brandName.toLowerCase() === String(brand).toLowerCase());
    }
    if (featured === 'true') list = list.filter((p) => p.featured);
    if (maxPrice) {
      const cap = Number(maxPrice);
      if (!Number.isNaN(cap) && cap > 0) list = list.filter((p) => p.price <= cap);
    }
    if (sort === 'price-asc') list.sort((a, b) => a.price - b.price);
    else if (sort === 'price-desc') list.sort((a, b) => b.price - a.price);
    else if (sort === 'rating') list.sort((a, b) => b.rating - a.rating);
    res.json({ products: list });
  });

  app.get('/api/products/:slug', (req, res) => {
    const db = readDb();
    const product = db.products.find((p) => p.slug === req.params.slug || p.id === req.params.slug);
    if (!product) return res.status(404).json({ error: 'Product not found.' });
    const reviews = db.reviews.filter((r) => r.productId === product.id);
    res.json({ product, reviews });
  });

  app.post('/api/reviews', (req, res) => {
    const { productId, authorName, rating, title, comment } = req.body || {};
    if (!productId || !authorName || !rating || !comment) {
      return res.status(400).json({ error: 'Product, name, rating, and review comment are required.' });
    }
    const db = readDb();
    const product = db.products.find((p) => p.id === productId);
    if (!product) return res.status(404).json({ error: 'Product not found.' });
    const review = {
      id: `rev-${Date.now()}`,
      productId: product.id,
      authorName: String(authorName).trim(),
      rating: Math.min(5, Math.max(1, Number(rating))),
      title: String(title || 'Verified Review').trim(),
      comment: String(comment).trim(),
      verified: true,
      createdAt: new Date().toISOString(),
    };
    db.reviews.unshift(review);
    const prodReviews = db.reviews.filter((r) => r.productId === product.id);
    product.reviewCount = prodReviews.length;
    product.rating = Number((prodReviews.reduce((acc, r) => acc + r.rating, 0) / prodReviews.length).toFixed(1));
    writeDb(db);
    res.status(201).json({ review, product });
  });

  app.post('/api/coupons/validate', (req, res) => {
    const { code, subtotal } = req.body || {};
    const db = readDb();
    const coupon = db.coupons.find((c) => c.code.toUpperCase() === String(code || '').trim().toUpperCase() && c.active);
    if (!coupon) return res.status(404).json({ error: 'Coupon code is invalid or expired.' });
    const numericSub = Number(subtotal || 0);
    if (numericSub < coupon.minOrderAmount) {
      return res.status(400).json({ error: `Minimum order of NPR ${coupon.minOrderAmount} required for ${coupon.code}.` });
    }
    const discountAmount = calculateCouponDiscount(coupon, numericSub);
    res.json({ coupon, discountAmount });
  });

  app.post('/api/orders', (req: AuthedRequest, res) => {
    const { customerName, customerEmail, customerPhone, shippingAddress, items, couponCode, shippingZoneId, paymentMethod: reqPaymentMethod } = req.body || {};
    if (!customerName || !customerEmail || !customerPhone || !shippingAddress?.line1 || !shippingAddress?.city || !shippingAddress?.postalCode) {
      return res.status(400).json({ error: 'Please complete all delivery contact and address fields.' });
    }
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Your cart is empty.' });
    }

    const db = readDb();
    const paymentMethod: 'COD' | 'ESEWA' | 'KHALTI' = reqPaymentMethod === 'ESEWA' ? 'ESEWA' : reqPaymentMethod === 'KHALTI' ? 'KHALTI' : 'COD';

    const activeZones = db.shippingZones.filter((z) => z.active);
    const zone = activeZones.find((z) => z.id === shippingZoneId) || activeZones[0];
    if (!zone) return res.status(400).json({ error: 'No active shipping tier is currently available.' });

    const verifiedItems: OrderItem[] = [];
    let subtotal = 0;

    for (const reqItem of items) {
      const qty = Math.max(1, Math.floor(Number(reqItem.quantity || 1)));
      const product = db.products.find((p) => p.id === reqItem.productId);
      if (!product) return res.status(400).json({ error: 'Product not found.' });
      const variant = product.variants.find((v) => v.id === reqItem.variantId) || product.variants[0];
      if (!variant) return res.status(400).json({ error: 'Product variant not found.' });
      const lineTotal = variant.price * qty;
      subtotal += lineTotal;
      verifiedItems.push({
        productId: product.id,
        variantId: variant.id,
        name: product.name,
        sku: variant.sku,
        size: variant.size,
        color: variant.color,
        image: product.images[0] || '',
        unitPrice: variant.price,
        quantity: qty,
        lineTotal,
      });
    }

    let discountAmount = 0;
    let appliedCoupon: string | undefined;
    if (couponCode) {
      const coupon = db.coupons.find((c) => c.code.toUpperCase() === String(couponCode).trim().toUpperCase() && c.active);
      if (coupon && subtotal >= coupon.minOrderAmount) {
        discountAmount = calculateCouponDiscount(coupon, subtotal);
        appliedCoupon = coupon.code;
        coupon.usageCount += 1;
      }
    }

    const netAfterDiscount = Math.max(0, subtotal - discountAmount);
    const qualifiesThreshold = db.settings.freeShippingThreshold > 0 && netAfterDiscount >= db.settings.freeShippingThreshold;
    const shippingCharge = db.settings.freeShippingEnabled || qualifiesThreshold ? 0 : zone.rate;
    const totalAmount = netAfterDiscount + shippingCharge;

    const now = new Date().toISOString();
    const orderNumber = `KD-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const newOrder: Order = {
      id: `ord-${crypto.randomUUID().slice(0, 8)}`,
      orderNumber,
      userId: req.authUser?.id,
      customerName: String(customerName).trim(),
      customerEmail: String(customerEmail).trim().toLowerCase(),
      customerPhone: String(customerPhone).trim(),
      shippingAddress: {
        line1: String(shippingAddress.line1).trim(),
        line2: shippingAddress.line2 ? String(shippingAddress.line2).trim() : '',
        city: String(shippingAddress.city).trim(),
        state: String(shippingAddress.state || 'Nepal').trim(),
        postalCode: String(shippingAddress.postalCode).trim(),
        country: 'Nepal',
      },
      items: verifiedItems,
      subtotal,
      discountAmount,
      couponCode: appliedCoupon,
      shippingZoneName: zone.name,
      shippingCharge,
      totalAmount,
      paymentMethod,
      paymentStatus: 'Pending',
      orderStatus: 'Order Placed',
      trackingNote: 'Order received and awaiting confirmation.',
      createdAt: now,
      updatedAt: now,
    };

    db.orders.unshift(newOrder);
    writeDb(db);
    res.status(201).json({ order: newOrder });
  });

  app.get('/api/orders/mine', requireAuth, (req: AuthedRequest, res) => {
    const db = readDb();
    const orders = db.orders.filter((o) => o.userId === req.authUser?.id || o.customerEmail.toLowerCase() === req.authUser?.email.toLowerCase());
    res.json({ orders });
  });

  app.post('/api/orders/track', (req, res) => {
    const orderNumber = String(req.body?.orderNumber || '').trim().toUpperCase();
    const customerEmail = String(req.body?.email || '').trim().toLowerCase();
    if (!orderNumber || !customerEmail) {
      return res.status(400).json({ error: 'Order number and checkout email are required.' });
    }

    const db = readDb();
    const order = db.orders.find(
      (item) =>
        item.orderNumber.toUpperCase() === orderNumber &&
        item.customerEmail.trim().toLowerCase() === customerEmail
    );
    if (!order) {
      return res.status(404).json({ error: 'Order not found. Check the order number and checkout email.' });
    }
    res.json({
      order: {
        orderNumber: order.orderNumber,
        orderStatus: order.orderStatus,
        trackingNote: order.trackingNote,
        createdAt: order.createdAt,
        updatedAt: order.updatedAt,
      },
    });
  });

  app.post('/api/newsletter', (req, res) => {
    const { email } = req.body || {};
    if (!email || !String(email).includes('@')) return res.status(400).json({ error: 'Valid email required.' });
    const db = readDb();
    const clean = String(email).trim().toLowerCase();
    if (!db.newsletter.includes(clean)) {
      db.newsletter.push(clean);
      writeDb(db);
    }
    res.json({ subscribed: true });
  });

  app.post('/api/contact', async (req, res) => {
    const name = String(req.body?.name || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const phone = String(req.body?.phone || '').trim();
    const subject = String(req.body?.subject || '').trim();
    const message = String(req.body?.message || '').trim();
    if (!name || !email || !message) {
      return res.status(400).json({ error: 'Name, email, and message are required.' });
    }
    if (name.length > 100 || email.length > 254 || phone.length > 40 || subject.length > 120 || message.length > 3000) {
      return res.status(400).json({ error: 'One or more fields exceed the allowed length.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Enter a valid email address.' });
    }

    const db = readDb();
    if (!Array.isArray(db.contactMessages)) db.contactMessages = [];
    const contactMessage = {
      id: `contact-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`,
      name,
      email,
      phone,
      subject,
      message,
      createdAt: new Date().toISOString(),
    };
    db.contactMessages.unshift(contactMessage);
    await persistDb(db);
    res.status(201).json({ submitted: true });
  });

  // ADMIN ROUTES
  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    const db = readDb();
    const totalRevenue = db.orders.filter((o) => o.orderStatus !== 'Cancelled').reduce((sum, o) => sum + o.totalAmount, 0);
    const totalStock = db.products.reduce((sum, p) => sum + p.variants.reduce((vs, v) => vs + v.stock, 0), 0);
    const lowStockVariants = db.products.flatMap((p) =>
      p.variants.filter((v) => v.stock <= 10).map((v) => ({ productId: p.id, productName: p.name, sku: v.sku, size: v.size, color: v.color, stock: v.stock }))
    );

    res.json({
      dbMode: mongoConnected ? 'mongodb' : 'local-json',
      kpis: {
        totalRevenue,
        totalOrders: db.orders.length,
        totalProducts: db.products.length,
        totalCustomers: db.users.filter((u) => u.role === 'customer').length,
        totalStock,
      },
      lowStockVariants,
      orders: db.orders,
      products: db.products,
      categories: db.categories,
      brands: db.brands,
      coupons: db.coupons,
      shippingZones: db.shippingZones,
      banners: db.banners,
      heroTags: db.heroTags || [],
      courierPartners: db.courierPartners || [],
      supportContacts: db.supportContacts || [],
      testimonials: db.testimonials,
      reviews: db.reviews,
      contactMessages: db.contactMessages || [],
      settings: getPublicSettingsPayload(db),
      paymentGateways: sanitizeGatewaysForAdmin(db),
      users: db.users.map((u) => ({ id: u.id, name: u.name, email: u.email, phone: u.phone, photoURL: u.photoURL, role: u.role, isBlocked: u.isBlocked, createdAt: u.createdAt })),
      activityLogs: db.activityLogs.slice(0, 30),
    });
  });

  const slugify = (value: string) =>
    value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'collection';

  app.post('/api/admin/upload', requireAdmin, uploadMiddleware.array('images', 8), (req, res) => {
    const files = (req.files || []) as Express.Multer.File[];
    if (!files.length) return res.status(400).json({ error: 'Select at least one image to upload.' });
    res.status(201).json({ urls: files.map((file) => `/uploads/${file.filename}`) });
  });

  app.post('/api/admin/products', requireAdmin, async (req, res) => {
    const body = req.body || {};
    const name = String(body.name || '').trim();
    const category = readDb().categories.find((item) => item.slug === String(body.categorySlug || ''));
    const price = Number(body.price);
    const variantsInput = Array.isArray(body.variants) ? (body.variants as Array<Partial<Variant>>) : [];
    if (!name || !category) return res.status(400).json({ error: 'Product name and a valid category are required.' });
    if (!Number.isFinite(price) || price < 0) return res.status(400).json({ error: 'Enter a valid product price.' });
    if (!variantsInput.length || variantsInput.some((variant) => !variant.size || !variant.color || !variant.sku)) {
      return res.status(400).json({ error: 'Add at least one complete size and stock variant.' });
    }

    const db = readDb();
    const id = `prod-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
    const baseSlug = slugify(name);
    const slug = `${baseSlug}-${crypto.randomBytes(3).toString('hex')}`;
    const product: Product = {
      id,
      name,
      slug,
      description: String(body.description || ''),
      shortDescription: String(body.shortDescription || ''),
      categorySlug: category.slug,
      categoryName: category.name,
      brandName: String(body.brandName || 'Durbar Atelier'),
      ageGroup: String(body.ageGroup || '2–10 yrs'),
      material: String(body.material || '100% Organic Cotton'),
      price,
      compareAtPrice: Number.isFinite(Number(body.compareAtPrice)) ? Number(body.compareAtPrice) : undefined,
      images: Array.isArray(body.images) ? body.images.filter((image: unknown): image is string => typeof image === 'string') : [],
      featured: body.featured === true,
      isNewArrival: body.isNewArrival === true,
      isBestSeller: body.isBestSeller === true,
      rating: 5,
      reviewCount: 0,
      variants: variantsInput.map((variant) => ({
        id: String(variant.id || `variant-${crypto.randomBytes(4).toString('hex')}`),
        sku: String(variant.sku),
        size: String(variant.size),
        color: String(variant.color),
        colorHex: String(variant.colorHex || '#14532D'),
        price: Number.isFinite(Number(variant.price)) ? Number(variant.price) : price,
        compareAtPrice: Number.isFinite(Number(variant.compareAtPrice)) ? Number(variant.compareAtPrice) : undefined,
        stock: Math.max(0, Number(variant.stock) || 0),
      })),
      createdAt: new Date().toISOString(),
    };
    db.products.unshift(product);
    await persistDb(db);
    res.status(201).json({ product });
  });

  app.put('/api/admin/products/:id', requireAdmin, async (req, res) => {
    const db = readDb();
    const product = db.products.find((item) => item.id === req.params.id);
    if (!product) return res.status(404).json({ error: 'Product not found.' });
    const body = req.body || {};
    const name = String(body.name ?? product.name).trim();
    const categorySlug = String(body.categorySlug ?? product.categorySlug);
    const category = db.categories.find((item) => item.slug === categorySlug);
    const price = Number(body.price ?? product.price);
    const variantsInput = Array.isArray(body.variants) ? (body.variants as Array<Partial<Variant>>) : product.variants;
    if (!name || !category) return res.status(400).json({ error: 'Product name and a valid category are required.' });
    if (!Number.isFinite(price) || price < 0) return res.status(400).json({ error: 'Enter a valid product price.' });
    if (!variantsInput.length || variantsInput.some((variant) => !variant.size || !variant.color || !variant.sku)) {
      return res.status(400).json({ error: 'Add at least one complete size and stock variant.' });
    }

    if (name !== product.name) {
      const baseSlug = slugify(name);
      product.slug = `${baseSlug}-${crypto.randomBytes(3).toString('hex')}`;
    }
    product.name = name;
    product.description = String(body.description ?? product.description);
    product.shortDescription = String(body.shortDescription ?? product.shortDescription);
    product.categorySlug = category.slug;
    product.categoryName = category.name;
    product.brandName = String(body.brandName ?? product.brandName);
    product.ageGroup = String(body.ageGroup ?? product.ageGroup);
    product.material = String(body.material ?? product.material);
    product.price = price;
    product.compareAtPrice = body.compareAtPrice === '' || body.compareAtPrice === null
      ? undefined
      : Number.isFinite(Number(body.compareAtPrice))
        ? Number(body.compareAtPrice)
        : product.compareAtPrice;
    product.images = Array.isArray(body.images)
      ? body.images.filter((image: unknown): image is string => typeof image === 'string')
      : product.images;
    product.featured = typeof body.featured === 'boolean' ? body.featured : product.featured;
    product.isNewArrival = typeof body.isNewArrival === 'boolean' ? body.isNewArrival : product.isNewArrival;
    product.isBestSeller = typeof body.isBestSeller === 'boolean' ? body.isBestSeller : product.isBestSeller;
    product.variants = variantsInput.map((variant) => ({
      id: String(variant.id || `variant-${crypto.randomBytes(4).toString('hex')}`),
      sku: String(variant.sku),
      size: String(variant.size),
      color: String(variant.color),
      colorHex: String(variant.colorHex || '#14532D'),
      price: Number.isFinite(Number(variant.price)) ? Number(variant.price) : price,
      compareAtPrice: Number.isFinite(Number(variant.compareAtPrice)) ? Number(variant.compareAtPrice) : undefined,
      stock: Math.max(0, Number(variant.stock) || 0),
    }));
    await persistDb(db);
    res.json({ product });
  });

  app.delete('/api/admin/products/:id', requireAdmin, async (req, res) => {
    const db = readDb();
    const productIndex = db.products.findIndex((item) => item.id === req.params.id);
    if (productIndex === -1) return res.status(404).json({ error: 'Product not found.' });
    db.products.splice(productIndex, 1);
    db.reviews = db.reviews.filter((review) => review.productId !== req.params.id);
    await persistDb(db);
    res.json({ deleted: true });
  });

  app.post('/api/admin/categories', requireAdmin, async (req, res) => {
    const body = req.body || {};
    const name = String(body.name || '').trim();
    if (!name) return res.status(400).json({ error: 'Category name is required.' });
    const db = readDb();
    const baseSlug = slugify(name);
    if (db.categories.some((category) => category.slug === baseSlug)) {
      return res.status(409).json({ error: 'A category with this name already exists.' });
    }
    const category = {
      id: `cat-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
      name,
      slug: baseSlug,
      description: String(body.description || ''),
      ageRange: String(body.ageRange || '1–12 yrs'),
      image: String(body.image || ''),
      showInMenu: body.showInMenu !== false,
      menuOrder: Number.isFinite(Number(body.menuOrder)) ? Number(body.menuOrder) : db.categories.length,
    };
    db.categories.push(category);
    await persistDb(db);
    res.status(201).json({ category });
  });

  app.put('/api/admin/categories/:id', requireAdmin, async (req, res) => {
    const db = readDb();
    const category = db.categories.find((item) => item.id === req.params.id);
    if (!category) return res.status(404).json({ error: 'Category not found.' });
    const body = req.body || {};
    const name = String(body.name ?? category.name).trim();
    if (!name) return res.status(400).json({ error: 'Category name is required.' });
    const nextSlug = slugify(name);
    if (db.categories.some((item) => item.id !== category.id && item.slug === nextSlug)) {
      return res.status(409).json({ error: 'A category with this name already exists.' });
    }
    const previousSlug = category.slug;
    category.name = name;
    category.slug = nextSlug;
    category.description = String(body.description ?? category.description);
    category.ageRange = String(body.ageRange ?? category.ageRange);
    category.image = String(body.image ?? category.image ?? '');
    category.showInMenu = typeof body.showInMenu === 'boolean' ? body.showInMenu : category.showInMenu !== false;
    category.menuOrder = Number.isFinite(Number(body.menuOrder)) ? Number(body.menuOrder) : category.menuOrder ?? 0;
    if (previousSlug !== nextSlug) {
      db.products.forEach((product) => {
        if (product.categorySlug === previousSlug) {
          product.categorySlug = nextSlug;
          product.categoryName = name;
        }
      });
    }
    await persistDb(db);
    res.json({ category });
  });

  app.delete('/api/admin/categories/:id', requireAdmin, async (req, res) => {
    const db = readDb();
    const category = db.categories.find((item) => item.id === req.params.id);
    if (!category) return res.status(404).json({ error: 'Category not found.' });
    if (db.products.some((product) => product.categorySlug === category.slug)) {
      return res.status(409).json({ error: 'Move or delete this category’s products before deleting the category.' });
    }
    db.categories = db.categories.filter((item) => item.id !== category.id);
    await persistDb(db);
    res.json({ deleted: true });
  });

  app.get('/api/admin/newsletter', requireAdmin, (_req, res) => {
    const db = readDb();
    const list = (db.newsletter || []).map((email, idx) => ({
      id: `sub-${idx}-${Buffer.from(email).toString('hex').slice(0, 8)}`,
      email,
    }));
    res.json({ newsletter: list });
  });

  app.post('/api/admin/newsletter', requireAdmin, async (req, res) => {
    const { email } = req.body || {};
    if (!email || !String(email).includes('@')) return res.status(400).json({ error: 'Valid email required.' });
    const db = readDb();
    const clean = String(email).trim().toLowerCase();
    if (!db.newsletter.includes(clean)) {
      db.newsletter.unshift(clean);
      await persistDb(db);
    }
    res.status(201).json({ email });
  });

  app.put('/api/admin/newsletter/:id', requireAdmin, async (req, res) => {
    const { email } = req.body || {};
    if (!email || !String(email).includes('@')) return res.status(400).json({ error: 'Valid email required.' });
    const db = readDb();
    const clean = String(email).trim().toLowerCase();
    const targetId = req.params.id;
    const idx = db.newsletter.findIndex((em, i) => `sub-${i}-${Buffer.from(em).toString('hex').slice(0, 8)}` === targetId || em === targetId);
    if (idx === -1) return res.status(404).json({ error: 'Subscriber not found.' });
    db.newsletter[idx] = clean;
    await persistDb(db);
    res.json({ email: clean });
  });

  app.delete('/api/admin/newsletter/:id', requireAdmin, async (req, res) => {
    const db = readDb();
    const targetId = req.params.id;
    db.newsletter = db.newsletter.filter((em, i) => {
      const gId = `sub-${i}-${Buffer.from(em).toString('hex').slice(0, 8)}`;
      return gId !== targetId && em !== targetId;
    });
    await persistDb(db);
    res.json({ deleted: true });
  });

  const httpServer = http.createServer(app);

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Kids Durbar server running on http://0.0.0.0:${PORT}`);
    void initMongoAndLoadCache();
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});