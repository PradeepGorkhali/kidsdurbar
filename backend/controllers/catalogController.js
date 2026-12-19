import { asyncHandler } from '../utils/asyncHandler.js';
import Category from '../models/Category.js';
import Brand from '../models/Brand.js';
import Banner from '../models/Banner.js';
import Review from '../models/Review.js';
import Product from '../models/Product.js';
import Testimonial from '../models/Testimonial.js';
import { uploadBufferToCloudinary, deleteFromCloudinary } from '../services/cloudinaryService.js';

// Categories
function parseSubcategories(value) {
  if (!value) return [];
  let items = value;
  if (typeof value === 'string') {
    try {
      items = JSON.parse(value);
    } catch {
      items = value.split(',').map((name) => ({ name: name.trim() })).filter((item) => item.name);
    }
  }
  if (!Array.isArray(items)) return [];
  return items
    .map((item, index) => {
      const name = typeof item === 'string' ? item.trim() : String(item.name || '').trim();
      if (!name) return null;
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      return {
        name,
        slug,
        displayOrder: Number.isFinite(Number(item?.displayOrder)) ? Number(item.displayOrder) : index,
      };
    })
    .filter(Boolean);
}

export const listCategories = asyncHandler(async (_req, res) => {
  const categories = await Category.find({ isActive: true }).sort({ displayOrder: 1, name: 1 });
  res.json({ categories });
});

export const createCategory = asyncHandler(async (req, res) => {
  const { name, description, ageRange, showInMenu, displayOrder, subcategories } = req.body;
  if (!name || !String(name).trim()) return res.status(400).json({ error: 'Category name is required.' });
  const slug = String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  if (await Category.exists({ slug })) return res.status(409).json({ error: 'A category with this name already exists.' });
  let image = { url: '', publicId: '' };
  if (req.file) {
    image = await uploadBufferToCloudinary(req.file.buffer, 'kids-durbar/categories');
  }
  const category = await Category.create({
    name: String(name).trim(),
    slug,
    description,
    ageRange,
    image,
    showInMenu: showInMenu === undefined ? true : showInMenu === true || showInMenu === 'true',
    displayOrder: Number.isFinite(Number(displayOrder)) ? Number(displayOrder) : 0,
    subcategories: parseSubcategories(subcategories),
  });
  res.status(201).json({ category });
});

export const updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) return res.status(404).json({ error: 'Category not found.' });

  const { name, description, ageRange, showInMenu, displayOrder, isActive, subcategories } = req.body || {};
  if (name !== undefined) {
    const cleanName = String(name).trim();
    if (!cleanName) return res.status(400).json({ error: 'Category name is required.' });
    const slug = cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    if (await Category.exists({ slug, _id: { $ne: category._id } })) {
      return res.status(409).json({ error: 'A category with this name already exists.' });
    }
    category.name = cleanName;
    category.slug = slug;
  }
  if (description !== undefined) category.description = String(description);
  if (ageRange !== undefined) category.ageRange = String(ageRange);
  if (showInMenu !== undefined) category.showInMenu = showInMenu === true || showInMenu === 'true';
  if (displayOrder !== undefined && Number.isFinite(Number(displayOrder))) category.displayOrder = Number(displayOrder);
  if (isActive !== undefined) category.isActive = isActive === true || isActive === 'true';
  if (subcategories !== undefined) category.subcategories = parseSubcategories(subcategories);
  let previousPublicId = '';
  if (req.file) {
    previousPublicId = category.image?.publicId || '';
    category.image = await uploadBufferToCloudinary(req.file.buffer, 'kids-durbar/categories');
  }
  await category.save();
  if (previousPublicId) await deleteFromCloudinary(previousPublicId);
  res.json({ category });
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const cat = await Category.findById(req.params.id);
  if (!cat) return res.status(404).json({ error: 'Category not found.' });
  if (cat.image?.publicId) await deleteFromCloudinary(cat.image.publicId);
  await cat.deleteOne();
  res.json({ deleted: true });
});

// Brands
export const listBrands = asyncHandler(async (_req, res) => {
  const brands = await Brand.find({ isActive: true }).sort({ name: 1 });
  res.json({ brands });
});

export const createBrand = asyncHandler(async (req, res) => {
  const { name, origin, description } = req.body;
  const slug = String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const brand = await Brand.create({ name, slug, origin, description });
  res.status(201).json({ brand });
});

export const deleteBrand = asyncHandler(async (req, res) => {
  await Brand.findByIdAndDelete(req.params.id);
  res.json({ deleted: true });
});

// Banners
export const listBanners = asyncHandler(async (_req, res) => {
  const banners = await Banner.find({ isActive: true }).sort({ displayOrder: 1 });
  res.json({ banners });
});

