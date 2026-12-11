import { Activity, Team, User, Workout } from '../models/index.js';
import mongoose from 'mongoose';

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!input || typeof input !== 'object') {
    throw Object.assign(new Error('Invalid activity'), { status: 400 });
  }

  const { userId, teamId, type, minutes } = input as {
    userId?: unknown;
    teamId?: unknown;
    type?: unknown;
    minutes?: unknown;
  };

  if (
    typeof userId !== 'string'
    || typeof teamId !== 'string'
    || typeof type !== 'string'
    || type.trim().length === 0
    || typeof minutes !== 'number'
    || !Number.isFinite(minutes)
    || minutes <= 0
  ) {
    throw Object.assign(new Error('Invalid activity'), { status: 400 });
  }

  if (!mongoose.isValidObjectId(userId) || !mongoose.isValidObjectId(teamId)) {
    throw Object.assign(new Error('Invalid activity reference'), { status: 400 });
  }

  const [user, team] = await Promise.all([
    User.findById(userId).lean(),
    Team.findById(teamId).lean(),
  ]);
  if (!user || !team) {
    throw Object.assign(new Error('User or team not found'), { status: 404 });
  }

  return Activity.create({
    user: userId,
    team: teamId,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!input || typeof input !== 'object') {
    throw Object.assign(new Error('Invalid team'), { status: 400 });
  }

  const { name, mascot, members = [] } = input as {
    name?: unknown;
    mascot?: unknown;
    members?: unknown;
  };

  if (typeof name !== 'string' || name.trim().length === 0
    || typeof mascot !== 'string' || mascot.trim().length === 0
    || !Array.isArray(members)) {
    throw Object.assign(new Error('Invalid team'), { status: 400 });
  }

  if (members.some((memberId) => typeof memberId !== 'string' || !mongoose.isValidObjectId(memberId))) {
    throw Object.assign(new Error('Invalid team member'), { status: 400 });
  }

  const memberIds = [...new Set(members as string[])];
  if (memberIds.length > 0) {
    const existingMembers = await User.find({ _id: { $in: memberIds } }).select('_id').lean();
    if (existingMembers.length !== memberIds.length) {
      throw Object.assign(new Error('Team member not found'), { status: 404 });
    }
  }

  return Team.create({
    name: name.trim(),
    mascot: mascot.trim(),
    members: memberIds,
  });
}

export async function getLeaderboard() {
  const teams = await Team.find().lean();
  const totals = await Activity.aggregate<{ _id: mongoose.Types.ObjectId; totalPoints: number }>([
    { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
  ]);
  const totalByTeam = new Map(
    totals.map((entry) => [entry._id.toString(), entry.totalPoints]),
  );

  const leaderboard = teams
    .map((team) => ({
      teamName: team.name,
      totalPoints: totalByTeam.get(team._id.toString()) ?? 0,
    }))
    .sort((left, right) => right.totalPoints - left.totalPoints || left.teamName.localeCompare(right.teamName))
    .map((entry, index) => ({ ...entry, rank: index + 1 }));

  return leaderboard;
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail }).lean();
  if (!user) {
    throw Object.assign(new Error('User not found'), { status: 404 });
  }

  const recentActivities = await Activity.find({ user: user._id })
    .sort({ occurredAt: -1 })
    .limit(5)
    .lean();

  const activityFocusByType: Record<string, string> = {
    run: 'endurance',
    cycle: 'endurance',
    strength: 'strength',
    walk: 'mobility',
    stretch: 'mobility',
  };
  const preferredFocuses = [
    user.fitnessGoal,
    ...recentActivities.map((activity) => activityFocusByType[activity.type]),
  ].filter((focus): focus is string => typeof focus === 'string');

  const workouts = await Workout.find().lean();
  const rank = (workout: (typeof workouts)[number]) => {
    const index = preferredFocuses.findIndex((focus) => focus === workout.focus);
    return index === -1 ? Number.MAX_SAFE_INTEGER : index;
  };

  return workouts
    .map((workout) => ({ ...workout, rank: rank(workout) }))
    .sort((left, right) => left.rank - right.rank)
    .map(({ rank: _rank, ...workout }) => {
      const recentType = recentActivities.find((activity) =>
        activityFocusByType[activity.type] === workout.focus,
      )?.type;
      const reason = recentType
        ? `Matches recent ${recentType} activity`
        : `Matches your ${user.fitnessGoal} fitness goal`;
      return { ...workout, reason };
    });
}

export { User };
