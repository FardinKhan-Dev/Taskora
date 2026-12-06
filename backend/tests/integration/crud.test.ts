import { describe, it, before, after, afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import type { FastifyInstance } from 'fastify';
import { buildTestApp } from '../helpers/buildTestApp';
import { signAccessToken, ACCESS_COOKIE_NAME } from '../../src/services/jwtService';
import { connection } from '../../src/config/redis';
import User from '../../src/models/UserModel';
import Task from '../../src/models/TaskModel';
import Project from '../../src/models/ProjectModel';
import ProjectMember from '../../src/models/ProjectMemberModel';

describe('Backend Authenticated CRUD Tests (Mocked DB)', () => {
  let app: FastifyInstance;
  const mockUserId = new mongoose.Types.ObjectId('507f1f77bcf86cd799439011');
  const mockUser = {
    _id: mockUserId,
    name: 'Fardin Khan',
    email: 'fardin@example.com',
    role: 'Owner',
    avatar: '',
    preferences: { theme: 'light', language: 'en' },
    toJSON() {
      return {
        _id: mockUserId.toString(),
        name: 'Fardin Khan',
        email: 'fardin@example.com',
        role: 'Owner',
        avatar: '',
        preferences: { theme: 'light', language: 'en' },
      };
    },
  };

  let authCookie: string;

  const stubAuthAndRedis = () => {
    mock.method(connection, 'get', async () => null);
    mock.method(connection, 'set', async () => 'OK');
    mock.method(connection, 'del', async () => 1);
    mock.method(connection, 'expire', async () => 1);
    mock.method(User, 'findById', () => ({
      select: async () => mockUser,
    }));
  };

  before(async () => {
    process.env.NODE_ENV = 'test';
    app = await buildTestApp();
    authCookie = signAccessToken(mockUserId.toString());
  });

  afterEach(() => {
    mock.restoreAll();
  });

  after(async () => {
    await app.close();
  });

  it('GET /api/v2/users/user returns 200 with authenticated user profile', async () => {
    stubAuthAndRedis();

    const res = await app.inject({
      method: 'GET',
      url: '/api/v2/users/user',
      cookies: { [ACCESS_COOKIE_NAME]: authCookie },
    });

    assert.equal(res.statusCode, 200);
    const body = res.json();
    assert.equal(body.status, 'success');
    assert.equal(body.data.user.email, 'fardin@example.com');
  });

  it('GET /api/v2/tasks/alltasks returns 200 with paginated mocked tasks', async () => {
    stubAuthAndRedis();

    const mockedTasks = [
      {
        _id: new mongoose.Types.ObjectId('507f1f77bcf86cd799439022'),
        title: 'Write integration tests',
        status: 'In Progress',
        priority: 'High',
        toJSON() {
          return {
            _id: this._id.toString(),
            title: this.title,
            status: this.status,
            priority: this.priority,
          };
        },
      },
    ];

    mock.method(Task, 'countDocuments', async () => 1);
    mock.method(Task, 'find', () => ({
      sort: () => ({
        populate: () => ({
          populate: () => ({
            skip: () => ({
              limit: async () => mockedTasks,
            }),
          }),
        }),
      }),
    }));

    const res = await app.inject({
      method: 'GET',
      url: '/api/v2/tasks/alltasks',
      cookies: { [ACCESS_COOKIE_NAME]: authCookie },
    });

    assert.equal(res.statusCode, 200);
    const body = res.json();
    assert.equal(body.data.tasks.length, 1);
    assert.equal(body.data.tasks[0].title, 'Write integration tests');
    assert.equal(body.data.pagination.total, 1);
  });

  it('POST /api/v2/tasks creates a personal task and returns 201', async () => {
    stubAuthAndRedis();

    const createdTaskDoc = {
      _id: new mongoose.Types.ObjectId('507f1f77bcf86cd799439033'),
      title: 'Deploy v2 API',
      description: 'Verify routes after version bump',
      priority: 'High',
      status: 'To Do',
      owner: mockUserId,
      project: null,
      populate: async function () {
        return this;
      },
    };

    mock.method(Task, 'create', async () => createdTaskDoc);

    const res = await app.inject({
      method: 'POST',
      url: '/api/v2/tasks',
      cookies: { [ACCESS_COOKIE_NAME]: authCookie },
      payload: {
        title: 'Deploy v2 API',
        description: 'Verify routes after version bump',
        priority: 'High',
        dueDate: new Date().toISOString(),
      },
    });

    assert.equal(res.statusCode, 201);
    const body = res.json();
    assert.equal(body.status, 'success');
    assert.equal(body.data.task.title, 'Deploy v2 API');
  });

  it('POST /api/v2/projects creates a project and returns 201', async () => {
    stubAuthAndRedis();

    const projectId = new mongoose.Types.ObjectId('507f1f77bcf86cd799439044');
    mock.method(Project, 'create', async () => ({
      _id: projectId,
      name: 'Taskora v2',
      description: 'Milestone release',
      owner: mockUserId,
      toJSON() {
        return {
          _id: projectId.toString(),
          name: 'Taskora v2',
          description: 'Milestone release',
        };
      },
    }));
    mock.method(ProjectMember, 'create', async () => ({
      project: projectId,
      user: mockUserId,
      role: 'Owner',
    }));

    const res = await app.inject({
      method: 'POST',
      url: '/api/v2/projects',
      cookies: { [ACCESS_COOKIE_NAME]: authCookie },
      payload: {
        name: 'Taskora v2',
        description: 'Milestone release',
      },
    });

    assert.equal(res.statusCode, 201);
    const body = res.json();
    assert.equal(body.data.project.name, 'Taskora v2');
    assert.equal(body.data.project.userRole, 'Owner');
  });

  it('PATCH /api/v2/projects/:id updates an owned project and returns 200', async () => {
    stubAuthAndRedis();

    const projectId = new mongoose.Types.ObjectId('507f1f77bcf86cd799439044');
    const existingProject = {
      _id: projectId,
      name: 'Taskora v2',
      description: 'Old description',
      owner: mockUserId,
      toObject() {
        return {
          _id: projectId,
          name: 'Taskora v2',
          description: 'Old description',
          owner: mockUserId,
        };
      },
    };
    const updatedProject = {
      _id: projectId,
      name: 'Taskora v2 Updated',
      description: 'New description',
      owner: mockUserId,
    };

    mock.method(Project, 'findById', async () => existingProject);
    mock.method(ProjectMember, 'findOne', async () => ({
      project: projectId,
      user: mockUserId,
      role: 'Owner',
    }));
    mock.method(Project, 'findByIdAndUpdate', async () => updatedProject);

    const res = await app.inject({
      method: 'PATCH',
      url: `/api/v2/projects/${projectId.toString()}`,
      cookies: { [ACCESS_COOKIE_NAME]: authCookie },
      payload: {
        name: 'Taskora v2 Updated',
      },
    });

    assert.equal(res.statusCode, 200);
    const body = res.json();
    assert.equal(body.data.project.name, 'Taskora v2 Updated');
  });

  it('DELETE /api/v2/tasks/:id deletes an owned personal task and returns 204', async () => {
    stubAuthAndRedis();

    const taskId = new mongoose.Types.ObjectId('507f1f77bcf86cd799439055');
    const ownedTask = {
      _id: taskId,
      title: 'Obsolete task',
      owner: mockUserId,
      project: null,
    };

    mock.method(Task, 'findById', async () => ownedTask);
    mock.method(Task, 'findByIdAndDelete', async () => ownedTask);

    const res = await app.inject({
      method: 'DELETE',
      url: `/api/v2/tasks/${taskId.toString()}`,
      cookies: { [ACCESS_COOKIE_NAME]: authCookie },
    });

    assert.equal(res.statusCode, 204);
  });
});
