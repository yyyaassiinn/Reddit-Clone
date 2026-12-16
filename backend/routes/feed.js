const express = require('express');
const Post = require('../models/Post');
const Vote = require('../models/Vote');
const fakeAuth = require('../middleware/fakeAuth'); // TEMPORARY
const feedSession = require('../utils/feedSession');
const feedCache = require('../utils/feedCache');
const { buildForYouIds } = require('../services/forYouFeed');
const {
    normalizeSort,
    normalizeWindow,
    buildFollowingIds,
} = require('../services/followingFeed');

const router = express.Router();
const PAGE_SIZE = 20;

async function loadPosts(ids, userId) {
    if (ids.length === 0) return [];

    const [posts, votes] = await Promise.all([
        Post.find({ _id: { $in: ids } })
            .populate('author', 'username')
            .populate('community', 'name')
            .lean(),
        userId
            ? Vote.find({ user: userId, targetType: 'Post', target: { $in: ids } })
                .select('target value')
                .lean()
            : [],
    ]);

    // myVote (1, -1 or 0) lets the vote buttons start in the right state
    const myVotes = new Map(votes.map((v) => [String(v.target), v.value]));
    const byId = new Map(posts.map((p) => [String(p._id), p]));
    return ids
        .map((id) => byId.get(String(id)))
        .filter(Boolean)
        .map((p) => ({ ...p, myVote: myVotes.get(String(p._id)) || 0 }));
}

async function servePage(ids, page, userId) {
    const start = (page - 1) * PAGE_SIZE;
    const end = page * PAGE_SIZE;
    const posts = await loadPosts(ids.slice(start, end), userId);
    return { posts, nextPage: end < ids.length ? page + 1 : null };
}

async function getRankedIds(key, build) {
    const cached = feedCache.get(key);
    if (cached) return cached;

    const ids = (await build()).map(String);
    feedCache.set(key, ids);
    return ids;
}


router.get('/foryou', fakeAuth, feedSession, async (req, res) => {
    try {
        const { sessionStart, page, reset } = req.feed;
        const userId = req.user ? req.user.id : null;
        const showNSFW = Boolean(req.user && req.user.showNSFW);

        const key = feedCache.makeKey({ tab: 'forYou', userId: userId || 'guest', sessionStart });
        const ids = await getRankedIds(key, () => buildForYouIds({ userId, sessionStart, showNSFW }));

        const { posts, nextPage } = await servePage(ids, page, userId);
        res.json({ posts, nextPage, sessionStart, reset });
    } catch (err) {
        console.error('GET /api/feed/foryou failed:', err);
        res.status(500).json({ error: 'Could not load the feed' });
    }
});


router.get('/following', fakeAuth, feedSession, async (req, res) => {
    try {
        const { sessionStart, page, reset } = req.feed;
        const userId = req.user ? req.user.id : null;
        const showNSFW = Boolean(req.user && req.user.showNSFW);
        const sort = normalizeSort(req.query.sort);

        // Every sort: cached id list, page by page (t only matters for Top)
        const t = sort === 'top' ? normalizeWindow(req.query.t) : 'none';
        const key = feedCache.makeKey({ tab: 'following', sort, t, userId: userId || 'guest', sessionStart });
        const ids = await getRankedIds(key, () =>
            buildFollowingIds({ userId, sort, t, sessionStart, showNSFW }),
        );

        const { posts, nextPage } = await servePage(ids, page, userId);
        res.json({ posts, nextPage, sessionStart, reset });
    } catch (err) {
        console.error('GET /api/feed/following failed:', err);
        res.status(500).json({ error: 'Could not load the feed' });
    }
});

module.exports = router;