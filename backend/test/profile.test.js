// Run with node --test test/profile.test.js and a local MongoDB instance.
// Use a fresh database every run. Never read the app's MONGO_URI.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const express = require("express");
const mongoose = require("mongoose");
const User = require("../models/User");
const Post = require("../models/Post");
const Comment = require("../models/Comment");
const Community = require("../models/Community");
const fakeAuth = require("../middleware/fakeAuth");

test("edit and delete only the current user's profile and comments", async (t) => {
  const port = Number(process.env.TEST_MONGO_PORT || 27017);
  const dbName = "profile_test_" + new mongoose.Types.ObjectId();
  await mongoose.connect(`mongodb://127.0.0.1:${port}/${dbName}?directConnection=true`, {
    serverSelectionTimeoutMS: 3000,
  });
  t.after(async () => {
    if (mongoose.connection.name === dbName) await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  const app = express();
  app.use("/api/profile", require("../routes/profile"));
  app.use(express.json());
  app.use("/api/comments", require("../routes/comments"));
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => server.close());
  const api = `http://127.0.0.1:${server.address().port}/api`;

  const req = {};
  await fakeAuth(req, {}, () => {});
  const { id, username } = req.user;
  const other = new mongoose.Types.ObjectId();
  await User.create({ _id: id, username, email: "test@example.invalid", passwordHash: "fixture" });
  const community = await Community.create({
    creator: id, name: "Example", description: "Test", topic: require("../constants/topics")[0],
  });
  const post = await Post.create({ title: "Test", community, author: id, commentCount: 3 });
  const [mine, reply, kept] = await Comment.create([
    { post, author: id, body: "Original" },
    { post, author: other, body: "Someone else's reply" },
    { post, author: id, body: "Keep this text" },
  ]);
  reply.parent = mine._id;
  await reply.save();

  const patch = await fetch(api + "/comments/" + mine.id, {
    method: "PATCH", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ body: "Updated" }),
  });
  assert.equal((await patch.json()).body, "Updated");
  const remove = async path => (await fetch(api + path, { method: "DELETE" })).status;
  assert.equal(await remove("/comments/" + reply.id), 403);
  assert.equal(await remove("/comments/" + mine.id), 204);
  assert.equal(await remove("/comments/" + mine.id), 404);
  assert.equal((await Comment.findById(reply.id)).parent, null);
  assert.equal((await Post.findById(post.id)).commentCount, 2);

  assert.equal(await remove("/profile"), 204);
  assert.equal((await fetch(api + "/profile")).status, 404);
  assert.equal((await Post.findById(post.id)).author, null);
  assert.equal((await Comment.findById(kept.id)).author, null);
  assert.ok((await Comment.findById(reply.id)).author.equals(other));
});
