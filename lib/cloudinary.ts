import { v2 as cloudinary, UploadApiResponse } from 'cloudinary';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

export function isCloudinaryConfigured() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET,
  );
}

export async function uploadImage(buffer: Buffer, folder: string): Promise<{ url: string; publicId: string }> {
  if (!isCloudinaryConfigured()) {
    throw new Error('Cloudinary is not configured.');
  }
  const result = await new Promise<UploadApiResponse>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: `belqis/${folder}`, resource_type: 'image' },
      (error, res) => {
        if (error || !res) return reject(error ?? new Error('Upload failed'));
        resolve(res);
      },
    );
    stream.end(buffer);
  });
  return { url: result.secure_url, publicId: result.public_id };
}

export async function deleteImages(publicIds: (string | undefined | null)[]) {
  if (!isCloudinaryConfigured()) return;
  const ids = publicIds.filter((id): id is string => Boolean(id));
  await Promise.allSettled(ids.map((id) => cloudinary.uploader.destroy(id)));
}

export default cloudinary;
