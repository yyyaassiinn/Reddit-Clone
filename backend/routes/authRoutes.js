
const express = require('express');
const authLimiter = require('../middleware/rateLimiter').authLimiter;
const {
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
} = require('../controllers/authController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/signup', authLimiter, requestEmailSignup);
router.post('/signup/verify', authLimiter, verifyEmailSignup);
router.post('/signup/complete', authLimiter, completeEmailSignup);
router.post('/login', authLimiter, login);
router.post('/google', authLimiter, loginWithGoogle);
router.post('/google/complete', authLimiter, completeGoogleSignup);
router.post('/phone', authLimiter, loginWithPhone);
router.post('/refresh', refreshSession);
router.post('/logout', logout);
router.get('/me', authMiddleware, getCurrentUser);

module.exports = router;
