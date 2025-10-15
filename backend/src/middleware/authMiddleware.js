import { verifyToken } from '../services/jwtService.js';
import CustomError from '../utils/customError.js';
import User from '../models/UserModel.js';

export const verifyJWT = async (request, _) => {
    let token;

    const authHeader = request.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer')) {
        token = authHeader.split(' ')[1];
    }

    if (!token) {
        throw CustomError.Unauthorized('You are not logged in. Please log in to get access.');
    }


    let decoded;
    try {
        decoded = verifyToken(token, 'access');
    } catch (err) {
        throw err;
    }

    const currentUser = await User.findById(decoded.id).select('name email role avatar preferences');

    if (!currentUser) {
        throw CustomError.Unauthorized('The user belonging to this token no longer exists.');
    }
    
    currentUser = request.user;
};


export const restrictTo = (...allowedRoles) => {
    return async (request, reply) => {
        if (!request.user || !request.user.role) {
            throw CustomError.Unauthorized('User role not found.');
        }

        if (!allowedRoles.includes(request.user.role)) {
            throw CustomError.Forbidden('You do not have permission to perform this action.');
        }
    };
};
