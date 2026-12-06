import mongoose from 'mongoose';
import User from '../models/UserModel';
import Task from '../models/TaskModel';
import Project from '../models/ProjectModel';
import ProjectMember from '../models/ProjectMemberModel';
import TeamMember from '../models/TeamMemberModel';
import CustomError from '../utils/customError';
import customResponse from '../utils/customResponse';
import { getIoInstance } from '../plugins/socketio.plugin';
import {
  deleteCache,
  getCache,
  setCache,
  getGlobalTeamListKey,
  getProjectKey,
  getProjectMembersListKey,
  getProjectTasksListKey,
  getUserProjectsKey,
} from '../services/cacheService';
import type { FastifyRequest, FastifyReply } from 'fastify';

export const getTeamMembers = async (request: FastifyRequest, reply: FastifyReply) => {
  const ownerId = request.user._id;
  const cacheKey = getGlobalTeamListKey(ownerId);

  const cachedMembers = await getCache<unknown[]>(cacheKey);
  if (cachedMembers) {
    return customResponse(
      reply,
      200,
      `${cachedMembers.length} team members retrieved from cache.`,
      {
        teamMembers: cachedMembers,
      }
    );
  }

  const teamMembers = await TeamMember.find({
    owner: ownerId,
    $or: [{ status: 'accepted' }, { status: { $exists: false } }],
  })
    .populate('member', 'name email avatar')
    .select('member');

  const memberList = teamMembers
    .map((tm) => (tm.member as unknown as { toJSON?: () => unknown } | null)?.toJSON?.())
    .filter(Boolean);

  await setCache(cacheKey, memberList);

  return customResponse(
    reply,
    200,
    `${memberList.length} team members retrieved.`,
    { teamMembers: memberList }
  );
};

export const getTeamInvites = async (request: FastifyRequest, reply: FastifyReply) => {
  const userId = request.user._id;

  const [receivedInvites, sentInvites] = await Promise.all([
    TeamMember.find({ member: userId, status: 'pending' })
      .populate('owner', 'name email avatar')
      .sort({ createdAt: -1 }),
    TeamMember.find({ owner: userId, status: 'pending' })
      .populate('member', 'name email avatar')
      .sort({ createdAt: -1 }),
  ]);

  return customResponse(reply, 200, 'Team invitations retrieved.', {
    receivedInvites,
    sentInvites,
  });
};

export const getJoinedTeams = async (request: FastifyRequest, reply: FastifyReply) => {
  const userId = request.user._id;

  const memberships = await TeamMember.find({
    member: userId,
    $or: [{ status: 'accepted' }, { status: { $exists: false } }],
  })
    .populate('owner', 'name email avatar')
    .sort({ createdAt: -1 });

  const joinedTeams = memberships
    .filter((m) => Boolean(m.owner))
    .map((m) => ({
      _id: m._id,
      owner: (m.owner as unknown as { toJSON: () => unknown }).toJSON(),
      joinedAt: m.updatedAt || m.createdAt,
    }));

  return customResponse(reply, 200, 'Joined teams retrieved.', { joinedTeams });
};

export const addTeamMember = async (request: FastifyRequest, reply: FastifyReply) => {
  const ownerId = request.user._id;
  const { email } = request.body as { email: string };

  const memberUser = await User.findOne({ email });
  if (!memberUser) {
    throw CustomError.NotFound(`User with email ${email} not found. They must register first.`);
  }

  if (memberUser._id.equals(ownerId)) {
    throw CustomError.BadRequest('Cannot invite yourself to your team.');
  }

  const uniqueIdentifier = `${ownerId.toString()}_${memberUser._id.toString()}`;
  const existingTeamMember = await TeamMember.findOne({ uniqueIdentifier });
  if (existingTeamMember) {
    if (existingTeamMember.status === 'pending') {
      throw new CustomError('An invitation has already been sent to this user.', 409);
    }
    throw new CustomError('This user is already in your global team list.', 409);
  }

  const newInvite = await TeamMember.create({
    owner: ownerId,
    member: memberUser._id,
    status: 'pending',
  });

  await newInvite.populate([
    { path: 'owner', select: 'name email avatar' },
    { path: 'member', select: 'name email avatar' },
  ]);

  const io = getIoInstance();
  if (io) {
    type PopulatedUser = { toJSON?: () => Record<string, unknown> };
    const inviter = (newInvite.owner as unknown as PopulatedUser | null)?.toJSON?.() || {
      _id: ownerId,
      name: request.user.name,
      email: request.user.email,
      avatar: request.user.avatar,
    };
    const invitee = (newInvite.member as unknown as PopulatedUser | null)?.toJSON?.() || {
      _id: memberUser._id,
      name: memberUser.name,
      email: memberUser.email,
      avatar: memberUser.avatar,
    };

    io.to(memberUser._id.toString()).emit('team:invited', {
      inviteId: newInvite._id.toString(),
      role: 'received',
      inviter,
      invitee,
    });

    io.to(ownerId.toString()).emit('team:invited', {
      inviteId: newInvite._id.toString(),
      role: 'sent',
      inviter,
      invitee,
    });
  }

  return customResponse(
    reply,
    201,
    'Team invitation sent successfully.',
    { invite: newInvite.toJSON() }
  );
};

