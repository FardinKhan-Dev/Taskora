import type { FastifyRequest, FastifyReply } from 'fastify';
import type { Server as SocketIOServer } from 'socket.io';
import type { Redis } from 'ioredis';
import type mongoose from 'mongoose';
import type { IProjectMember } from '../models/ProjectMemberModel';
import type { ITask } from '../models/TaskModel';
import type { IProject } from '../models/ProjectModel';
import type { IUser } from '../models/UserModel';

export interface IUserPayload {
  _id: mongoose.Types.ObjectId;
  id?: string;
  name: string;
  email: string;
  role: 'User' | 'Admin' | 'Member' | 'Viewer' | 'Owner';
  avatar?: string;
  preferences?: Record<string, unknown>;
}

export interface IGoogleOAuth2Namespace {
  generateAuthorizationUri: (request: FastifyRequest, reply: FastifyReply) => Promise<string>;
  getAccessTokenFromAuthorizationCodeFlow: (
    request: FastifyRequest
  ) => Promise<{ token: { access_token: string } }>;
}

declare module 'fastify' {
  interface FastifyRequest {
    user: IUser;
    cookies: Record<string, string | undefined>;
    projectMember?: IProjectMember;
    task: ITask;
    project: IProject;
  }

  interface FastifyReply {
    customResponse: (statusCode: number, message: string, data?: unknown) => FastifyReply;
  }

  interface FastifyInstance {
    io?: SocketIOServer;
    redisSubscriber?: Redis;
    redis?: Redis;
    authenticate?: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
    googleOAuth2?: IGoogleOAuth2Namespace;
  }
}

export type FastifyHandler = (
  request: FastifyRequest,
  reply: FastifyReply
) => Promise<unknown> | unknown;
