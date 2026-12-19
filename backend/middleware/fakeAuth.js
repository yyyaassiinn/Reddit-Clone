// TEMPORARY: pretends a user is logged in, until the real auth middleware exists.
// When the team's auth middleware is ready, replace fakeAuth with it in the routes.
const mongoose = require('mongoose');

// A fixed fake user id, so every post you create has the same author while testing
const FAKE_USER_ID = new mongoose.Types.ObjectId('000000000000000000000001');

function fakeAuth(req, res, next) {
  req.user = { id: FAKE_USER_ID, username: 'youssef_dev' };
  // A shared test identity must never edit a real profile or comment.
  req.user.canEdit = ['127.0.0.1', 'localhost', '::1'].includes(mongoose.connection.host);
  next(); // continue to the route
}

module.exports = fakeAuth;
