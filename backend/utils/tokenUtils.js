const jwt = require('jsonwebtoken');

function getRefreshSecret() {
  return process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET;
}

function signAccessToken(userId) {
  return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '15m' });
}

function signRefreshToken(userId) {
  return jwt.sign({ userId, purpose: 'refresh' }, getRefreshSecret(), { expiresIn: '7d' });
}

function signVerificationToken(email) {
  return jwt.sign({ email, purpose: 'signup' }, process.env.JWT_SECRET, {
    expiresIn: '15m',
  });
}

function signGoogleSignupToken(email, googleId) {
  return jwt.sign({ email, googleId, purpose: 'google-signup' }, process.env.JWT_SECRET, {
    expiresIn: '15m',
  });
}

function verifyAccessToken(token) {
  return jwt.verify(token, process.env.JWT_SECRET);
}

function verifyRefreshToken(token) {
  const payload = jwt.verify(token, getRefreshSecret());
  if (payload.purpose !== 'refresh') {
    throw new Error('Invalid refresh token purpose');
  }
  return payload;
}

function verifyVerificationToken(token) {
  const payload = jwt.verify(token, process.env.JWT_SECRET);
  if (payload.purpose !== 'signup') {
    throw new Error('Invalid verification token purpose');
  }
  return payload;
}

function verifyGoogleSignupToken(token) {
  const payload = jwt.verify(token, process.env.JWT_SECRET);
  if (payload.purpose !== 'google-signup') {
    throw new Error('Invalid Google signup token purpose');
  }
  return payload;
}

module.exports = {
  signAccessToken,
  signRefreshToken,
  signVerificationToken,
  signGoogleSignupToken,
  verifyAccessToken,
  verifyRefreshToken,
  verifyVerificationToken,
  verifyGoogleSignupToken,
};
