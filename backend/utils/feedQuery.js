const Membership = require('../models/Membership');

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;


const SCORING_FIELDS = '_id community score commentCount createdAt';

function baseFilter({ sessionStart, showNSFW = false, since }) {
    const createdAt = { $lte: new Date(sessionStart) };
    if (since != null) createdAt.$gte = new Date(since);

    const filter = {
        removed: { $ne: true },
        spam: { $ne: true },
        createdAt,
    };
    if (!showNSFW) filter.nsfw = { $ne: true };
    return filter;
}


async function getJoinedIds(userId) {
    if (!userId) return [];
    return Membership.find({ user: userId }).distinct('community');
}

module.exports = { HOUR_MS, DAY_MS, SCORING_FIELDS, baseFilter, getJoinedIds };