export const acceptTeamInvite = async (request: FastifyRequest, reply: FastifyReply) => {
  const userId = request.user._id;
  const { inviteId } = request.params as { inviteId: string };

  const invite = await TeamMember.findById(inviteId);
  if (!invite) {
    throw CustomError.NotFound('Team invitation not found.');
  }

  if (!invite.member.equals(userId)) {
    throw CustomError.Forbidden('You are not authorized to accept this invitation.');
  }

  if (invite.status === 'accepted') {
    return customResponse(reply, 200, 'Invitation already accepted.', {});
  }

  invite.status = 'accepted';
  await invite.save();

  await invite.populate([
    { path: 'owner', select: 'name email avatar' },
    { path: 'member', select: 'name email avatar' },
  ]);

  await deleteCache(getGlobalTeamListKey(invite.owner._id || invite.owner));

  type PopulatedRef = { _id: mongoose.Types.ObjectId; toJSON?: () => { _id: mongoose.Types.ObjectId } };
  const ownerObj =
    (invite.owner as unknown as PopulatedRef | null)?.toJSON?.() || { _id: invite.owner };
  const memberObj =
    (invite.member as unknown as PopulatedRef | null)?.toJSON?.() || { _id: invite.member };

  const io = getIoInstance();
  if (io) {
    const payload = {
      inviteId: invite._id.toString(),
      owner: ownerObj,
      member: memberObj,
    };

    io.to(ownerObj._id.toString()).emit('team:inviteAccepted', payload);
    io.to(userId.toString()).emit('team:inviteAccepted', payload);
  }

  return customResponse(
    reply,
    200,
    'Team invitation accepted. You have joined the team.',
    { teamMember: memberObj }
  );
};

export const declineOrCancelInvite = async (request: FastifyRequest, reply: FastifyReply) => {
  const userId = request.user._id;
  const { inviteId } = request.params as { inviteId: string };

  const invite = await TeamMember.findById(inviteId).populate([
    { path: 'owner', select: 'name email avatar' },
    { path: 'member', select: 'name email avatar' },
  ]);

  if (!invite) {
    throw CustomError.NotFound('Team invitation not found.');
  }

  type PopulatedInviteUser = { _id?: mongoose.Types.ObjectId; toJSON?: () => Record<string, unknown> };
  const ownerPopulated = invite.owner as unknown as PopulatedInviteUser | mongoose.Types.ObjectId;
  const memberPopulated = invite.member as unknown as PopulatedInviteUser | mongoose.Types.ObjectId;
  const ownerId = ('_id' in ownerPopulated && ownerPopulated._id) ? ownerPopulated._id : (invite.owner as mongoose.Types.ObjectId);
  const memberId = ('_id' in memberPopulated && memberPopulated._id) ? memberPopulated._id : (invite.member as mongoose.Types.ObjectId);
  const isOwner = ownerId.equals(userId);
  const isMember = memberId.equals(userId);

  if (!isOwner && !isMember) {
    throw CustomError.Forbidden('You are not authorized to modify this invitation.');
  }

  if (invite.status !== 'pending') {
    throw CustomError.BadRequest('Only pending invitations can be declined or cancelled.');
  }

  await TeamMember.findByIdAndDelete(inviteId);

  const io = getIoInstance();
  if (io) {
    const ownerObj = (ownerPopulated as PopulatedInviteUser)?.toJSON?.() || { _id: ownerId };
    const memberObj = (memberPopulated as PopulatedInviteUser)?.toJSON?.() || { _id: memberId };

    if (isMember) {
      io.to(ownerId.toString()).emit('team:inviteDeclined', {
        inviteId,
        owner: ownerObj,
        member: memberObj,
      });
    } else {
      io.to(memberId.toString()).emit('team:inviteCancelled', {
        inviteId,
        owner: ownerObj,
        member: memberObj,
      });
    }
  }

  return customResponse(
    reply,
    200,
    isMember ? 'Invitation declined.' : 'Invitation cancelled.',
    {}
  );
};

