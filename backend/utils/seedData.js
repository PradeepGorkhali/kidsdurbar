import 'dotenv/config';
import { connectDB } from '../config/db.js';
import Category from '../models/Category.js';
import Brand from '../models/Brand.js';
import Product from '../models/Product.js';
import ProductVariant from '../models/ProductVariant.js';
import Coupon from '../models/Coupon.js';
import CouponUsage from '../models/CouponUsage.js';
import ShippingZone from '../models/ShippingZone.js';
import ShippingRate from '../models/ShippingRate.js';
import StoreSettings from '../models/StoreSettings.js';
import Testimonial from '../models/Testimonial.js';
import Banner from '../models/Banner.js';
import User from '../models/User.js';
import Order from '../models/Order.js';
import Review from '../models/Review.js';
import ContactMessage from '../models/ContactMessage.js';
import NewsletterSubscriber from '../models/NewsletterSubscriber.js';

const demoImage = (filename) => `/demo-content/products/${filename}`;

async function insertIfMissing(Model, filter, document) {
  return Model.findOneAndUpdate(filter, { $setOnInsert: document }, {
    upsert: true,
    new: true,
    setDefaultsOnInsert: true,
  });
}

async function seed() {
  await connectDB();
  console.log('Seeding Kids Durbar demo data...');

  if (!(await StoreSettings.exists({}))) {
    await StoreSettings.create({});
  }

  const categories = {};
  for (const category of [
    {
      name: 'Boy Fashion',
      slug: 'boy-fashion',
      description: 'Everyday and occasion clothing for boys.',
      ageRange: '1–12 yrs',
      image: { url: demoImage('product_linen_kurta_set_1796704502261.jpg') },
      displayOrder: 1,
      subcategories: [
        { name: 'T-Shirts', slug: 't-shirts', displayOrder: 1 },
        { name: 'Sets & Suits', slug: 'sets-suits', displayOrder: 2 },
        { name: 'Jeans & Trousers', slug: 'jeans-trousers', displayOrder: 3 },
        { name: 'Ethnic Wear', slug: 'ethnic-wear', displayOrder: 4 },
        { name: 'Winter Wear', slug: 'winter-wear', displayOrder: 5 },
      ],
    },
    {
      name: 'Girl Fashion',
      slug: 'girl-fashion',
      description: 'Dresses and everyday looks for girls.',
      ageRange: '1–12 yrs',
      image: { url: demoImage('product_knit_cardigan_dress_1796704501484.jpg') },
      displayOrder: 2,
      subcategories: [
        { name: 'Dresses', slug: 'dresses', displayOrder: 1 },
        { name: 'Frocks & Lehengas', slug: 'frocks-lehengas', displayOrder: 2 },
        { name: 'Tops & T-Shirts', slug: 'tops-t-shirts', displayOrder: 3 },
        { name: 'Skirts & Jeans', slug: 'skirts-jeans', displayOrder: 4 },
        { name: 'Ethnic Wear', slug: 'ethnic-wear', displayOrder: 5 },
      ],
    },
    {
      name: 'Footwear',
      slug: 'footwear',
      description: 'Comfortable footwear for every little step.',
      ageRange: '0–12 yrs',
      image: { url: demoImage('product_explorer_backpack_1796704500901.jpg') },
      displayOrder: 3,
      subcategories: [
        { name: 'Casual Shoes', slug: 'casual-shoes', displayOrder: 1 },
        { name: 'School Shoes', slug: 'school-shoes', displayOrder: 2 },
        { name: 'Sneakers', slug: 'sneakers', displayOrder: 3 },
        { name: 'Sandals', slug: 'sandals', displayOrder: 4 },
        { name: 'Boots', slug: 'boots', displayOrder: 5 },
      ],
    },
    {
      name: 'Toys',
      slug: 'toys',
      description: 'Learning, outdoor, and imaginative toys.',
      ageRange: '2–8 yrs',
      image: { url: demoImage('product_wooden_castle_toys_1796704501430.jpg') },
      displayOrder: 4,
      subcategories: [
        { name: 'Learning & Educational', slug: 'learning-educational', displayOrder: 1 },
        { name: 'Soft Toys', slug: 'soft-toys', displayOrder: 2 },
        { name: 'Ride-ons & Scooters', slug: 'ride-ons-scooters', displayOrder: 3 },
        { name: 'Action Figures', slug: 'action-figures', displayOrder: 4 },
        { name: 'Board Games', slug: 'board-games', displayOrder: 5 },
      ],
    },
    {
      name: 'Diapering',
      slug: 'diapering',
      description: 'Diapers and everyday changing essentials.',
      ageRange: '0–4 yrs',
      image: { url: demoImage('product_explorer_backpack_1796704500901.jpg') },
      displayOrder: 5,
      subcategories: [
        { name: 'Diapers', slug: 'diapers', displayOrder: 1 },
        { name: 'Pull-up Pants', slug: 'pull-up-pants', displayOrder: 2 },
        { name: 'Wipes', slug: 'wipes', displayOrder: 3 },
        { name: 'Rash Care', slug: 'rash-care', displayOrder: 4 },
        { name: 'Changing Bags', slug: 'changing-bags', displayOrder: 5 },
      ],
    },
    {
      name: 'Gear',
      slug: 'gear',
      description: 'Strollers, carriers, nursery gear and travel essentials.',
      ageRange: '0–8 yrs',
      image: { url: demoImage('product_explorer_backpack_1796704500901.jpg') },
      displayOrder: 6,
      subcategories: [
        { name: 'Strollers', slug: 'strollers', displayOrder: 1 },
        { name: 'Car Seats', slug: 'car-seats', displayOrder: 2 },
        { name: 'Baby Carriers', slug: 'baby-carriers', displayOrder: 3 },
        { name: 'Nursery Furniture', slug: 'nursery-furniture', displayOrder: 4 },
        { name: 'Travel Bags', slug: 'travel-bags', displayOrder: 5 },
      ],
    },
    {
      name: 'Feeding',
      slug: 'feeding',
      description: 'Mealtime essentials and feeding accessories.',
      ageRange: '0–6 yrs',
      image: { url: demoImage('product_explorer_backpack_1796704500901.jpg') },
      displayOrder: 7,
      subcategories: [
        { name: 'Bibs & Aprons', slug: 'bibs-aprons', displayOrder: 1 },
        { name: 'Sippers & Bottles', slug: 'sippers-bottles', displayOrder: 2 },
        { name: 'Bowls & Plates', slug: 'bowls-plates', displayOrder: 3 },
        { name: 'Baby Formula', slug: 'baby-formula', displayOrder: 4 },
        { name: 'High Chairs', slug: 'high-chairs', displayOrder: 5 },
      ],
    },
    {
      name: 'Bath',
      slug: 'bath',
      description: 'Bath time, skin care and everyday hygiene.',
      ageRange: '0–10 yrs',
      image: { url: demoImage('product_knit_cardigan_dress_1796704501484.jpg') },
      displayOrder: 8,
      subcategories: [
        { name: 'Towels', slug: 'towels', displayOrder: 1 },
        { name: 'Soap & Shampoo', slug: 'soap-shampoo', displayOrder: 2 },
        { name: 'Bath Toys', slug: 'bath-toys', displayOrder: 3 },
        { name: 'Lotions & Oils', slug: 'lotions-oils', displayOrder: 4 },
        { name: 'Skin Care', slug: 'skin-care', displayOrder: 5 },
      ],
    },
    {
      name: 'Nursery',
      slug: 'nursery',
      description: 'Comfortable sleep and nursery essentials.',
      ageRange: '3–12 yrs',
      image: { url: demoImage('product_denim_dungaree_1796704504014.jpg') },
      displayOrder: 9,
      subcategories: [
        { name: 'Cribs & Cots', slug: 'cribs-cots', displayOrder: 1 },
        { name: 'Mattresses', slug: 'mattresses', displayOrder: 2 },
        { name: 'Blankets', slug: 'blankets', displayOrder: 3 },
        { name: 'Night Lights', slug: 'night-lights', displayOrder: 4 },
        { name: 'Storage', slug: 'storage', displayOrder: 5 },
      ],
    },
  ]) {
    categories[category.slug] = await insertIfMissing(Category, { slug: category.slug }, category);
    await Category.updateOne(
      { slug: category.slug },
      { $set: { subcategories: category.subcategories || [], showInMenu: true, isActive: true } }
    );
  }
  await Category.updateMany(
    { slug: { $in: ['festive-wear', 'everyday-cotton', 'knitwear', 'wooden-toys', 'bags-accessories'] } },
    { $set: { isActive: false, showInMenu: false } }
  );

  const brands = {};
  for (const brand of [
    {
      name: 'Durbar Atelier',
      slug: 'durbar-atelier',
      origin: 'Nepal',
      description: 'Thoughtful everyday and occasion pieces for little ones.',
    },
    {
      name: 'Little Loom',
      slug: 'little-loom',
      origin: 'Nepal',
      description: 'Soft, versatile clothing made for busy days.',
    },
    {
      name: 'Playwood Studio',
      slug: 'playwood-studio',
      origin: 'Nepal',
      description: 'Simple wooden toys for imaginative play.',
    },
  ]) {
    brands[brand.slug] = await insertIfMissing(Brand, { slug: brand.slug }, brand);
  }

  const productSpecs = [
    {
      name: 'Sage Organic Linen Kurta & Trouser Set',
      slug: 'sage-organic-linen-kurta-set',
      shortDescription: 'A breathable kurta set for celebrations and family gatherings.',
      description: 'Demo product: a soft cotton-linen kurta and trouser set designed for comfortable festive wear.',
      category: 'boy-fashion',
      subcategory: 'sets-suits',
      brand: 'durbar-atelier',
      ageGroup: '2–8 yrs',
      material: 'Organic cotton-linen blend',
      basePrice: 1899,
      compareAtPrice: 2299,
      images: [{ url: demoImage('product_linen_kurta_set_1796704502261.jpg'), isPrimary: true }],
      tags: ['festive', 'linen', 'demo'],
      isFeatured: true,
      isNewArrival: true,
      isBestSeller: true,
      averageRating: 4.9,
      reviewCount: 1,
      variants: [
        { sku: 'KD-KUR-SAG-2Y', size: '2-3Y', color: 'Sage Green', colorHex: '#7A9A78', price: 1899, stock: 14 },
        { sku: 'KD-KUR-SAG-4Y', size: '4-5Y', color: 'Sage Green', colorHex: '#7A9A78', price: 1899, stock: 19 },
      ],
    },
    {
      name: 'Cozy Cloud Knit Cardigan Dress',
      slug: 'cozy-cloud-knit-cardigan-dress',
      shortDescription: 'A soft knit layer with an easy, playful silhouette.',
      description: 'Demo product: a comfortable knit dress for cool mornings, playdates, and relaxed weekends.',
      category: 'girl-fashion',
      subcategory: 'dresses',
      brand: 'little-loom',
      ageGroup: '2–8 yrs',
      material: 'Soft cotton knit',
      basePrice: 1699,
      compareAtPrice: 1999,
      images: [{ url: demoImage('product_knit_cardigan_dress_1796704501484.jpg'), isPrimary: true }],
      tags: ['knitwear', 'everyday', 'demo'],
      isFeatured: true,
      isNewArrival: true,
      variants: [
        { sku: 'KD-KNT-CLD-2Y', size: '2-3Y', color: 'Cream', colorHex: '#E8DDC7', price: 1699, stock: 8 },
        { sku: 'KD-KNT-CLD-4Y', size: '4-5Y', color: 'Cream', colorHex: '#E8DDC7', price: 1699, stock: 12 },
      ],
    },
    {
      name: 'Forest Friends Wooden Castle Blocks',
      slug: 'forest-friends-wooden-castle-blocks',
      shortDescription: 'A versatile wooden playset for building little worlds.',
      description: 'Demo product: smooth wooden blocks encourage open-ended building and imaginative play.',
      category: 'toys',
      subcategory: 'learning-educational',
      brand: 'playwood-studio',
      ageGroup: '3–8 yrs',
      material: 'Smooth-finished beechwood',
      basePrice: 1299,
      compareAtPrice: 1599,
      images: [{ url: demoImage('product_wooden_castle_toys_1796704501430.jpg'), isPrimary: true }],
      tags: ['wooden toys', 'play', 'demo'],
      isFeatured: true,
      isBestSeller: true,
      variants: [
        { sku: 'KD-TOY-CAS-STD', size: 'One Size', color: 'Natural Wood', colorHex: '#C79B67', price: 1299, stock: 22 },
      ],
    },
    {
      name: 'Tiny Trail Explorer Backpack',
      slug: 'tiny-trail-explorer-backpack',
      shortDescription: 'A lightweight backpack for school days and small adventures.',
      description: 'Demo product: a compact everyday backpack with room for a water bottle and favorite essentials.',
      category: 'gear',
      subcategory: 'travel-bags',
      brand: 'durbar-atelier',
      ageGroup: '3–10 yrs',
      material: 'Durable cotton canvas',
      basePrice: 1399,
      compareAtPrice: 1699,
      images: [{ url: demoImage('product_explorer_backpack_1796704500901.jpg'), isPrimary: true }],
      tags: ['backpack', 'school', 'demo'],
      isFeatured: true,
      isNewArrival: true,
      variants: [
        { sku: 'KD-BAG-EXP-STD', size: 'One Size', color: 'Forest Green', colorHex: '#45634A', price: 1399, stock: 16 },
      ],
    },
    {
      name: 'Indigo Daydream Denim Dungaree',
      slug: 'indigo-daydream-denim-dungaree',
      shortDescription: 'An easy-fit dungaree made for all-day play.',
      description: 'Demo product: a soft denim dungaree with adjustable straps and practical pockets.',
      category: 'boy-fashion',
      subcategory: 'jeans-trousers',
      brand: 'little-loom',
      ageGroup: '2–8 yrs',
      material: 'Soft cotton denim',
      basePrice: 1799,
      compareAtPrice: 2099,
      images: [{ url: demoImage('product_denim_dungaree_1796704504014.jpg'), isPrimary: true }],
      tags: ['denim', 'everyday', 'demo'],
      isFeatured: true,
      isBestSeller: true,
      variants: [
        { sku: 'KD-DNM-IND-2Y', size: '2-3Y', color: 'Indigo', colorHex: '#385A78', price: 1799, stock: 10 },
        { sku: 'KD-DNM-IND-4Y', size: '4-5Y', color: 'Indigo', colorHex: '#385A78', price: 1799, stock: 7 },
      ],
    },
  ];

  const products = {};
  const variants = {};
  for (const spec of productSpecs) {
    const { variants: variantSpecs, category, subcategory, brand, ...productData } = spec;
    const product = await insertIfMissing(
      Product,
      { slug: productData.slug },
      {
        ...productData,
        category: categories[category]._id,
        subcategorySlug: subcategory || '',
        brand: brands[brand]._id,
      }
    );
    products[product.slug] = product;
    await Product.updateOne(
      { _id: product._id },
      { $set: { category: categories[category]._id, subcategorySlug: subcategory || '' } }
    );

    if (product.images.length === 0 && productData.images?.length) {
      product.images = productData.images;
      await product.save();
    }

    for (const variant of variantSpecs) {
      variants[variant.sku] = await insertIfMissing(
        ProductVariant,
        { sku: variant.sku },
        { ...variant, product: product._id }
      );
    }
  }

  for (const banner of [
    {
      title: 'Tailored Organic Cotton & Heirloom Play',
      subtitle: 'Breathable natural fibers and thoughtful playthings for little adventures.',
      ctaLabel: 'Explore Collection',
      ctaLink: '/shop',
      image: { url: '/demo-content/hero_kids_durbar_1796704499000.jpg', publicId: '' },
      placement: 'hero',
      displayOrder: 0,
      isActive: true,
    },
    {
      title: 'A Little More Room for Wonder',
      subtitle: 'Open-ended wooden play for building, imagining, and discovering.',
      ctaLabel: 'Shop Wooden Toys',
      ctaLink: '/shop',
      image: { url: demoImage('product_wooden_castle_toys_1796704501430.jpg'), publicId: '' },
      placement: 'hero',
      displayOrder: 1,
      isActive: true,
    },
    {
      title: 'Everyday Pieces for Big Little Days',
      subtitle: 'Comfortable favorites made for running, resting, and everything between.',
      ctaLabel: 'Shop Everyday',
      ctaLink: '/shop',
      image: { url: demoImage('product_denim_dungaree_1796704504014.jpg'), publicId: '' },
      placement: 'hero',
      displayOrder: 2,
      isActive: true,
    },
  ]) {
    await insertIfMissing(Banner, { title: banner.title }, banner);
  }

  await Banner.updateOne(
    {
      title: 'Tailored Organic Cotton & Heirloom Play',
      'image.url': '/src/assets/images/hero_kids_durbar_1796704499000.jpg',
    },
    { $set: { 'image.url': '/demo-content/hero_kids_durbar_1796704499000.jpg' } }
  );

  for (const testimonial of [
    {
      name: 'Demo Parent One',
      role: 'Sample Content',
      city: 'Kathmandu',
      quote: 'Demo testimonial: the soft fabrics and thoughtful sizing made choosing an outfit simple.',
      rating: 5,
    },
    {
      name: 'Demo Parent Two',
      role: 'Sample Content',
      city: 'Lalitpur',
      quote: 'Demo testimonial: our wooden playset has inspired a new castle-building adventure every day.',
      rating: 5,
    },
    {
      name: 'Demo Parent Three',
      role: 'Sample Content',
      city: 'Pokhara',
      quote: 'Demo testimonial: practical pieces, comfortable materials, and a lovely unboxing experience.',
      rating: 4,
    },
  ]) {
    await insertIfMissing(Testimonial, { name: testimonial.name, quote: testimonial.quote }, testimonial);
  }

  for (const coupon of [
    {
      code: 'DURBAR10',
      type: 'percent',
      value: 10,
      minOrderAmount: 999,
      maxDiscountAmount: 500,
      description: 'Sample welcome offer: 10% off eligible orders.',
      isActive: true,
    },
    {
      code: 'SAMPLE10',
      type: 'percent',
      value: 10,
      minOrderAmount: 0,
      maxDiscountAmount: 500,
      usageCount: 1,
      description: 'Demo-only coupon used by the sample order.',
      isActive: true,
    },
    {
      code: 'LITTLE200',
      type: 'fixed',
      value: 200,
      minOrderAmount: 1499,
      description: 'Sample fixed discount for eligible orders.',
      isActive: true,
    },
  ]) {
    await insertIfMissing(Coupon, { code: coupon.code }, coupon);
  }

  const kathmanduZone = await insertIfMissing(
    ShippingZone,
    { name: 'Demo Kathmandu Valley' },
    { name: 'Demo Kathmandu Valley', regions: ['Kathmandu', 'Lalitpur', 'Bhaktapur'], isActive: true }
  );
  const nationwideZone = await insertIfMissing(
    ShippingZone,
    { name: 'Demo Nationwide' },
    { name: 'Demo Nationwide', regions: ['Nepal Nationwide'], isActive: true }
  );

  await insertIfMissing(
    ShippingRate,
    { title: 'Demo Valley Delivery' },
    {
      zone: kathmanduZone._id,
      title: 'Demo Valley Delivery',
      regions: 'Kathmandu Valley',
      rate: 100,
      freeAboveAmount: 1499,
      estimatedDays: '1–3 business days',
      codSupported: true,
      supportedPayments: ['COD'],
      isActive: true,
    }
  );
  await insertIfMissing(
    ShippingRate,
    { title: 'Demo Nationwide Delivery' },
    {
      zone: nationwideZone._id,
      title: 'Demo Nationwide Delivery',
      regions: 'Nepal Nationwide',
      rate: 150,
      freeAboveAmount: 1999,
      estimatedDays: '3–7 business days',
      codSupported: true,
      supportedPayments: ['COD'],
      isActive: true,
    }
  );

  const demoUsers = [];
  for (const user of [
    {
      firebaseUID: 'demo-customer-one',
      name: 'Demo Customer One',
      email: 'demo.customer.one@example.invalid',
      phone: '0000000000',
      role: 'customer',
      addresses: [{
        label: 'Demo Home',
        fullName: 'Demo Customer One',
        phone: '0000000000',
        line1: 'Demo Address 1',
        city: 'Kathmandu',
        state: 'Bagmati',
        postalCode: '00000',
        country: 'Nepal',
        isDefault: true,
      }],
    },
    {
      firebaseUID: 'demo-customer-two',
      name: 'Demo Customer Two',
      email: 'demo.customer.two@example.invalid',
      phone: '0000000000',
      role: 'customer',
      addresses: [{
        label: 'Demo Home',
        fullName: 'Demo Customer Two',
        phone: '0000000000',
        line1: 'Demo Address 2',
        city: 'Pokhara',
        state: 'Gandaki',
        postalCode: '00000',
        country: 'Nepal',
        isDefault: true,
      }],
    },
  ]) {
    demoUsers.push(await insertIfMissing(User, { email: user.email }, user));
  }

  const demoCoupon = await Coupon.findOne({ code: 'SAMPLE10' });
  const kurta = products['sage-organic-linen-kurta-set'];
  const castle = products['forest-friends-wooden-castle-blocks'];
  const demoOrders = [
    {
      orderNumber: 'DEMO-2026-001',
      clientOrderToken: 'demo-order-token-001',
      user: demoUsers[0]._id,
      customerName: demoUsers[0].name,
      customerEmail: demoUsers[0].email,
      customerPhone: demoUsers[0].phone,
      shippingAddress: {
        line1: 'Demo Address 1',
        city: 'Kathmandu',
        state: 'Bagmati',
        postalCode: '00000',
        country: 'Nepal',
      },
      items: [{
        product: kurta._id,
        variant: variants['KD-KUR-SAG-2Y']._id,
        productName: kurta.name,
        sku: 'KD-KUR-SAG-2Y',
        size: '2-3Y',
        color: 'Sage Green',
        imageUrl: kurta.images[0]?.url || '',
        unitPrice: 1899,
        quantity: 1,
        lineTotal: 1899,
      }],
      subtotal: 1899,
      discountAmount: 190,
      couponCode: 'SAMPLE10',
      shippingZoneName: 'Demo Kathmandu Valley',
      shippingCharge: 100,
      totalAmount: 1809,
      paymentMethod: 'COD',
      paymentStatus: 'Pending',
      orderStatus: 'Shipped',
      trackingNote: 'Demo order: sample package is on its way.',
      invoiceNumber: 'DEMO-INV-001',
    },
    {
      orderNumber: 'DEMO-2026-002',
      clientOrderToken: 'demo-order-token-002',
      user: demoUsers[1]._id,
      customerName: demoUsers[1].name,
      customerEmail: demoUsers[1].email,
      customerPhone: demoUsers[1].phone,
      shippingAddress: {
        line1: 'Demo Address 2',
        city: 'Pokhara',
        state: 'Gandaki',
        postalCode: '00000',
        country: 'Nepal',
      },
      items: [{
        product: castle._id,
        variant: variants['KD-TOY-CAS-STD']._id,
        productName: castle.name,
        sku: 'KD-TOY-CAS-STD',
        size: 'One Size',
        color: 'Natural Wood',
        imageUrl: castle.images[0]?.url || '',
        unitPrice: 1299,
        quantity: 1,
        lineTotal: 1299,
      }],
      subtotal: 1299,
      discountAmount: 0,
      couponCode: '',
      shippingZoneName: 'Demo Nationwide',
      shippingCharge: 150,
      totalAmount: 1449,
      paymentMethod: 'COD',
      paymentStatus: 'Paid',
      orderStatus: 'Delivered',
      trackingNote: 'Demo order: sample package delivered.',
      invoiceNumber: 'DEMO-INV-002',
    },
  ];

  for (const orderData of demoOrders) {
    const order = await insertIfMissing(Order, { orderNumber: orderData.orderNumber }, orderData);
    if (order.couponCode === 'SAMPLE10' && demoCoupon) {
      await insertIfMissing(CouponUsage, { order: order._id }, {
        coupon: demoCoupon._id,
        user: order.user,
        order: order._id,
        discountApplied: order.discountAmount,
      });
    }
  }

  for (const review of [
    {
      product: kurta._id,
      authorName: 'Demo Reviewer One',
      rating: 5,
      title: 'Demo review',
      comment: 'Sample review: a comfortable fit and a soft fabric.',
      isVerifiedPurchase: false,
      isApproved: true,
    },
    {
      product: castle._id,
      authorName: 'Demo Reviewer Two',
      rating: 5,
      title: 'Demo review',
      comment: 'Sample review: lots of ways to build and play.',
      isVerifiedPurchase: false,
      isApproved: true,
    },
  ]) {
    await insertIfMissing(Review, { product: review.product, authorName: review.authorName, title: review.title }, review);
  }

  for (const message of [
    {
      name: 'Demo Visitor One',
      email: 'demo.visitor.one@example.invalid',
      subject: 'Demo product question',
      message: 'Sample contact message: could you share the size guide for the linen set?',
      status: 'new',
    },
    {
      name: 'Demo Visitor Two',
      email: 'demo.visitor.two@example.invalid',
      subject: 'Demo delivery question',
      message: 'Sample contact message: what is the estimated delivery time for Pokhara?',
      status: 'read',
    },
  ]) {
    await insertIfMissing(ContactMessage, { email: message.email, subject: message.subject }, message);
  }

  for (const email of ['demo.newsletter.one@example.invalid', 'demo.newsletter.two@example.invalid']) {
    await insertIfMissing(NewsletterSubscriber, { email }, { email, isActive: true });
  }

  console.log('Seed complete. Demo products, storefront content, and labeled sample admin records are ready.');
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
