import { Activity, Team, User, Workout } from '../models/index.js';

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    throw Object.assign(new Error('Activity request must be an object'), { status: 400 });
  }

  const { userId, teamId, type, minutes } = input as Record<string, unknown>;
  const objectIdPattern = /^[a-f\d]{24}$/i;
  if (typeof userId !== 'string' || !objectIdPattern.test(userId)) {
    throw Object.assign(new Error('userId must be a valid ID'), { status: 400 });
  }
  if (typeof teamId !== 'string' || !objectIdPattern.test(teamId)) {
    throw Object.assign(new Error('teamId must be a valid ID'), { status: 400 });
  }
  if (typeof type !== 'string' || type.trim().length === 0) {
    throw Object.assign(new Error('type is required'), { status: 400 });
  }
  if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes <= 0) {
    throw Object.assign(new Error('minutes must be a positive number'), { status: 400 });
  }

  const [user, team] = await Promise.all([
    User.exists({ _id: userId }),
    Team.exists({ _id: teamId }),
  ]);
  if (!user || !team) {
    throw Object.assign(new Error('userId and teamId must reference existing records'), { status: 404 });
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
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    throw Object.assign(new Error('Team request must be an object'), { status: 400 });
  }

  const { name, mascot, members = [] } = input as Record<string, unknown>;
  if (typeof name !== 'string' || name.trim().length === 0) {
    throw Object.assign(new Error('name is required'), { status: 400 });
  }
  if (typeof mascot !== 'string' || mascot.trim().length === 0) {
    throw Object.assign(new Error('mascot is required'), { status: 400 });
  }
  const objectIdPattern = /^[a-f\d]{24}$/i;
  if (!Array.isArray(members) || members.some((member) => typeof member !== 'string' || !objectIdPattern.test(member))) {
    throw Object.assign(new Error('members must be an array of valid user IDs'), { status: 400 });
  }

  const existingMembers = await User.find({ _id: { $in: members } }).select('_id').lean();
  if (existingMembers.length !== new Set(members).size) {
    throw Object.assign(new Error('members must reference existing users'), { status: 404 });
  }

  return Team.create({
    name: name.trim(),
    mascot: mascot.trim(),
    members,
  });
}

export async function getLeaderboard() {
  const [teams, activityTotals] = await Promise.all([
    Team.find().select('name').lean(),
    Activity.aggregate([
      { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
    ]),
  ]);
  const totalsByTeam = new Map(activityTotals.map(({ _id, totalPoints }) => [_id.toString(), totalPoints]));
  const rankedTeams = teams
    .map(({ _id, name }) => ({
      teamName: name,
      totalPoints: totalsByTeam.get(_id.toString()) ?? 0,
    }))
    .sort((left, right) => right.totalPoints - left.totalPoints);

  return rankedTeams.map((team, index) => ({ ...team, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail.trim().toLowerCase() }).lean();
  if (!user) {
    throw Object.assign(new Error('User not found'), { status: 404 });
  }

  const recentActivities = await Activity.find({ user: user._id })
    .sort({ occurredAt: -1 })
    .limit(5)
    .select('type')
    .lean();
  const workouts = await Workout.find().lean();
  const goalFocus = user.fitnessGoal?.trim().toLowerCase();
  const recentFocuses = recentActivities.map(({ type }) => type.trim().toLowerCase());
  const preferredFocus = [
    ...(goalFocus ? [goalFocus] : []),
    ...recentFocuses.filter((focus) => focus !== goalFocus),
  ];
  const matchedFocus = preferredFocus.find((focus) =>
    workouts.some((workout) => workout.focus.trim().toLowerCase() === focus),
  );
  if (!matchedFocus) {
    return [];
  }

  const reason = goalFocus === matchedFocus
    ? `Recommended to support your ${user.fitnessGoal} fitness goal${recentActivities[0] ? ` and recent ${recentActivities[0].type} activity` : ''}.`
    : `Recommended based on your recent ${recentActivities.find(({ type }) => type.trim().toLowerCase() === matchedFocus)?.type} activity.`;
  return workouts
    .filter((workout) => workout.focus.trim().toLowerCase() === matchedFocus)
    .map((workout) => ({ ...workout, reason }));
}

export { User };
