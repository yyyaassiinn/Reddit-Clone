const mongoose = require("mongoose");
const Post = require("../models/Post");
const Community = require("../models/Community");

async function isModerator(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isObjectIdOrHexString(id)) {
      return res.status(400).json({ error: "Invalid post ID" });
    }
    const post = await Post.findById(id);
    if (!post || post.deletedAt) {
      return res.status(404).json({ error: "Post not found" });
    }
    const community = await Community.findById(post.community).select(
      "creator",
    );
    if (!community) {
      return res.status(404).json({ error: "Community not found" });
    }
    if (String(community.creator) !== String(req.user.id)) {
      return res
        .status(403)
        .json({ error: "Only moderators of this community can do that" });
    }
    req.post = post;
    req.community = community;
    next();
  } catch (err) {
    console.error("isModerator error:", err);
    res.status(500).json({ error: "Server error" });
  }
}

module.exports = isModerator;