const mongoose = require("mongoose");
const Post = require("../models/Post");
const Community = require("../models/Community");
const Membership = require("../models/Membership");

// Comments inherit access from their post. Only trust the stored parent ID.
async function postAccess(req, res, next) {
  const id = res.locals.comment?.post ?? req.params.postId ?? req.params.id;
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ error: "Invalid post id" });
  }

  const query = Post.findById(id);
  if (!req.params.id || req.method === "PUT") query.select("community removed locked deletedAt spam");
  else if (req.method !== "GET") query.select("-image");
  const post = await query;
  if (!post || post.deletedAt) {
    return res.status(404).json({ error: "Post not found" });
  }

  const community = await Community.findById(post.community).select("name type creator");
  if (!community) return res.status(404).json({ error: "Community not found" });
  if (community.type === "private" && !req.user?.id.equals(community.creator)) {
    const member = req.user && await Membership.exists({ community: community._id, user: req.user.id });
    if (!member) return res.status(403).json({ error: "This community is private" });
  }

  req.post = post;
  req.community = community;
  next();
}

module.exports = postAccess;
