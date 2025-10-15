const sanitizeString = (input) => {
    if (typeof input !== 'string') {
        return input;
    }
    
    let sanitized = input.trim();
    
    
    sanitized = sanitized.replace(/&/g, '&amp;')
                         .replace(/</g, '&lt;')
                         .replace(/>/g, '&gt;')
                         .replace(/"/g, '&quot;')
                         .replace(/'/g, '&#39;');

    
    sanitized = sanitized.replace(/\0/g, '');

    return sanitized;
};


const sanitizeObject = (obj) => {
    if (typeof obj !== 'object' || obj === null) {
        return obj;
    }

    if (Array.isArray(obj)) {
        return obj.map(sanitizeObject);
    }

    const sanitizedObj = {};
    for (const key in obj) {
        if (Object.prototype.hasOwnProperty.call(obj, key)) {
            const value = obj[key];
            if (typeof value === 'string') {
                sanitizedObj[key] = sanitizeString(value);
            } else if (typeof value === 'object' && value !== null) {
                sanitizedObj[key] = sanitizeObject(value);
            } else {
                sanitizedObj[key] = value;
            }
        }
    }
    return sanitizedObj;
};

export {
    sanitizeString,
    sanitizeObject
};