const express = require("express");
const User = require("../models/User");
const Post = require("../models/Post");
const Comment = require("../models/Comment");
const Vote = require("../models/Vote");
const fakeAuth = require("../middleware/fakeAuth");
const deleteAccount = require("../services/deleteAccount");

const router = express.Router();

// Until real authentication is connected, only show publicly readable activity.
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
  const comments = await Comment.find({ author })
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

router.use(fakeAuth, async (req, res, next) => {
  const user = await User.findById(req.user.id)
    .select("username bio avatar createdAt displayName bannerUrl");

  if (!user) {
    return res.status(404).json({ error: "Profile not found" });
  }

  res.locals.profile = user;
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
    canEdit: req.user.canEdit,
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
  // fakeAuth always selects the same user. Keep edits local until real login is connected.
  if (!req.user.canEdit) {
    return res.status(403).json({ error: "Profile edits require a local test database" });
  }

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
  if (!req.user.canEdit) {
    return res.status(403).json({ error: "Account deletion requires a local test database" });
  }
  const deleted = await deleteAccount(req.user.id);
  if (!deleted) return res.status(404).json({ error: "Profile not found" });
  res.sendStatus(204);
});

router.get("/posts", async (req, res) => {
  const posts = await getPosts(req.user.id, "title body community score commentCount createdAt");
  res.json(posts.map(post => ({ ...post, author: { username: res.locals.profile.username } })));
});

router.get("/comments", async (req, res) => {
  const { username, avatar } = res.locals.profile;
  const comments = await getComments(req.user.id, "body post score createdAt editedAt");
  const commentIds = comments.map((c) => c._id);
  const votes = commentIds.length
    ? await Vote.find({ user: req.user.id, targetType: "Comment", target: { $in: commentIds } })
      .select("target value")
      .lean()
    : [];
  const myVotes = new Map(votes.map((v) => [String(v.target), v.value]));

  res.json(comments.map(comment => ({
    ...comment,
    author: { username, avatar },
    myVote: myVotes.get(String(comment._id)) || 0,
    canEdit: req.user.canEdit,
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
