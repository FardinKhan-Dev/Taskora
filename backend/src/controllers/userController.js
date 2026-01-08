import User from '../models/UserModel.js';
import CustomError from '../utils/customError.js';
import customResponse from '../utils/customResponse.js';
import { uploadFile, deleteFile, getPublicIdFromUrl } from '../services/cloudinaryService.js';
import { getCache, setCache, deleteCache, getUserKey } from '../services/cacheService.js';


const getUser = async (request, reply) => {
    const userId = request.user._id.toString();
    const cacheKey = getUserKey(userId);

    
    const cachedUser = await getCache(cacheKey);
    
    if (cachedUser) {
        return customResponse(
            reply,
            200,
            'User profile fetched from cache.',
            { user: cachedUser }
        );
    }

    const user = await User.findById(userId)
     .select('name email avatar role preferences isVerified createdAt updatedAt');
    
    
    if (!user) {
        throw CustomError.NotFound('User not found.');
    }

    await setCache(cacheKey, user.toJSON());

    return customResponse(
        reply,
        200,
        'User profile fetched successfully.',
        { user }
    );
};

const allowedUpdates = ['name', 'email', 'preferences'];


const updateUser = async (request, reply) => {
    const updates = {};
    Object.keys(request.body).forEach(key => {
        if (allowedUpdates.includes(key)) {
            updates[key] = request.body[key];
        }
    });

    if (Object.keys(updates).length === 0) {
        throw CustomError.BadRequest('No valid fields provided for update.');
    }
    
    if (updates.email && request.user.googleId) {
        throw CustomError.Forbidden('Email cannot be updated if the account was registered via Google OAuth.');
    }

    const updatedUser = await User.findByIdAndUpdate(
        request.user._id, 
        updates, 
        { new: true, runValidators: true }
    ).select('name email role avatar preferences');

    if (!updatedUser) {
        throw CustomError.NotFound('User not found.');
    }

    const cacheKey = getUserKey(request.user._id.toString());
    await deleteCache(cacheKey);


    return customResponse(
        reply,
        200,
        'Profile details updated successfully.',
        { user: updatedUser }
    );
};

const uploadAvatar = async (request, reply) => {
    const data = await request.file();

    
    
    if (!data) {
        throw CustomError.BadRequest('No file uploaded.');
    }
    
    if (!data.mimetype.startsWith('image')) {
        throw CustomError.BadRequest('Uploaded file must be an image.');
    }

    let uploadResult;
    try {
        const publicId = `avatars/user_${request.user._id}`;
        const fileBuffer = await data.toBuffer();
        const fileBase64 = fileBuffer.toString('base64');
        const dataUri = `data:${data.mimetype};base64,${fileBase64}`;
        
        uploadResult = await uploadFile(dataUri, 'avatars', publicId);

    } catch (err) {
        throw new CustomError(`Avatar upload failed: ${err.message}`, 500);
    }
    
    const oldPublicId = getPublicIdFromUrl(request.user.avatar);
    if (oldPublicId) {
        await deleteFile(oldPublicId);
    }

    const updatedUser = await User.findByIdAndUpdate(
        request.user._id,
        { avatar: uploadResult.secure_url },
        { new: true, runValidators: false }
    ).select('name email role avatar preferences');

    const cacheKey = getUserKey(request.user._id.toString());
    await deleteCache(cacheKey);
    
    return customResponse(
        reply,
        200,
        'Avatar updated successfully.',
        { user: updatedUser }
    );
};


export {
    getUser,
    updateUser,
    uploadAvatar,
    // Future: deleteAccount
};