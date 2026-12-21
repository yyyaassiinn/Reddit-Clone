const { randomInt } = require('crypto');
const bcrypt = require('bcryptjs');
const { OAuth2Client } = require('google-auth-library');
const User = require('../models/User');
const EmailVerification = require('../models/EmailVerification');
const emailUtils = require('../utils/sendEmail');
const { getFirebaseAuthAdmin } = require('../utils/firebaseAdmin');
const {
  signAccessToken,
  signRefreshToken,
  signVerificationToken,
  signGoogleSignupToken,
  verifyRefreshToken,
  verifyVerificationToken,
  verifyGoogleSignupToken,
} = require('../utils/tokenUtils');

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const otpLifetimeMs = 10 * 60 * 1000;
const REFRESH_COOKIE_NAME = 'refreshToken';
const REFRESH_COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

function getRefreshCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/api/auth',
    maxAge: REFRESH_COOKIE_MAX_AGE_MS,
  };
}

function setRefreshCookie(res, userId) {
  const refreshToken = signRefreshToken(String(userId));
  res.cookie(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions());
}

function clearRefreshCookie(res) {
  const { maxAge, ...clearOptions } = getRefreshCookieOptions();
  res.clearCookie(REFRESH_COOKIE_NAME, clearOptions);
}

function getCookie(req, name) {
  const header = req.headers.cookie;
  if (!header) return null;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    if (part.slice(0, idx).trim() === name) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return null;
}

function issueAuthResponse(res, user, statusCode = 200) {
  setRefreshCookie(res, user._id);
  return res.status(statusCode).json({
    user: getPublicUser(user),
    accessToken: signAccessToken(String(user._id)),
  });
}

function normalizeEmail(email) {
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

function getPublicUser(user) {
  return {
    id: user._id,
    username: user.username,
    email: user.email || null,
    phoneNumber: user.phoneNumber || null,
    isVerified: user.isVerified,
  };
}

function isDuplicateKeyError(error) {
  return error && error.code === 11000;
}

async function requestEmailSignup(req, res) {
  const email = normalizeEmail(req.body.email);

  if (!emailPattern.test(email)) {
    return res.status(400).json({ error: 'A valid email address is required.' });
  }

  try {
    const emailExists = await User.findOne({ email });
    if (emailExists) {
      return res.status(409).json({ error: 'An account with that email already exists.' });
    }

    const code = String(randomInt(100000, 1000000));
    const codeHash = await bcrypt.hash(code, 10);
    await EmailVerification.updateOne(
      { email },
      { $set: { codeHash, expiresAt: new Date(Date.now() + otpLifetimeMs) } },
      { upsert: true }
    );

    try {
      await emailUtils.sendOtpEmail(email, code);
    } catch (error) {
      try {
        await EmailVerification.deleteOne({ email, codeHash });
      } catch (cleanupError) {
        console.error('Failed to remove an undelivered signup code:', cleanupError.message);
      }
      console.error('Failed to send signup verification email:', error.message);
      return res.status(502).json({ error: 'Unable to send the verification email. Please try again.' });
    }

    return res.status(200).json({ message: 'Verification code sent.' });
  } catch (error) {
    console.error('Failed to start email signup:', error.message);
    if (isDuplicateKeyError(error)) {
      return res.status(409).json({ error: 'An account with that email already exists.' });
    }
    return res.status(500).json({ error: 'Unable to start signup. Please try again.' });
  }
}

async function verifyEmailSignup(req, res) {
  const email = normalizeEmail(req.body.email);
  const code = typeof req.body.code === 'string' ? req.body.code.trim() : '';

  if (!emailPattern.test(email) || !/^\d{6}$/.test(code)) {
    return res.status(400).json({ error: 'Valid email and six-digit code are required.' });
  }

  try {
    const verification = await EmailVerification.findOne({ email });
    if (!verification || verification.expiresAt <= new Date() ||
        !(await bcrypt.compare(code, verification.codeHash))) {
      return res.status(400).json({ error: 'Invalid or expired verification code.' });
    }

    const consumedCode = await EmailVerification.deleteOne({ email, codeHash: verification.codeHash });
    if (consumedCode.deletedCount !== 1) {
      return res.status(400).json({ error: 'Invalid or expired verification code.' });
    }

    return res.status(200).json({
      verificationToken: signVerificationToken(email),
    });
  } catch (error) {
    console.error('Failed to verify email signup:', error.message);
    return res.status(500).json({ error: 'Unable to verify code. Please try again.' });
  }
}

async function completeEmailSignup(req, res) {
  const verificationToken = req.body.verificationToken;
  const username = typeof req.body.username === 'string' ? req.body.username.trim() : '';
  const password = req.body.password;

  if (typeof verificationToken !== 'string' || !verificationToken) {
    return res.status(400).json({ error: 'Email verification is required.' });
  }
  if (username.length < 3 || username.length > 20) {
    return res.status(400).json({ error: 'Username must be between 3 and 20 characters.' });
  }
  if (typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password) > 72) {
    return res.status(400).json({ error: 'Password must be 8 or more characters and at most 72 bytes.' });
  }

  let email;
  try {
    ({ email } = verifyVerificationToken(verificationToken));
  } catch {
    return res.status(401).json({ error: 'Verification expired. Please verify your email again.' });
  }

  try {
    const [emailExists, usernameExists] = await Promise.all([
      User.findOne({ email }),
      User.findOne({ username }),
    ]);
    if (emailExists || usernameExists) {
      return res.status(409).json({ error: 'An account with that email or username already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      username,
      email,
      password: passwordHash,
      authProvider: 'local',
      isVerified: true,
    });

    return issueAuthResponse(res, user, 201);
  } catch (error) {
    console.error('Failed to complete email signup:', error.message);
    if (isDuplicateKeyError(error)) {
      return res.status(409).json({ error: 'An account with that email or username already exists.' });
    }
    return res.status(500).json({ error: 'Unable to complete signup. Please try again.' });
  }
}

async function login(req, res) {
  const identifier = typeof req.body.identifier === 'string' ? req.body.identifier.trim() : '';
  const password = req.body.password;
  if (!identifier || typeof password !== 'string') {
    return res.status(400).json({ error: 'Username or email and password are required.' });
  }

  const email = normalizeEmail(identifier);
  try {
    const user = await User.findOne({
      $or: [{ email }, { username: identifier }],
    }).select('+password');

    if (!user || !user.isVerified || !user.password || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ error: 'Invalid username/email or password.' });
    }

    return issueAuthResponse(res, user, 200);
  } catch (error) {
    console.error('Failed to log in:', error.message);
    return res.status(500).json({ error: 'Unable to log in. Please try again.' });
  }
}

