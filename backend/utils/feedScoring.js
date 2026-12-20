const GRAVITY = 1.5;
const AGE_OFFSET_HOURS = 2;
const MAX_AFFINITY_MULT = 3;
const DISCOVERY_MULT = 0.7;
const MAX_IN_A_ROW = 2;
const MS_PER_HOUR = 60 * 60 * 1000;

function communityKey(post) {
    const c = post.community;
    return String(c && c._id ? c._id : c);
}
function hoursOld(post, sessionStart) {
    const created = new Date(post.createdAt).getTime();
    return Math.max(0, (sessionStart - created) / MS_PER_HOUR);
}
function popularity(post) {
    const engagement = (post.score || 0) + 2 * (post.commentCount || 0);
    return 1 + Math.log10(Math.max(engagement, 1));
}
function timePenalty(post, sessionStart) {
    return Math.pow(hoursOld(post, sessionStart) + AGE_OFFSET_HOURS, GRAVITY);
}
function bestScore(post, sessionStart) {
    return popularity(post) / timePenalty(post, sessionStart);
}
function affinityMult(affinity) {
    return Math.min(MAX_AFFINITY_MULT, 1 + Math.log(1 + Math.max(0, affinity || 0)));
}
function discoveryMult(affinity) {
    return affinity > 0 ? affinityMult(affinity) : DISCOVERY_MULT;
}
function applyDiversity(posts, maxInRow = MAX_IN_A_ROW) {
    const remaining = posts.slice();
    const result = [];

    const left = {};
    for (const p of remaining) {
        const k = communityKey(p);
        left[k] = (left[k] || 0) + 1;
    }

    while (remaining.length > 0) {
        let blocked = null;
        if (result.length >= maxInRow) {
            const last = result.slice(-maxInRow).map(communityKey);
            if (last.every((k) => k === last[0])) blocked = last[0];
        }

        let biggest = null;
        for (const k of Object.keys(left)) {
            if (left[k] > 0 && (biggest === null || left[k] > left[biggest])) biggest = k;
        }

        let index = remaining.findIndex((p) => communityKey(p) !== blocked);

        if (index !== -1 && biggest !== null && biggest !== blocked
            && communityKey(remaining[index]) !== biggest) {
            const othersAfter = remaining.length - 1 - left[biggest];
            if (left[biggest] > maxInRow * (othersAfter + 1)) {
                index = remaining.findIndex((p) => communityKey(p) === biggest);
            }
        }

        if (index === -1) index = 0;

        const [post] = remaining.splice(index, 1);
        left[communityKey(post)] -= 1;
        result.push(post);
    }

    return result;
}
module.exports = {
    GRAVITY,
    AGE_OFFSET_HOURS,
    MAX_AFFINITY_MULT,
    DISCOVERY_MULT,
    MAX_IN_A_ROW,
    communityKey,
    hoursOld,
    popularity,
    timePenalty,
    bestScore,
    affinityMult,
    discoveryMult,
    applyDiversity,
};