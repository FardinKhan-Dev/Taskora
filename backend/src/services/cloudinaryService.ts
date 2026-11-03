import dotenv from 'dotenv';
import { v2 as cloudinary, type UploadApiResponse } from 'cloudinary';
import { Readable } from 'stream';
import CustomError from '../utils/customError';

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
  } catch (error: any) {
    console.error('Cloudinary Upload Error:', error);
    throw new CustomError(`Cloudinary Upload Failed: ${error?.message || error}`, 500);
  }
};

const deleteFile = async (publicId: string | null): Promise<any> => {
  try {
    if (!publicId || publicId.includes('default.png')) {
      return { result: 'not found or default' };
    }

    const result = await cloudinary.uploader.destroy(publicId);
    return result;
  } catch (error: any) {
    console.error('Cloudinary Deletion Error:', error?.message || error);
    return { result: 'deletion failed' };
  }
};

const getPublicIdFromUrl = (url?: string | null): string | null => {
  if (!url || url.includes('profile.png')) return null;
  const parts = url.split('/upload/');
  if (parts.length < 2) return null;
  return parts[1].split('.')[0];
};

export { uploadFile, deleteFile, getPublicIdFromUrl };
