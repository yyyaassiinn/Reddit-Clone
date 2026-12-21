const Post = require('../models/Post');
const { getAffinityMap } = require('../utils/affinity');
const { bestScore, communityKey, applyDiversity } = require('../utils/feedScoring');
const { DAY_MS, SCORING_FIELDS, baseFilter, getJoinedIds } = require('../utils/feedQuery');

const PAGE_SIZE = 20;
const MAX_SHARE = 0.6;
const BEST_WINDOW_MS = 14 * DAY_MS;
const QUERY_LIMIT = 1000;
const SORTS = ['best', 'hot', 'new', 'top'];
const TOP_WINDOW_MS = 14 * DAY_MS; // Top = highest score in the past 2 weeks

function normalizeSort(sort) {
    return SORTS.includes(sort) ? sort : 'best';
}

function allocateQuotas(available, weights, pageSize = PAGE_SIZE) {
    const keys = Object.keys(available).filter((k) => available[k] > 0);
    const slots = {};
    if (keys.length === 0) return slots;

    if (keys.length === 1) {
        slots[keys[0]] = Math.min(pageSize, available[keys[0]]);
        return slots;
    }

    const totalAvailable = keys.reduce((sum, k) => sum + available[k], 0);
    const target = Math.min(pageSize, totalAvailable);
    const cap = Math.floor(MAX_SHARE * pageSize);
    const floor = keys.length <= pageSize ? 1 : 0;
    const totalWeight = keys.reduce((sum, k) => sum + (weights[k] || 1), 0);
    const raw = {};
    for (const k of keys) {
        raw[k] = ((weights[k] || 1) / totalWeight) * target;
        const upper = Math.min(cap, available[k]);
        slots[k] = Math.max(floor, Math.min(Math.floor(raw[k]), upper));
    }

    let used = keys.reduce((sum, k) => sum + slots[k], 0);


    while (used > target) {
        const biggest = keys
            .filter((k) => slots[k] > floor)
            .sort((a, b) => slots[b] - slots[a])[0];
        if (!biggest) break;
        slots[biggest] -= 1;
        used -= 1;
    }


    const pickNext = (limitFor) =>
        keys
            .filter((k) => slots[k] < limitFor(k))
            .sort((a, b) => (raw[b] - slots[b]) - (raw[a] - slots[a]) || (weights[b] || 1) - (weights[a] || 1))[0];

    while (used < target) {
        const k =
            pickNext((key) => Math.min(cap, available[key])) ||
            pickNext((key) => available[key]);
        if (!k) break;
        slots[k] += 1;
        used += 1;
    }

    return slots;
}
async function buildBestIds({ userId, communityIds, sessionStart, showNSFW }) {
    const affinityMap = await getAffinityMap(userId, communityIds);
    const weights = {};
    for (const id of communityIds) {
        weights[String(id)] = (affinityMap[String(id)] || 0) + 1;
    }

    const posts = await Post.find({
        ...baseFilter({ sessionStart, showNSFW, since: sessionStart - BEST_WINDOW_MS }),
        community: { $in: communityIds },
    })
        .select(SCORING_FIELDS)
        .sort({ createdAt: -1 })
        .limit(QUERY_LIMIT)
        .lean();

    const queues = {};
    for (const post of posts) {
        post.best = bestScore(post, sessionStart);
        const key = communityKey(post);
        (queues[key] ||= []).push(post);
    }
    for (const key of Object.keys(queues)) {
        queues[key].sort((a, b) => b.best - a.best);
    }

    const ids = [];
    for (; ;) {
        const available = {};
        for (const key of Object.keys(queues)) available[key] = queues[key].length;

        const slots = allocateQuotas(available, weights);
        const page = [];
        for (const [key, count] of Object.entries(slots)) {
            page.push(...queues[key].splice(0, count));
        }
        if (page.length === 0) break;

        page.sort((a, b) => b.best - a.best);
        for (const post of applyDiversity(page)) ids.push(post._id);
    }

    return ids;
}

async function buildHotIds({ communityIds, sessionStart, showNSFW }) {
    const posts = await Post.find({
        ...baseFilter({ sessionStart, showNSFW, since: sessionStart - BEST_WINDOW_MS }),
        community: { $in: communityIds },
    })
        .select(SCORING_FIELDS)
        .sort({ createdAt: -1 })
        .limit(QUERY_LIMIT)
        .lean();

    return posts
        .map((post) => ({ id: post._id, best: bestScore(post, sessionStart) }))
        .sort((a, b) => b.best - a.best)
        .map((p) => p.id);
}

async function buildTopIds({ communityIds, sessionStart, showNSFW }) {
    const posts = await Post.find({
        ...baseFilter({ sessionStart, showNSFW, since: sessionStart - TOP_WINDOW_MS }),
        community: { $in: communityIds },
    })
        .select('_id')
        .sort({ score: -1, createdAt: -1, _id: -1 })
        .limit(QUERY_LIMIT)
        .lean();

    return posts.map((p) => p._id);
}

async function buildNewIds({ communityIds, sessionStart, showNSFW }) {
    const posts = await Post.find({
        ...baseFilter({ sessionStart, showNSFW }),
        community: { $in: communityIds },
    })
        .select('_id')
        .sort({ createdAt: -1, _id: -1 })
        .limit(QUERY_LIMIT)
        .lean();

    return posts.map((p) => p._id);
}

async function buildRankedIds({
    communityIds,
    sort,
    mode = 'following',
    userId = null,
    sessionStart,
    showNSFW = false,
}) {
    if (communityIds.length === 0) return [];

    const args = { userId, communityIds, sessionStart, showNSFW };
    switch (normalizeSort(sort)) {
        case 'hot':
            return buildHotIds(args);
        case 'top':
            return buildTopIds(args);
        case 'new':
            return buildNewIds(args);
        default:
            return mode === 'community' ? buildHotIds(args) : buildBestIds(args);
    }
}

async function buildFollowingIds({ userId, sort, sessionStart, showNSFW = false }) {
    const communityIds = await getJoinedIds(userId);
    return buildRankedIds({ communityIds, sort, mode: 'following', userId, sessionStart, showNSFW });
}

module.exports = {
    SORTS,
    normalizeSort,
    allocateQuotas,
    buildRankedIds,
    buildFollowingIds,
};