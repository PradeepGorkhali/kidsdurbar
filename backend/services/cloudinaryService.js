import cloudinary, { configureCloudinary } from '../config/cloudinary.js';

export async function uploadBufferToCloudinary(buffer, folder = 'kids-durbar/products') {
  configureCloudinary();

  if (!process.env.CLOUDINARY_CLOUD_NAME) {
    throw new Error('Cloudinary credentials are not configured in backend/.env.');
  }

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        transformation: [{ quality: 'auto', fetch_format: 'auto' }],
      },
      (error, result) => {
        if (error) return reject(error);
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
        });
      }
    );
    stream.end(buffer);
  });
}

export async function deleteFromCloudinary(publicId) {
  if (!publicId) return;
  if (!process.env.CLOUDINARY_CLOUD_NAME) {
    throw new Error('Cloudinary credentials are not configured; the previous image could not be deleted.');
  }
  configureCloudinary();
  await cloudinary.uploader.destroy(publicId, { invalidate: true });
}

export function cloudinaryPublicIdFromUrl(url) {
  const uploadPath = String(url || '').split('/upload/')[1];
  if (!uploadPath) return '';
  const parts = uploadPath.split('/');
  const versionIndex = parts.findIndex((part) => /^v\d+$/.test(part));
  if (versionIndex < 0 || versionIndex === parts.length - 1) return '';
  return parts.slice(versionIndex + 1).join('/').replace(/\.[^/.]+$/, '');
}
