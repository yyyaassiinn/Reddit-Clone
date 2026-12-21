const mongoose = require("mongoose");
const Comment = require("../models/Comment");
const Post = require("../models/Post");
const Community = require("../models/Community");

// Only the creator of the comment's community may continue
async function isCommentModerator(req, res, next) {
  try {
    const { commentId } = req.params;
    if (!mongoose.isObjectIdOrHexString(commentId)) {
      return res.status(400).json({ error: "Invalid comment ID" });
    }
    // comment → post → community → creator
    const comment = await Comment.findById(commentId);
    if (!comment) {
      return res.status(404).json({ error: "Comment not found" });
    }
    const post = await Post.findById(comment.post).select("community");
    if (!post) {
      return res.status(404).json({ error: "Post not found" });
    }
    const community = await Community.findById(post.community).select("creator");
    if (!community) {
      return res.status(404).json({ error: "Community not found" });
    }
    if (String(community.creator) !== String(req.user.id)) {
      return res
        .status(403)
        .json({ error: "Only moderators of this community can do that" });
    }
    req.comment = comment;
    next();
  } catch (err) {
    console.error("isCommentModerator error:", err);
    res.status(500).json({ error: "Server error" });
  }
}

module.exports = isCommentModerator;