const mongoose = require('mongoose');
const { verifyAccessToken } = require('../utils/tokenUtils');

function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'You must be logged in to perform this action' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = verifyAccessToken(token);
    if (!mongoose.isValidObjectId(decoded.userId)) {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }
    req.user = {
      userId: decoded.userId,
      id: new mongoose.Types.ObjectId(decoded.userId),
      canEdit: true,
    };
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

module.exports = authMiddleware;
