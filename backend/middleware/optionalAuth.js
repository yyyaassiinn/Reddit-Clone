const mongoose = require('mongoose');
const { verifyAccessToken } = require('../utils/tokenUtils');

function optionalAuth(req, res, next) {
  req.user = null;

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }

  try {
    const decoded = verifyAccessToken(authHeader.split(' ')[1]);
    if (mongoose.isValidObjectId(decoded.userId)) {
      req.user = {
        userId: decoded.userId,
        id: new mongoose.Types.ObjectId(decoded.userId),
        canEdit: true,
      };
    }
  } catch {
    req.user = null;
  }

  next();
}

module.exports = optionalAuth;