export const createBanner = asyncHandler(async (req, res) => {
  const { title, subtitle, ctaLabel, ctaLink, placement, imageUrl } = req.body;
  let image = { url: imageUrl || '', publicId: '' };
  if (req.file) {
    image = await uploadBufferToCloudinary(req.file.buffer, 'kids-durbar/banners');
  }
  if (!image.url) return res.status(400).json({ error: 'Banner image is required.' });
  const banner = await Banner.create({ title, subtitle, ctaLabel, ctaLink, placement, image });
  res.status(201).json({ banner });
});

export const updateBanner = asyncHandler(async (req, res) => {
  const banner = await Banner.findById(req.params.id);
  if (!banner) return res.status(404).json({ error: 'Banner not found.' });
  const { title, subtitle, ctaLabel, ctaLink, isActive, imageUrl } = req.body || {};
  if (title !== undefined) banner.title = String(title).trim();
  if (subtitle !== undefined) banner.subtitle = String(subtitle).trim();
  if (ctaLabel !== undefined) banner.ctaLabel = String(ctaLabel).trim();
  if (ctaLink !== undefined) banner.ctaLink = String(ctaLink).trim();
  if (isActive !== undefined) banner.isActive = Boolean(isActive);
  let previousPublicId = '';
  if (req.file) {
    previousPublicId = banner.image?.publicId || '';
    banner.image = await uploadBufferToCloudinary(req.file.buffer, 'kids-durbar/banners');
  } else if (imageUrl) {
    previousPublicId = banner.image?.publicId || '';
    banner.image = { url: String(imageUrl), publicId: '' };
  }
  await banner.save();
  if (previousPublicId && previousPublicId !== banner.image?.publicId) {
    await deleteFromCloudinary(previousPublicId);
  }
  res.json({ banner });
});

export const deleteBanner = asyncHandler(async (req, res) => {
  const banner = await Banner.findById(req.params.id);
  if (!banner) return res.status(404).json({ error: 'Banner not found.' });
  if (banner.image?.publicId) await deleteFromCloudinary(banner.image.publicId);
  await banner.deleteOne();
  res.json({ deleted: true });
});

// Reviews
export const listProductReviews = asyncHandler(async (req, res) => {
  const filter = req.query.productId ? { product: req.query.productId } : {};
  const reviews = await Review.find(filter).populate('product', 'name slug').sort({ createdAt: -1 });
  res.json({ reviews });
});

export const createReview = asyncHandler(async (req, res) => {
  const { productId, authorName, rating, title, comment } = req.body;
  const review = await Review.create({
    product: productId,
    user: req.user?._id,
    authorName: authorName || req.user?.name || 'Parent',
    rating: Number(rating),
    title,
    comment,
    isVerifiedPurchase: Boolean(req.user),
  });

  const stats = await Review.aggregate([
    { $match: { product: review.product, isApproved: true } },
    { $group: { _id: '$product', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  if (stats[0]) {
    await Product.findByIdAndUpdate(review.product, {
      averageRating: Number(stats[0].avg.toFixed(1)),
      reviewCount: stats[0].count,
    });
  }

  res.status(201).json({ review });
});

// Testimonials
export const listTestimonials = asyncHandler(async (_req, res) => {
  const testimonials = await Testimonial.find({ isActive: true }).sort({ createdAt: -1 });
  res.json({ testimonials });
});

export const createTestimonial = asyncHandler(async (req, res) => {
  const { name, role, city, quote, rating } = req.body;
  const testimonial = await Testimonial.create({ name, role, city, quote, rating });
  res.status(201).json({ testimonial });
});

export const updateTestimonial = asyncHandler(async (req, res) => {
  const testimonial = await Testimonial.findById(req.params.id);
  if (!testimonial) return res.status(404).json({ error: 'Homepage review not found.' });

  const { name, role, city, quote, rating, isActive } = req.body;
  if (name !== undefined) testimonial.name = name;
  if (role !== undefined) testimonial.role = role;
  if (city !== undefined) testimonial.city = city;
  if (quote !== undefined) testimonial.quote = quote;
  if (rating !== undefined) testimonial.rating = Number(rating);
  if (isActive !== undefined) testimonial.isActive = Boolean(isActive);
  await testimonial.save();

  res.json({ testimonial });
});

export const deleteTestimonial = asyncHandler(async (req, res) => {
  const testimonial = await Testimonial.findById(req.params.id);
  if (!testimonial) return res.status(404).json({ error: 'Homepage review not found.' });
  await testimonial.deleteOne();
  res.json({ deleted: true });
});
