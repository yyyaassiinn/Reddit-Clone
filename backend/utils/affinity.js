const Affinity = require('../models/Affinity');

const POINTS = Object.freeze({
    JOIN: 2.0,
    CREATE_POST: 2.0,
    COMMENT: 1.5,
    UPVOTE: 0.5,
    REMOVE_UPVOTE: -0.5,
    DOWNVOTE: -0.5,
    REMOVE_DOWNVOTE: 0.5,
    HIDE: -0.5,
    SWITCH_TO_UP: 1.0,
    SWITCH_TO_DOWN: -1.0,
    OPEN_POST: 0.1,
});

const DECAY_PER_DAY = 0.97;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

function decayed(doc, now = Date.now()) {
    if (!doc || !doc.score) return 0;

    const last = doc.lastUpdated ? new Date(doc.lastUpdated).getTime() : now;
    const days = Math.max(0, (now - last) / MS_PER_DAY);

    return doc.score * Math.pow(DECAY_PER_DAY, days);
}

async function bumpAffinity(userId, communityId, points) {
    if (!userId || !communityId || !Number.isFinite(points)) return;

    try {
        const doc = await Affinity.findOne({ user: userId, community: communityId }).lean();

        const now = Date.now();
        const newScore = Math.max(0, decayed(doc, now) + points);

        await Affinity.updateOne(
            { user: userId, community: communityId },
            { $set: { score: newScore, lastUpdated: new Date(now) } },
            { upsert: true },
        );
    } catch (err) {
        console.error('bumpAffinity failed:', err.message);
    }
}

async function getAffinityMap(userId, communityIds) {
    const map = {};
    if (!userId) return map;

    const filter = { user: userId };
    if (Array.isArray(communityIds)) {
        if (communityIds.length === 0) return map;
        filter.community = { $in: communityIds };
    }

    const docs = await Affinity.find(filter).select('community score lastUpdated').lean();

    const now = Date.now();
    for (const doc of docs) {
        map[String(doc.community)] = decayed(doc, now);
    }
    return map;
}

module.exports = { POINTS, decayed, bumpAffinity, getAffinityMap };