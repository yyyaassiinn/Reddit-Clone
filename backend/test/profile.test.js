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
const Membership = require("../models/Membership");
const bcrypt = require("bcryptjs");
const Vote = require("../models/Vote");

test("edit and delete only the current user's profile, posts and comments", async (t) => {
  const port = Number(process.env.TEST_MONGO_PORT || 27017);
  const dbName = "profile_test_" + new mongoose.Types.ObjectId();
  await mongoose.connect(`mongodb://127.0.0.1:${port}/${dbName}?directConnection=true`, {
    serverSelectionTimeoutMS: 3000,
  });
  t.after(async () => {
    if (mongoose.connection.name === dbName) await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  process.env.JWT_SECRET = "profile-test-only";
  const app = express();
  app.use("/api/profile", require("../routes/profile"));
  app.use(express.json());
  app.use("/api/auth", require("../routes/authRoutes"));
  app.use("/api/posts", require("../routes/posts"));
  app.use("/api/comments", require("../routes/comments"));
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => server.close());
  const api = `http://127.0.0.1:${server.address().port}/api`;

  const password = await bcrypt.hash("test-password", 4);
  const [owner, visitor] = await User.create([
    { username: "profile_owner", password, isVerified: true, bio: "Owner bio" },
    { username: "visitor", password, isVerified: true, bio: "Visitor bio" },
  ]);
  const id = owner._id;
  const other = visitor._id;

  async function login(identifier) {
    const response = await fetch(api + "/auth/login", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identifier, password: "test-password" }),
    });
    assert.equal(response.status, 200);
    const { accessToken } = await response.json();
    return { Authorization: `Bearer ${accessToken}` };
  }
  const headers = await login(owner.username);
  const visitorHeaders = await login(visitor.username);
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

  await Vote.create({ user: other, targetType: "Comment", target: mine._id, value: 1 });
  const hidden = await Post.create({ title: "Removed", community, author: id, removed: true });
  await Comment.create({ post: hidden, author: id, body: "Hidden" });

  await t.test("private discussions require membership or community ownership", async () => {
    const group = await Community.create({
      creator: id, name: "Private", description: "Test", topic: community.topic, type: "private",
    });
    const topic = await Post.create({ title: "Private", community: group, author: other, summary: "Cached" });
    const comment = await Comment.create({ post: topic, author: other, body: "Members only" });
    const postUrl = api + "/posts/" + topic.id;
    const commentsUrl = api + "/comments/posts/" + topic.id;
    const commentUrl = api + "/comments/" + comment.id;

    for (const url of [postUrl, commentsUrl]) {
      assert.equal((await fetch(url)).status, 403);
      assert.equal((await fetch(url, { headers: visitorHeaders })).status, 403);
      assert.equal((await fetch(url, { headers })).status, 200);
    }
    for (const [method, url] of [
      ["POST", commentsUrl], ["POST", postUrl + "/summarize"], ["POST", postUrl + "/translate"],
      ["PUT", postUrl + "/vote"], ["PUT", commentUrl + "/vote"],
      ["PATCH", postUrl], ["PATCH", commentUrl], ["DELETE", commentUrl], ["DELETE", postUrl],
    ]) {
      const response = await fetch(url, {
        method, headers: { ...visitorHeaders, "Content-Type": "application/json" },
        body: JSON.stringify(method === "PUT" ? { vote: 1 } : { body: "Changed" }),
      });
      assert.equal(response.status, 403, method + " " + url);
    }
    await Membership.create({ user: other, community: group });
    await Vote.create({ user: other, targetType: "Post", target: topic._id, value: 1 });
    const memberPost = await fetch(postUrl, { headers: visitorHeaders });
    assert.equal(memberPost.status, 200);
    assert.equal((await memberPost.json()).myVote, 1);
    assert.equal((await (await fetch(postUrl, { headers })).json()).myVote, 0);
    assert.equal((await fetch(commentsUrl, { headers: visitorHeaders })).status, 200);
    assert.equal((await fetch(api + "/posts/" + post.id)).status, 200);
    assert.equal((await fetch(api + "/comments/posts/" + post.id)).status, 200);
  });

  for (const method of ["GET", "PATCH", "DELETE"]) {
    assert.equal((await fetch(api + "/profile", { method })).status, 401);
  }
  assert.equal((await fetch(api + "/profile", { headers: { Authorization: "Bearer invalid" } })).status, 401);
  const get = async (path, auth = headers) => {
    const response = await fetch(api + "/profile" + path, { headers: auth });
    assert.equal(response.status, 200);
    return response.json();
  };
  const own = await get("");
  assert.equal(own.username, owner.username);
  assert.equal(own.canEdit, true);
  assert.equal(own.contributions, 3);
  assert.equal((await get("", visitorHeaders)).username, visitor.username);
  const query = "?username=" + owner.username;
  const viewed = await get(query, visitorHeaders);
  assert.equal(viewed.bio, "Owner bio");
  assert.equal(viewed.canEdit, false);
  assert.equal("password" in viewed || "email" in viewed, false);
  assert.equal((await get("/posts", visitorHeaders)).length, 0);
  assert.deepEqual((await get("/posts" + query, visitorHeaders)).map(p => p.title), ["Test"]);
  const comments = await get("/comments" + query, visitorHeaders);
  assert.equal(comments.length, 2);
  assert.ok(comments.every(c => !c.canEdit && c.author.username === owner.username));
  assert.equal(comments.find(c => c._id === mine.id).myVote, 1);
  assert.equal((await fetch(api + "/profile?username=missing", { headers })).status, 404);
  for (const method of ["PATCH", "DELETE"]) {
    const denied = await fetch(api + "/profile" + query, { method, headers: visitorHeaders });
    assert.equal(denied.status, 403);
  }
  const edit = await fetch(api + "/profile", {
    method: "PATCH", headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({ displayName: "Updated profile", bio: "Edited" }),
  });
  assert.equal(edit.status, 200);
  assert.equal((await get(query, visitorHeaders)).displayName, "Updated profile");
  assert.equal((await get("", visitorHeaders)).bio, "Visitor bio");

  const patch = await fetch(api + "/comments/" + mine.id, {
    method: "PATCH", headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({ body: "Updated" }),
  });
  assert.equal((await patch.json()).body, "Updated");
  const remove = async path => (await fetch(api + path, { method: "DELETE", headers })).status;
  assert.equal(await remove("/comments/" + reply.id), 403);
  assert.equal(await remove("/comments/" + mine.id), 204);
  assert.equal(await remove("/comments/" + mine.id), 404);
  assert.equal((await Comment.findById(reply.id)).parent, null);
  assert.equal((await Post.findById(post.id)).commentCount, 2);

  const published = await Post.create({
    title: "Published", body: "Original text", community, author: id,
    image: "photo", summary: "Old summary", translation: "Old translation",
  });
  const thread = await Comment.create({ post: published, author: other, body: "Keep my reply" });
  await Vote.create({ user: other, targetType: "Post", target: published._id, value: 1 });
  const url = api + "/posts/" + published.id;
  const editPost = (data, auth = headers) => fetch(url, {
    method: "PATCH", headers: { ...auth, "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  for (const method of ["PATCH", "DELETE"]) {
    assert.equal((await fetch(url, { method })).status, 401);
    assert.equal((await fetch(url, { method, headers: visitorHeaders })).status, 403);
  }
  for (const data of [{ body: " " }, { body: "x".repeat(40001) }, { body: "x", title: "New title" }]) {
    assert.equal((await editPost(data)).status, 400);
  }
  const updated = await editPost({ body: "  Edited text  " });
  assert.equal(updated.status, 200);
  assert.ok((await updated.json()).editedAt);
  const edited = await Post.findById(published.id);
  assert.equal(edited.body, "Edited text");
  assert.equal(edited.title, "Published");
  assert.equal(edited.image, "photo");
  assert.equal(edited.summary, "");
  assert.equal(edited.translation, "");
  assert.equal(await remove("/posts/" + published.id), 204);
  assert.equal(await remove("/posts/" + published.id), 404);
  assert.equal((await editPost({ body: "Restore" })).status, 404);
  assert.equal((await fetch(url)).status, 404);
  assert.ok(!(await get("/posts")).some(item => item._id === published.id));
  assert.equal(await Vote.countDocuments({ target: published._id }), 0);
  assert.equal((await Comment.findById(thread.id)).body, "Keep my reply");
  const deleted = await Post.findById(published.id);
  assert.equal(deleted.author, null);
  assert.equal(deleted.body, "");
  assert.equal(deleted.image, "");

  assert.equal(await remove("/profile"), 204);
  assert.equal((await fetch(api + "/profile", { headers })).status, 404);
  assert.equal((await get("", visitorHeaders)).username, visitor.username);
  assert.equal((await Post.findById(post.id)).author, null);
  assert.equal((await Comment.findById(kept.id)).author, null);
  assert.ok((await Comment.findById(reply.id)).author.equals(other));
});