async function getCurrentUser(req, res) {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }
    return res.status(200).json({ user: getPublicUser(user) });
  } catch (error) {
    console.error('Failed to retrieve current user:', error.message);
    return res.status(500).json({ error: 'Unable to retrieve your account. Please try again.' });
  }
}

async function loginWithGoogle(req, res) {
  const credential = req.body.credential;
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (typeof credential !== 'string' || !credential) {
    return res.status(400).json({ error: 'A Google credential is required.' });
  }
  if (!clientId) {
    return res.status(503).json({ error: 'Google sign-in is not configured.' });
  }

  let payload;
  try {
    const ticket = await new OAuth2Client(clientId).verifyIdToken({
      idToken: credential,
      audience: clientId,
    });
    payload = ticket.getPayload();
  } catch {
    return res.status(401).json({ error: 'Invalid Google credential.' });
  }

  const email = normalizeEmail(payload && payload.email);
  if (!payload || !payload.sub || !emailPattern.test(email) || payload.email_verified !== true) {
    return res.status(401).json({ error: 'Google account must have a verified email address.' });
  }

  try {
    let user = await User.findOne({ googleId: payload.sub });
    if (user) {
      return issueAuthResponse(res, user, 200);
    }

    user = await User.findOne({ email });
    if (user) {
      if (!user.googleId && user.isVerified) {
        user.googleId = payload.sub;
        await user.save();
        return issueAuthResponse(res, user, 200);
      }
      return res.status(409).json({
        error: 'An account already uses this email. Sign in with that account instead.',
      });
    }

    const baseUsername = email
      .split('@')[0]
      .replace(/[^\w-]/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 20);
    const usernameStem = baseUsername.length >= 3 ? baseUsername : `user_${baseUsername}`;
    let suggestedUsername = usernameStem.slice(0, 20);
    for (let attempt = 0; attempt < 10; attempt += 1) {
      const suffix = attempt === 0 ? '' : `_${randomInt(1000, 10000)}`;
      const candidate = `${usernameStem.slice(0, 20 - suffix.length)}${suffix}`;
      if (!(await User.findOne({ username: candidate }))) {
        suggestedUsername = candidate;
        break;
      }
    }

    return res.status(200).json({
      needsUsername: true,
      googleSignupToken: signGoogleSignupToken(email, payload.sub),
      suggestedUsername,
    });
  } catch (error) {
    console.error('Failed to sign in with Google:', error.message);
    if (isDuplicateKeyError(error)) {
      return res.status(409).json({ error: 'An account with that email or username already exists.' });
    }
    return res.status(500).json({ error: 'Unable to sign in with Google. Please try again.' });
  }
}

