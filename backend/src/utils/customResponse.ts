import type { FastifyReply } from 'fastify';

const customResponse = (
  reply: FastifyReply,
  statusCode: number,
  message: string,
  data: Record<string, unknown> | unknown = {}
) => {
  return reply.status(statusCode).send({
    status: 'success',
    statusCode,
    message,
    data,
  });
};

export default customResponse;
