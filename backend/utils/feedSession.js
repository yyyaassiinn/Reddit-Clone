const FUTURE_TOLERANCE_MS = 5 * 1000;
const MAX_SESSION_AGE_MS = 60 * 60 * 1000;

function feedSession(req, res, next) {
    const now = Date.now();

    let page = Number.parseInt(req.query.page, 10);
    if (!Number.isInteger(page) || page < 1) page = 1;

    const session = Number(req.query.session);
    const isValid =
        Number.isFinite(session) &&
        session <= now + FUTURE_TOLERANCE_MS &&
        session >= now - MAX_SESSION_AGE_MS;

    let sessionStart = session;
    let reset = false;

    if (!isValid) {
        sessionStart = now;
        reset = page > 1;
        page = 1;
    }

    req.feed = { sessionStart, page, reset };
    next();
}

module.exports = feedSession;