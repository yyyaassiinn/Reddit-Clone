const express = require("express");
const User = require("../models/User");
const Post = require("../models/Post");
const Comment = require("../models/Comment");
const Vote = require("../models/Vote");
const authMiddleware = require("../middleware/authMiddleware");
const deleteAccount = require("../services/deleteAccount");

const router = express.Router();

// Profile activity excludes removed posts, spam and private communities.
const visiblePost = { removed: { $ne: true }, spam: { $ne: true } };
const community = {
  path: "community",
  select: "name",
  match: { type: { $ne: "private" } },
};

async function getPosts(author, fields) {
  const posts = await Post.find({ author, ...visiblePost })
    .select(fields)
    .populate(community)
    .sort({ createdAt: -1 })
    .lean();

  return posts.filter((post) => post.community);
}

async function getComments(author, fields) {
  const comments = await Comment.find({ author, removed: { $ne: true } })
    .select(fields)
    .populate({
      path: "post",
      select: "title community",
      match: visiblePost,
      populate: community,
    })
    .sort({ createdAt: -1 })
    .lean();

  return comments.filter((comment) => comment.post?.community);
}

router.use(authMiddleware, async (req, res, next) => {
  const { username } = req.query;
  if (username !== undefined && (typeof username !== "string" || !username.trim())) {
    return res.status(400).json({ error: "Invalid username" });
  }

  // Only reads can select a profile by name. Writes always use the signed-in user.
  if (username !== undefined && req.method !== "GET") {
    return res.status(403).json({ error: "You can only change your own profile" });
  }
  const filter = username ? { username } : { _id: req.user.id };
  const user = await User.findOne(filter).select("username bio avatar createdAt displayName bannerUrl");

  if (!user) {
    return res.status(404).json({ error: "Profile not found" });
  }

  res.locals.profile = user;
  res.locals.isOwner = user._id.equals(req.user.id);
  next();
});

async function sendProfile(req, res) {
  const user = res.locals.profile;
  const [posts, comments] = await Promise.all([
    getPosts(user._id, "score community"),
    getComments(user._id, "score post"),
  ]);

  const activity = [...posts, ...comments];
  const communities = new Set([
    ...posts.map((post) => post.community._id.toString()),
    ...comments.map((comment) => comment.post.community._id.toString()),
  ]);

  res.json({
    username: user.username,
    canEdit: res.locals.isOwner,
    displayName: user.displayName || user.username,
    bio: user.bio ?? "",
    avatarUrl: user.avatar ?? "",
    bannerUrl: user.bannerUrl ?? "",
    createdAt: user.createdAt ?? null,
    karma: activity.reduce((total, item) => total + (item.score ?? 0), 0),
    contributions: activity.length,
    activeIn: communities.size,
  });
}

router.get("/", sendProfile);

const editableFields = ["displayName", "bio", "avatarUrl", "bannerUrl"];

function isImageSource(value) {
  if (!value || /^\/(?!\/)/.test(value)) return true;
  if (/^https?:\/\//i.test(value)) return URL.canParse(value);
  return /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value);
}

router.patch("/", express.json({ limit: "5mb" }), async (req, res) => {
  const fields = Object.entries(req.body ?? {});
  if (!fields.length) {
    return res.status(400).json({ error: "Provide at least one profile field" });
  }

  const user = res.locals.profile;
  for (const [key, value] of fields) {
    if (!editableFields.includes(key) || typeof value !== "string") {
      return res.status(400).json({ error: "Invalid profile field or value" });
    }
    const text = value.trim();
    if ((key === "avatarUrl" || key === "bannerUrl") && !isImageSource(text)) {
      return res.status(400).json({ error: "Invalid profile image source" });
    }
    user.set(key === "avatarUrl" ? "avatar" : key, text);
  }

  await user.save();
  return sendProfile(req, res);
});

router.delete("/", async (req, res) => {
  const deleted = await deleteAccount(req.user.id);
  if (!deleted) return res.status(404).json({ error: "Profile not found" });
  res.sendStatus(204);
});

async function withViewerVotes(items, targetType, viewerId) {
  if (!items.length) return [];
  const votes = await Vote.find({
    user: viewerId, targetType, target: { $in: items.map(item => item._id) },
  }).select("target value").lean();
  const byTarget = new Map(votes.map(vote => [String(vote.target), vote.value]));
  return items.map(item => ({ ...item, myVote: byTarget.get(String(item._id)) ?? 0 }));
}

router.get("/posts", async (req, res) => {
  const { _id, username } = res.locals.profile;
  const posts = await getPosts(_id, "title body community score commentCount createdAt editedAt image spoiler nsfw");
  const results = await withViewerVotes(posts, "Post", req.user.id);
  res.json(results.map(post => ({ ...post, author: { _id, username } })));
});

router.get("/comments", async (req, res) => {
  const { _id, username, avatar } = res.locals.profile;
  const comments = await getComments(_id, "body post score createdAt editedAt");
  const results = await withViewerVotes(comments, "Comment", req.user.id);
  res.json(results.map(comment => ({
    ...comment,
    author: { username, avatar },
    canEdit: res.locals.isOwner,
  })));
});

router.use((err, req, res, next) => {
  if (err.name === "ValidationError") {
    return res.status(400).json({ error: Object.values(err.errors)[0].message });
  }
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Invalid JSON" });
  }
  if (err.type === "entity.too.large") {
    return res.status(413).json({ error: "Profile data exceeds 5 MB" });
  }
  console.error(err);
  res.status(500).json({ error: "Could not process profile request" });
});

module.exports = router;
