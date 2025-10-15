import { v2 as cloudinary } from 'cloudinary';
import dotenv from 'dotenv';
import CustomError from '../utils/customError.js';

dotenv.config({path: './.env'});


cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
});

const uploadFile = async (filePath, folder, publicId = null) => {
    try {
        const options = {
            folder: `task-manager-ai/${folder}`,
            overwrite: publicId ? true : false,
            public_id: publicId,
            resource_type: 'auto',
            transformation: [{ width: 200, height: 200, crop: 'fill', gravity: 'face' }]
        };

        const result = await cloudinary.uploader.upload(filePath, options);
        
        return result;
    } catch (error) {
        throw new CustomError(`Cloudinary Upload Failed: ${error.message}`, 500);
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
    if (!url || url.includes('default.png')) return null;
    
    const parts = url.split('/');
    const relevantPart = parts.slice(parts.indexOf('task-manager-ai') + 1).join('/');
    return relevantPart.split('.')[0];
};

export {
    uploadFile,
    deleteFile,
    getPublicIdFromUrl,
};