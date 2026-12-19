import { asyncHandler } from '../utils/asyncHandler.js';
import Product from '../models/Product.js';
import ProductVariant from '../models/ProductVariant.js';
import Category from '../models/Category.js';
import Brand from '../models/Brand.js';
import Review from '../models/Review.js';
import AdminActivityLog from '../models/AdminActivityLog.js';
import { uploadBufferToCloudinary, deleteFromCloudinary } from '../services/cloudinaryService.js';

export const listProducts = asyncHandler(async (req, res) => {
  const { q, category, brand, featured, newArrival, bestSeller, minPrice, maxPrice, sort } = req.query;
  const filter = { isActive: true };

  if (q) {
    filter.$text = { $search: String(q) };
  }
  if (category && category !== 'all') {
    const catDoc = await Category.findOne({ slug: String(category) });
    if (catDoc) filter.category = catDoc._id;
  }
  if (brand && brand !== 'all') {
    const brandDoc = await Brand.findOne({ slug: String(brand) });
    if (brandDoc) filter.brand = brandDoc._id;
  }
  if (featured === 'true') filter.isFeatured = true;
  if (newArrival === 'true') filter.isNewArrival = true;
  if (bestSeller === 'true') filter.isBestSeller = true;
  if (minPrice || maxPrice) {
    filter.basePrice = {};
    if (minPrice) filter.basePrice.$gte = Number(minPrice);
    if (maxPrice) filter.basePrice.$lte = Number(maxPrice);
  }

  let sortObj = { createdAt: -1 };
  if (sort === 'price-asc') sortObj = { basePrice: 1 };
  else if (sort === 'price-desc') sortObj = { basePrice: -1 };
  else if (sort === 'rating') sortObj = { averageRating: -1 };
  else if (sort === 'featured') sortObj = { isFeatured: -1, createdAt: -1 };

  const products = await Product.find(filter)
    .populate('category', 'name slug')
    .populate('brand', 'name slug')
    .sort(sortObj)
    .lean();

  const productIds = products.map((p) => p._id);
  const [variants, ratingStats] = await Promise.all([
    ProductVariant.find({ product: { $in: productIds }, isActive: true }).lean(),
    Review.aggregate([
      { $match: { product: { $in: productIds }, isApproved: true } },
      { $group: { _id: '$product', averageRating: { $avg: '$rating' }, reviewCount: { $sum: 1 } } },
    ]),
  ]);
  const ratingsByProduct = new Map(ratingStats.map((stats) => [String(stats._id), stats]));

  const enriched = products.map((p) => ({
    ...p,
    variants: variants.filter((v) => String(v.product) === String(p._id)),
    averageRating: Number((ratingsByProduct.get(String(p._id))?.averageRating || 0).toFixed(1)),
    reviewCount: ratingsByProduct.get(String(p._id))?.reviewCount || 0,
  }));

  res.json({ products: enriched });
});

export const getProductBySlug = asyncHandler(async (req, res) => {
  const query = req.params.slug.match(/^[0-9a-fA-F]{24}$/)
    ? { _id: req.params.slug }
    : { slug: req.params.slug };

  const product = await Product.findOne(query)
    .populate('category', 'name slug')
    .populate('brand', 'name slug')
    .lean();

  if (!product) return res.status(404).json({ error: 'Product not found.' });

  const [variants, reviews] = await Promise.all([
    ProductVariant.find({ product: product._id, isActive: true }).lean(),
    Review.find({ product: product._id, isApproved: true }).sort({ createdAt: -1 }).lean(),
  ]);

  const averageRating = reviews.length
    ? Number((reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length).toFixed(1))
    : 0;
  res.json({ product: { ...product, variants, averageRating, reviewCount: reviews.length }, reviews });
});

