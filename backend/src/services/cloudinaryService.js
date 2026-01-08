import dotenv from 'dotenv';
import { v2 as cloudinary } from 'cloudinary';
import { Readable } from 'stream';
import CustomError from '../utils/customError.js';

dotenv.config({ path: './.env' });

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  // secure: true
});

const uploadFile = async (input, folder, publicId = null) => {
  try {
    const options = {
      folder: `Task Management App/${folder}`,
      overwrite: !!publicId,
      public_id: publicId,
      resource_type: 'auto',
      transformation: [
        { width: 200, height: 200, crop: 'fill', gravity: 'face' },
      ],
    };

 
    if (Buffer.isBuffer(input)) {
      return await new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(options, (err, result) => {
          if (err) return reject(err);
          resolve(result);
        });
        Readable.from(input).pipe(uploadStream);
      });
    }


    if (typeof input === 'string') {
      return await cloudinary.uploader.upload(input, options);
    }

    throw new CustomError('Invalid input type for Cloudinary upload', 400);

  } catch (error) {
    console.error('Cloudinary Upload Error:', error);
    throw new CustomError(`Cloudinary Upload Failed: ${error}`, 500);
  }
};

const deleteFile = async (publicId) => {
  try {
    if (!publicId || publicId.includes('default.png')) {
      return { result: 'not found or default' };
    }

    const result = await cloudinary.uploader.destroy(publicId);
    return result;
  } catch (error) {
    console.error('Cloudinary Deletion Error:', error.message);
    return { result: 'deletion failed' };
  }
};

const getPublicIdFromUrl = (url) => {
  if (!url || url.includes('profile.png')) return null;
  const parts = url.split('/upload/');
  if (parts.length < 2) return null;
  return parts[1].split('.')[0];
};

export { uploadFile, deleteFile, getPublicIdFromUrl };
