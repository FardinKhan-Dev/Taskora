import dns from 'dns';
import net from 'net';
import dotenv from 'dotenv';
import { v2 as cloudinary, type UploadApiResponse } from 'cloudinary';
import { Readable } from 'stream';
import CustomError from '../utils/customError';

dns.setDefaultResultOrder('ipv4first');
if (typeof net.setDefaultAutoSelectFamily === 'function') {
  net.setDefaultAutoSelectFamily(false);
}

dotenv.config({ path: './.env' });

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const uploadFile = async (
  input: Buffer | string,
  folder: string,
  publicId: string | null = null
): Promise<UploadApiResponse> => {
  try {
    const options = {
      folder: `Task Management App/${folder}`,
      overwrite: !!publicId,
      public_id: publicId || undefined,
      resource_type: 'auto' as const,
      timeout: 60000,
      transformation: [{ width: 200, height: 200, crop: 'fill', gravity: 'face' }],
    };

    if (Buffer.isBuffer(input)) {
      return await new Promise<UploadApiResponse>((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(options, (err, result) => {
          if (err || !result) return reject(err);
          resolve(result);
        });
        Readable.from(input).pipe(uploadStream);
      });
    }

    if (typeof input === 'string') {
      return await cloudinary.uploader.upload(input, options);
    }

    throw new CustomError('Invalid input type for Cloudinary upload', 400);
  } catch (error: unknown) {
    console.error('Cloudinary Upload Error:', error);
    const errObj = error as { message?: string; code?: string; error?: { message?: string; code?: string } };
    const errMsg =
      errObj?.message ||
      errObj?.error?.message ||
      errObj?.error?.code ||
      errObj?.code ||
      'Network error while connecting to Cloudinary';
    throw new CustomError(`Cloudinary Upload Failed: ${errMsg}`, 500);
  }
};

const deleteFile = async (publicId: string | null): Promise<{ result: string }> => {
  try {
    if (!publicId || publicId.includes('default.png')) {
      return { result: 'not found or default' };
    }

    const result = await cloudinary.uploader.destroy(publicId);
    return result as { result: string };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('Cloudinary Deletion Error:', message);
    return { result: 'deletion failed' };
  }
};

const getPublicIdFromUrl = (url?: string | null): string | null => {
  if (!url || url.includes('profile.png')) return null;
  const parts = url.split('/upload/');
  if (parts.length < 2) return null;
  return decodeURIComponent(parts[1].replace(/^v\d+\//, '').split('.')[0]);
};

export { uploadFile, deleteFile, getPublicIdFromUrl };
