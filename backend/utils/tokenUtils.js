const jwt = require('jsonwebtoken');

function signAccessToken(userId) {
  return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '15m' });
}

function signRefreshToken(userId) {
  return jwt.sign({ userId }, process.env.JWT_REFRESH_SECRET, { expiresIn: '7d' });
}

function signVerificationToken(email) {
  return jwt.sign({ email, purpose: 'signup' }, process.env.JWT_SECRET, {
    expiresIn: '15m',
  });
}

function verifyAccessToken(token) {
  return jwt.verify(token, process.env.JWT_SECRET);
}

function verifyRefreshToken(token) {
  return jwt.verify(token, process.env.JWT_REFRESH_SECRET);
}

function verifyVerificationToken(token) {
  const payload = jwt.verify(token, process.env.JWT_SECRET);
  if (payload.purpose !== 'signup') {
    throw new Error('Invalid verification token purpose');
  }
  return payload;
}

module.exports = {
  signAccessToken,
  signRefreshToken,
  signVerificationToken,
  verifyAccessToken,
  verifyRefreshToken,
  verifyVerificationToken,
};
