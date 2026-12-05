const { ActivityLog, User } = require('../models');

function todayInKolkata() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
}

function shiftDays(isoDate, days) {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

async function record(actor, details) {
  try {
    let name = actor.name;
    let role = actor.role;
    const userId = actor.userId || actor.sub || null;
    if ((!name || !role) && userId) {
      const user = await User.findByPk(userId);
      name = name || (user && user.name) || 'Unknown';
      role = role || (user && user.role) || 'unknown';
    }
    await ActivityLog.create({
      organizationId: details.organizationId || actor.organizationId || null,
      actorUserId: userId,
      actorName: name || 'Unknown',
      actorRole: role || 'unknown',
      action: details.action,
      entityType: details.entityType,
      entityId: details.entityId || null,
      summary: String(details.summary || '').slice(0, 300),
    });
  } catch (error) {
    console.error('Activity log failed:', error.message);
  }
}

module.exports = { record, todayInKolkata, shiftDays };
