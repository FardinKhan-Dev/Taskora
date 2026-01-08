import { verifyToken, ACCESS_COOKIE_NAME } from '../services/jwtService.js';
import CustomError from '../utils/customError.js';
import User from '../models/UserModel.js';


export const verifyJWT = async (request, _) => {
    let token;

    if (request.cookies?.[ACCESS_COOKIE_NAME]) {
        token = request.cookies[ACCESS_COOKIE_NAME];
        console.log('Token found in cookie:', ACCESS_COOKIE_NAME);
    } else if (request.headers.authorization && request.headers.authorization.startsWith('Bearer')) {
        token = request.headers.authorization.split(' ')[1];
        console.log('Token found in Authorization header.');
    }
    
    

    if (!token) {
        throw CustomError.Unauthorized('You are not logged in. Please log in to get access.');
    }


    let decoded;
    try {
        decoded = verifyToken(token, 'access');
    } catch (err) {
        throw CustomError.Unauthorized('Invalid or expired token.'); 
    }

    const currentUser = await User.findById(decoded.id).select('name email role avatar preferences');

    if (!currentUser) {
        throw CustomError.Unauthorized('The user belonging to this token no longer exists.');
    }

    request.user = currentUser;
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
