const customResponse = (reply, statusCode, message, data = {}) => {
    return reply.status(statusCode).send({
        status: 'success',
        statusCode,
        message,
        data,
    });
};

export default customResponse;