const cleanupTeamProjectMemberships = async (
  ownerId: mongoose.Types.ObjectId,
  memberObjectId: mongoose.Types.ObjectId,
  actorId: mongoose.Types.ObjectId
) => {
  const ownedProjects = await Project.find({ owner: ownerId }).select('_id');
  const ownedProjectIds = ownedProjects.map((p) => p._id);

  const projectMemberships = await ProjectMember.find({
    user: memberObjectId,
    project: { $in: ownedProjectIds },
  })
    .populate('user', 'name email avatar')
    .populate('project', 'name');

  interface PopulatedPM {
    project?: { _id: mongoose.Types.ObjectId; toJSON?: () => Record<string, unknown> } | mongoose.Types.ObjectId;
    toJSON?: () => Record<string, unknown>;
  }

  const getPmProjectId = (pm: PopulatedPM) =>
    pm.project && typeof pm.project === 'object' && '_id' in pm.project
      ? pm.project._id
      : (pm.project as unknown as mongoose.Types.ObjectId);

  const projectIdsToInvalidate = (projectMemberships as unknown as PopulatedPM[]).map(getPmProjectId);

  await ProjectMember.deleteMany({
    user: memberObjectId,
    project: { $in: ownedProjectIds },
  });

  await Task.updateMany(
    {
      project: { $in: projectIdsToInvalidate },
      assignedTo: memberObjectId,
    },
    { $set: { assignedTo: null } }
  );

  await deleteCache(getGlobalTeamListKey(ownerId));
  await deleteCache(getUserProjectsKey(memberObjectId));

  const io = getIoInstance();

  for (const pm of projectMemberships as unknown as PopulatedPM[]) {
    const projectId = getPmProjectId(pm);
    await deleteCache(getProjectKey(projectId));
    await deleteCache(getProjectMembersListKey(projectId));
    await deleteCache(getProjectTasksListKey(projectId));

    if (io) {
      const membersCount = await ProjectMember.countDocuments({ project: projectId });
      const projectObj =
        pm.project && typeof pm.project === 'object' && 'toJSON' in pm.project && pm.project.toJSON
          ? pm.project.toJSON()
          : { _id: projectId.toString() };
      const memberObj = pm.toJSON?.() || pm;

      io.to(`project:${projectId.toString()}`).emit('memberLeft', {
        projectId: projectId.toString(),
        member: memberObj,
        membersCount,
        removedBy: actorId,
      });

      if (!actorId.equals(memberObjectId)) {
        io.to(memberObjectId.toString()).emit('memberRemoved', {
          member: memberObj,
          project: projectObj,
        });
      }
    }
  }
};

export const leaveTeam = async (request: FastifyRequest, reply: FastifyReply) => {
  const userId = request.user._id;
  const { ownerId } = request.params as { ownerId: string };
  const ownerObjectId = new mongoose.Types.ObjectId(ownerId);

  const deleted = await TeamMember.findOneAndDelete({
    owner: ownerObjectId,
    member: userId,
  });

  if (!deleted) {
    throw CustomError.NotFound('You are not a member of this team.');
  }

  await cleanupTeamProjectMemberships(ownerObjectId, userId, userId);

  const io = getIoInstance();
  if (io) {
    const payload = {
      ownerId,
      member: {
        _id: userId.toString(),
        name: request.user.name,
        email: request.user.email,
      },
    };
    io.to(ownerId).emit('team:memberLeft', payload);
    io.to(userId.toString()).emit('team:memberLeft', payload);
  }

  return customResponse(reply, 200, 'You have left the team.', {});
};

export const removeTeamMember = async (request: FastifyRequest, reply: FastifyReply) => {
  const ownerId = request.user._id;
  const { memberId } = request.params as { memberId: string };

  const memberObjectId = new mongoose.Types.ObjectId(memberId);

  const teamMemberResult = await TeamMember.findOneAndDelete({
    owner: ownerId,
    member: memberObjectId,
  });

  if (!teamMemberResult) {
    throw CustomError.NotFound('Team member not found in your list.');
  }

  await cleanupTeamProjectMemberships(ownerId, memberObjectId, ownerId);

  const io = getIoInstance();
  if (io) {
    io.to(memberId).emit('team:memberRemoved', {
      owner: {
        _id: ownerId.toString(),
        name: request.user.name,
        email: request.user.email,
      },
    });
  }

  return customResponse(
    reply,
    204,
    'Team member removed and unassigned from all associated projects successfully.',
    null
  );
};
