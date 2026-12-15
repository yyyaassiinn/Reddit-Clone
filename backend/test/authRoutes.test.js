const assert = require('node:assert/strict');
const http = require('node:http');
const { afterEach, beforeEach, describe, it } = require('node:test');
const express = require('express');
const bcrypt = require('bcryptjs');
const { OAuth2Client } = require('google-auth-library');
const User = require('../models/User');
const EmailVerification = require('../models/EmailVerification');
const emailUtils = require('../utils/sendEmail');
const authRoutes = require('../routes/authRoutes');

describe('Authentication endpoints', () => {
  let server;
  let users;
  let verifications;
  let sentCode;
  let sendFailure;
  let originalMethods;
  let originalEmailSender;
  let originalJwtSecret;
  let originalGoogleClientId;

  beforeEach(async () => {
    users = [];
    verifications = new Map();
    sentCode = null;
    sendFailure = null;
    originalMethods = {
      userFindOne: User.findOne,
      userFindById: User.findById,
      userCreate: User.create,
      verifyGoogleToken: OAuth2Client.prototype.verifyIdToken,
      verificationFindOne: EmailVerification.findOne,
      verificationUpdateOne: EmailVerification.updateOne,
      verificationDeleteOne: EmailVerification.deleteOne,
    };
    originalEmailSender = emailUtils.sendOtpEmail;
    originalJwtSecret = process.env.JWT_SECRET;
    originalGoogleClientId = process.env.GOOGLE_CLIENT_ID;
    process.env.GOOGLE_CLIENT_ID = 'test-client-id';
    process.env.JWT_SECRET = 'test-secret';

    User.findOne = (query) => {
      const user = users.find((candidate) =>
        (query.email && candidate.email === query.email) ||
        (query.username && candidate.username === query.username) ||
        (query.googleId && candidate.googleId === query.googleId) ||
        (query.$or && query.$or.some((condition) =>
          (condition.email && candidate.email === condition.email) ||
          (condition.username && candidate.username === condition.username)
        ))
      ) || null;
      return {
        select: async () => user,
        then: (resolve, reject) => Promise.resolve(user).then(resolve, reject),
      };
    };
    User.create = async (user) => {
      const created = { ...user, _id: `user-${users.length + 1}` };
      users.push(created);
      return created;
    };
    User.findById = async (userId) => users.find((user) => user._id === userId) || null;
    EmailVerification.findOne = async ({ email }) => verifications.get(email) || null;
    EmailVerification.updateOne = async ({ email }, update) => {
      verifications.set(email, { email, ...update.$set });
      return { acknowledged: true };
    };
    EmailVerification.deleteOne = async ({ email, codeHash }) => {
      const verification = verifications.get(email);
      if (!verification || (codeHash && verification.codeHash !== codeHash)) {
        return { deletedCount: 0 };
      }
      verifications.delete(email);
      return { deletedCount: 1 };
    };
    emailUtils.sendOtpEmail = async (email, code) => {
      if (sendFailure) {
        throw sendFailure;
      }
      sentCode = { email, code };
    };
    OAuth2Client.prototype.verifyIdToken = async () => ({
      getPayload: () => ({
        sub: 'google-user-1',
        email: 'google@example.com',
        email_verified: true,
      }),
    });

    const app = express();
    app.set('trust proxy', 1);
    app.use(express.json());
    app.use('/api/auth', authRoutes);
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  });

  afterEach(async () => {
    await new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
    User.findOne = originalMethods.userFindOne;
    User.findById = originalMethods.userFindById;
    User.create = originalMethods.userCreate;
    EmailVerification.findOne = originalMethods.verificationFindOne;
    EmailVerification.updateOne = originalMethods.verificationUpdateOne;
    EmailVerification.deleteOne = originalMethods.verificationDeleteOne;
    emailUtils.sendOtpEmail = originalEmailSender;
    OAuth2Client.prototype.verifyIdToken = originalMethods.verifyGoogleToken;
    if (originalJwtSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = originalJwtSecret;
    }
    if (originalGoogleClientId === undefined) {
      delete process.env.GOOGLE_CLIENT_ID;
    } else {
      process.env.GOOGLE_CLIENT_ID = originalGoogleClientId;
    }
  });

  let requestNumber = 0;
  async function request(path, { method = 'POST', body, token } = {}) {
    const address = server.address();
    requestNumber += 1;
    const response = await fetch(`http://127.0.0.1:${address.port}/api/auth${path}`, {
      method,
      headers: {
        'content-type': 'application/json',
        'x-forwarded-for': `192.0.2.${requestNumber}`,
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    return { status: response.status, body: await response.json() };
  }
  const post = (path, body) => request(path, { body });

  it('sends an OTP without returning it or storing it in plaintext', async () => {
    const result = await post('/signup', {
      email: '  Test@Example.com ',
      username: 'test_user',
      password: 'secure-password-1',
    });

    assert.equal(result.status, 200);
    assert.deepEqual(result.body, { message: 'Verification code sent.' });
    assert.equal(sentCode.email, 'test@example.com');
    assert.match(sentCode.code, /^\d{6}$/);
    assert.notEqual(verifications.get('test@example.com').codeHash, sentCode.code);
  });

  it('rejects invalid signup details before sending mail', async () => {
    const result = await post('/signup', {
      email: 'invalid',
      username: 'ab',
      password: 'short',
    });

    assert.equal(result.status, 400);
    assert.equal(sentCode, null);
    assert.equal(verifications.size, 0);
  });

  it('removes the pending code when email delivery fails', async () => {
    sendFailure = new Error('SMTP unavailable');
    const result = await post('/signup', {
      email: 'test@example.com',
      username: 'test_user',
      password: 'secure-password-1',
    });

    assert.equal(result.status, 502);
    assert.equal(verifications.size, 0);
  });

  it('creates a verified account and returns an access token after OTP verification', async () => {
    await post('/signup', {
      email: 'test@example.com',
      username: 'test_user',
      password: 'secure-password-1',
    });

    const result = await post('/signup/verify', {
      email: 'test@example.com',
      username: 'test_user',
      password: 'secure-password-1',
      code: sentCode.code,
    });

    assert.equal(result.status, 201);
    assert.equal(result.body.user.email, 'test@example.com');
    assert.equal(result.body.user.username, 'test_user');
    assert.equal(result.body.user.isVerified, true);
    assert.ok(result.body.accessToken);
    assert.equal(await bcrypt.compare('secure-password-1', users[0].password), true);
    assert.equal(verifications.size, 0);
  });

  it('rejects an incorrect OTP without creating an account', async () => {
    await post('/signup', {
      email: 'test@example.com',
      username: 'test_user',
      password: 'secure-password-1',
    });

    const result = await post('/signup/verify', {
      email: 'test@example.com',
      username: 'test_user',
      password: 'secure-password-1',
      code: '000000',
    });

    assert.equal(result.status, 400);
    assert.equal(users.length, 0);
    assert.equal(verifications.size, 1);
  });

  it('logs in with a verified username and returns no password data', async () => {
    const user = {
      _id: 'user-login',
      username: 'test_user',
      email: 'test@example.com',
      password: await bcrypt.hash('secure-password-1', 10),
      isVerified: true,
    };
    users.push(user);

    const result = await post('/login', {
      identifier: 'test_user',
      password: 'secure-password-1',
    });

    assert.equal(result.status, 200);
    assert.equal(result.body.user.username, 'test_user');
    assert.equal(result.body.user.password, undefined);
    assert.ok(result.body.accessToken);
  });

  it('rejects an invalid password and an unverified account', async () => {
    const passwordHash = await bcrypt.hash('secure-password-1', 10);
    users.push({
      _id: 'user-login',
      username: 'test_user',
      email: 'test@example.com',
      password: passwordHash,
      isVerified: true,
    });
    const wrongPassword = await post('/login', {
      identifier: 'TEST@EXAMPLE.COM',
      password: 'wrong-password',
    });
    assert.equal(wrongPassword.status, 401);

    users[0].isVerified = false;
    const unverified = await post('/login', {
      identifier: 'test@example.com',
      password: 'secure-password-1',
    });
    assert.equal(unverified.status, 401);
  });

  it('returns the authenticated user without password fields', async () => {
    users.push({
      _id: 'user-me',
      username: 'test_user',
      email: 'test@example.com',
      password: 'stored-hash',
      isVerified: true,
    });
    const token = require('../utils/tokenUtils').signAccessToken('user-me');

    const result = await request('/me', { method: 'GET', token });

    assert.equal(result.status, 200);
    assert.equal(result.body.user.username, 'test_user');
    assert.equal(result.body.user.password, undefined);
  });

  it('requires a valid access token for /me', async () => {
    const result = await request('/me', { method: 'GET' });

    assert.equal(result.status, 401);
  });

  it('creates a verified Google account and returns an access token', async () => {
    const result = await post('/google', { credential: 'valid-google-token' });

    assert.equal(result.status, 201);
    assert.equal(result.body.user.email, 'google@example.com');
    assert.equal(result.body.user.isVerified, true);
    assert.ok(result.body.accessToken);
    assert.equal(users[0].googleId, 'google-user-1');
    assert.equal(users[0].authProvider, 'google');
  });

  it('rejects a Google account without a verified email', async () => {
    OAuth2Client.prototype.verifyIdToken = async () => ({
      getPayload: () => ({
        sub: 'google-user-1',
        email: 'google@example.com',
        email_verified: false,
      }),
    });

    const result = await post('/google', { credential: 'valid-google-token' });

    assert.equal(result.status, 401);
    assert.equal(users.length, 0);
  });
});