async function completeGoogleSignup(req, res) {
  const googleSignupToken = req.body.googleSignupToken;
  const username = typeof req.body.username === 'string' ? req.body.username.trim() : '';

  if (typeof googleSignupToken !== 'string' || !googleSignupToken) {
    return res.status(400).json({ error: 'Google verification is required.' });
  }
  if (username.length < 3 || username.length > 20) {
    return res.status(400).json({ error: 'Username must be between 3 and 20 characters.' });
  }

  let email;
  let googleId;
  try {
    ({ email, googleId } = verifyGoogleSignupToken(googleSignupToken));
  } catch {
    return res.status(401).json({ error: 'Google signup session expired. Please try again.' });
  }

  try {
    const [existingByGoogle, existingByEmail, existingByUsername] = await Promise.all([
      User.findOne({ googleId }),
      User.findOne({ email }),
      User.findOne({ username }),
    ]);

    if (existingByGoogle || existingByEmail) {
      return res.status(409).json({ error: 'An account with that email already exists.' });
    }
    if (existingByUsername) {
      return res.status(409).json({ error: 'That username is already taken.' });
    }

    const user = await User.create({
      username,
      email,
      googleId,
      authProvider: 'google',
      isVerified: true,
    });

    return issueAuthResponse(res, user, 201);
  } catch (error) {
    console.error('Failed to complete Google signup:', error.message);
    if (isDuplicateKeyError(error)) {
      return res.status(409).json({ error: 'That username is already taken.' });
    }
    return res.status(500).json({ error: 'Unable to complete Google signup. Please try again.' });
  }
}

async function loginWithPhone(req, res) {
  const idToken = req.body.idToken;
  if (typeof idToken !== 'string' || !idToken) {
    return res.status(400).json({ error: 'A Firebase ID token is required.' });
  }

  let firebaseAuth;
  try {
    firebaseAuth = getFirebaseAuthAdmin();
  } catch (err) {
    console.error('Firebase Admin init error:', err.message);
    return res.status(503).json({ error: 'Phone sign-in is not configured on the server.' });
  }

  let decoded;
  try {
    decoded = await firebaseAuth.verifyIdToken(idToken);
  } catch {
    return res.status(401).json({ error: 'Invalid or expired phone verification token.' });
  }

  const phoneNumber = typeof decoded.phone_number === 'string' ? decoded.phone_number.trim() : '';
  if (!phoneNumber) {
    return res.status(401).json({ error: 'Token does not contain a verified phone number.' });
  }

  try {
    let user = await User.findOne({ phoneNumber });
    if (user) {
      return issueAuthResponse(res, user, 200);
    }

    let username = null;
    for (let attempt = 0; attempt < 10; attempt += 1) {
      const candidate = `redditor_${randomInt(100000, 1000000)}`;
      if (!(await User.findOne({ username: candidate }))) {
        username = candidate;
        break;
      }
    }

    if (!username) {
      return res.status(409).json({ error: 'Unable to create a unique username. Please try again.' });
    }

    user = await User.create({
      username,
      phoneNumber,
      authProvider: 'phone',
      isVerified: true,
    });

    return issueAuthResponse(res, user, 201);
  } catch (error) {
    console.error('Failed to sign in with phone:', error.message);
    if (isDuplicateKeyError(error)) {
      return res.status(409).json({ error: 'An account with that phone number already exists.' });
    }
    return res.status(500).json({ error: 'Unable to sign in with phone number. Please try again.' });
  }
}

async function refreshSession(req, res) {
  const refreshToken = getCookie(req, REFRESH_COOKIE_NAME);
  if (!refreshToken) {
    return res.status(401).json({ error: 'No refresh token provided.' });
  }

  let decoded;
  try {
    decoded = verifyRefreshToken(refreshToken);
  } catch {
    clearRefreshCookie(res);
    return res.status(401).json({ error: 'Invalid or expired refresh token.' });
  }

  try {
    const user = await User.findById(decoded.userId);
    if (!user) {
      clearRefreshCookie(res);
      return res.status(401).json({ error: 'User not found.' });
    }
    // Rotate the 7-day refresh cookie and issue a fresh 15-minute access token
    return issueAuthResponse(res, user, 200);
  } catch (error) {
    console.error('Failed to refresh session:', error.message);
    return res.status(500).json({ error: 'Unable to refresh session.' });
  }
}

function logout(req, res) {
  clearRefreshCookie(res);
  return res.status(200).json({ message: 'Logged out.' });
}

module.exports = {
  requestEmailSignup,
  verifyEmailSignup,
  completeEmailSignup,
  login,
  getCurrentUser,
  loginWithGoogle,
  completeGoogleSignup,
  loginWithPhone,
  refreshSession,
  logout,
};
