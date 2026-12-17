const Post = require('../models/Post');
const Community = require('../models/Community');
const { getAffinityMap } = require('../utils/affinity');
const {
    popularity,
    timePenalty,
    affinityMult,
    discoveryMult,
    communityKey,
    applyDiversity,
} = require('../utils/feedScoring');
const { HOUR_MS, DAY_MS, SCORING_FIELDS, baseFilter, getJoinedIds } = require('../utils/feedQuery');

const HOME_WINDOW_MS = 7 * DAY_MS;
const HOME_LIMIT = 300;
const DISCOVERY_WINDOW_MS = 48 * HOUR_MS;
const DISCOVERY_TOP = 50;
const DISCOVERY_FRESH = 25;
const DISCOVERY_FRESH_MIN_SCORE = 2;
const DISCOVERY_EVERY = 5;


async function getDiscoverableIds(joinedIds) {
    return Community.find({
        _id: { $nin: joinedIds },
        $or: [{ type: 'public' }, { type: { $exists: false } }],
    }).distinct('_id');
}


async function getHomePool({ communityIds, sessionStart, showNSFW, limit = HOME_LIMIT }) {
    if (communityIds.length === 0) return [];
    return Post.find({
        ...baseFilter({ sessionStart, showNSFW, since: sessionStart - HOME_WINDOW_MS }),
        community: { $in: communityIds },
    })
        .select(SCORING_FIELDS)
        .sort({ createdAt: -1 })
        .limit(limit)
        .lean();
}

async function getDiscoveryPool({ discoverableIds, sessionStart, showNSFW }) {
    if (discoverableIds.length === 0) return [];

    const filter = {
        ...baseFilter({ sessionStart, showNSFW, since: sessionStart - DISCOVERY_WINDOW_MS }),
        community: { $in: discoverableIds },
    };

    const [top, fresh] = await Promise.all([
        Post.find(filter).select(SCORING_FIELDS).sort({ score: -1, createdAt: -1 }).limit(DISCOVERY_TOP).lean(),
        Post.find({ ...filter, score: { $gte: DISCOVERY_FRESH_MIN_SCORE } })
            .select(SCORING_FIELDS)
            .sort({ createdAt: -1 })
            .limit(DISCOVERY_FRESH)
            .lean(),
    ]);

    const seen = new Set();
    const pool = [];
    for (const post of [...top, ...fresh]) {
        const id = String(post._id);
        if (!seen.has(id)) {
            seen.add(id);
            pool.push(post);
        }
    }
    return pool;
}


function interleave(home, discovery, every = DISCOVERY_EVERY) {
    const result = [];
    let h = 0;
    let d = 0;

    while (h < home.length || d < discovery.length) {
        const isDiscoverySlot = (result.length + 1) % every === 0;
        if (isDiscoverySlot && d < discovery.length) result.push(discovery[d++]);
        else if (h < home.length) result.push(home[h++]);
        else result.push(discovery[d++]);
    }
    return result;
}


async function buildForYouIds({ userId, sessionStart, showNSFW = false }) {
    const joinedIds = await getJoinedIds(userId);
    const discoverableIds = await getDiscoverableIds(joinedIds);


    if (joinedIds.length === 0) {
        const posts = await getHomePool({ communityIds: discoverableIds, sessionStart, showNSFW });
        const affinityMap = await getAffinityMap(userId, discoverableIds);
        const ranked = posts
            .map((post) => {
                const affinity = affinityMap[communityKey(post)] || 0;
                const score = (popularity(post) * discoveryMult(affinity)) / timePenalty(post, sessionStart);
                return { post, score };
            })
            .sort((x, y) => y.score - x.score)
            .map((x) => x.post);
        return applyDiversity(ranked).map((p) => p._id);
    }

    const [homePosts, discoveryPosts] = await Promise.all([
        getHomePool({ communityIds: joinedIds, sessionStart, showNSFW }),
        getDiscoveryPool({ discoverableIds, sessionStart, showNSFW }),
    ]);

    const communityIds = [...new Set([...homePosts, ...discoveryPosts].map(communityKey))];
    const affinityMap = await getAffinityMap(userId, communityIds);

    const rank = (posts, multFor) =>
        posts
            .map((post) => {
                const affinity = affinityMap[communityKey(post)] || 0;
                const score = (popularity(post) * multFor(affinity)) / timePenalty(post, sessionStart);
                return { post, score };
            })
            .sort((x, y) => y.score - x.score)
            .map((x) => x.post);

    const home = rank(homePosts, affinityMult);
    const discovery = rank(discoveryPosts, discoveryMult);

    return applyDiversity(interleave(home, discovery)).map((p) => p._id);
}

module.exports = { buildForYouIds, interleave };