export const createProduct = asyncHandler(async (req, res) => {
  const { name, shortDescription, description, category, subcategorySlug, brand, ageGroup, material, basePrice, compareAtPrice, isFeatured, isNewArrival, isBestSeller, variants } = req.body;
  const initialStock = req.body.stock === undefined ? 20 : Number(req.body.stock);
  if (!Number.isInteger(initialStock) || initialStock < 0) {
    return res.status(400).json({ error: 'Stock must be a non-negative whole number.' });
  }
  const slug = `${String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${Date.now().toString().slice(-4)}`;

  const product = await Product.create({
    name,
    slug,
    shortDescription: shortDescription || '',
    description: description || shortDescription || name,
    category,
    subcategorySlug: subcategorySlug ? String(subcategorySlug).trim().toLowerCase() : '',
    brand: brand || undefined,
    ageGroup: ageGroup || '2–10 yrs',
    material: material || '100% Organic Cotton',
    basePrice: Number(basePrice),
    compareAtPrice: compareAtPrice ? Number(compareAtPrice) : undefined,
    isFeatured: Boolean(isFeatured),
    isNewArrival: Boolean(isNewArrival),
    isBestSeller: Boolean(isBestSeller),
  });

  if (Array.isArray(variants) && variants.length > 0) {
    await ProductVariant.insertMany(
      variants.map((v, idx) => ({
        product: product._id,
        sku: v.sku || `KD-${String(product._id).slice(-5).toUpperCase()}-${idx + 1}`,
        size: v.size || '4-5Y',
        color: v.color || 'Default',
        colorHex: v.colorHex || '#14532D',
        price: Number(v.price ?? basePrice),
        stock: Number(v.stock ?? 10),
      }))
    );
  } else {
    await ProductVariant.create({
      product: product._id,
      sku: `KD-${String(product._id).slice(-6).toUpperCase()}`,
      size: '4-5Y',
      color: 'Signature',
      price: Number(basePrice),
      stock: initialStock,
    });
  }

  await AdminActivityLog.create({
    adminUser: req.user._id,
    actorEmail: req.user.email,
    action: 'Created product',
    entityType: 'Product',
    entityId: String(product._id),
    details: product.name,
  });

  res.status(201).json({ product });
});

export const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!product) return res.status(404).json({ error: 'Product not found.' });

  await AdminActivityLog.create({
    adminUser: req.user._id,
    actorEmail: req.user.email,
    action: 'Updated product',
    entityType: 'Product',
    entityId: String(product._id),
    details: product.name,
  });

  res.json({ product });
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ error: 'Product not found.' });

  for (const img of product.images || []) {
    if (img.publicId) await deleteFromCloudinary(img.publicId);
  }
  await ProductVariant.deleteMany({ product: product._id });
  await product.deleteOne();

  await AdminActivityLog.create({
    adminUser: req.user._id,
    actorEmail: req.user.email,
    action: 'Deleted product',
    entityType: 'Product',
    entityId: req.params.id,
    details: product.name,
  });

  res.json({ deleted: true });
});

export const uploadProductImages = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ error: 'Product not found.' });
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ error: 'Please attach at least one image file.' });
  }

  const replaceExisting = req.query.replace === 'true';
  const previousImages = replaceExisting
    ? product.images.map((image) => ({ publicId: image.publicId }))
    : [];
  const uploaded = [];
  try {
    for (const file of req.files) {
      const result = await uploadBufferToCloudinary(file.buffer, 'kids-durbar/products');
      uploaded.push({
        url: result.url,
        publicId: result.publicId,
        color: req.body?.color || '',
        isPrimary: replaceExisting
          ? uploaded.length === 0
          : product.images.length === 0 && uploaded.length === 0,
      });
    }

    if (replaceExisting) product.images = uploaded;
    else product.images.push(...uploaded);
    await product.save();
  } catch (error) {
    await Promise.all(uploaded.map((image) => deleteFromCloudinary(image.publicId)));
    throw error;
  }
  for (const image of previousImages) {
    if (image.publicId) await deleteFromCloudinary(image.publicId);
  }
  res.json({ images: product.images });
});

export const deleteProductImage = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ error: 'Product not found.' });
  const target = product.images.id(req.params.imageId);
  if (!target) return res.status(404).json({ error: 'Image not found.' });

  if (target.publicId) await deleteFromCloudinary(target.publicId);
  product.images.pull(req.params.imageId);
  await product.save();
  res.json({ images: product.images });
});
