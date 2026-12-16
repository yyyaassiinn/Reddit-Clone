const TTL_MS = 15 * 60 * 1000;
const MAX_ENTRIES = 1000;
const CLEANUP_EVERY_MS = 5 * 60 * 1000;

const store = new Map();

function makeKey({ tab, sort = 'default', t = 'none', userId = 'guest', sessionStart }) {
    return `feed:${tab}:${sort}:${t}:${userId}:${sessionStart}`;
}

function get(key) {
    const entry = store.get(key);
    if (!entry) return null;

    if (entry.expiresAt <= Date.now()) {
        store.delete(key);
        return null;
    }
    return entry.ids;
}

function set(key, ids) {
    if (!store.has(key) && store.size >= MAX_ENTRIES) {
        const oldestKey = store.keys().next().value;
        store.delete(oldestKey);
    }
    store.set(key, { ids: ids.map(String), expiresAt: Date.now() + TTL_MS });
}

function cleanup() {
    const now = Date.now();
    for (const [key, entry] of store) {
        if (entry.expiresAt <= now) store.delete(key);
    }
}
setInterval(cleanup, CLEANUP_EVERY_MS).unref();

module.exports = { makeKey, get, set, cleanup, TTL_MS };