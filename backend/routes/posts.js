const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const Post = require("../models/Post");
const Community = require("../models/Community");
const fakeAuth = require("../middleware/fakeAuth");
const Membership = require("../models/Membership");
const Vote = require("../models/Vote");
const { POINTS, bumpAffinity } = require("../utils/affinity");

const VOTE_AFFINITY = {
  "0:1": POINTS.UPVOTE,
  "1:0": POINTS.REMOVE_UPVOTE,
  "0:-1": POINTS.DOWNVOTE,
  "-1:0": POINTS.REMOVE_DOWNVOTE,
  "-1:1": POINTS.SWITCH_TO_UP,
  "1:-1": POINTS.SWITCH_TO_DOWN,
};

async function setPostVote(userId, postId, value) {
  const filter = { user: userId, targetType: "Post", target: postId };

  if (value === 0) {
    const old = await Vote.findOneAndDelete(filter).lean();
    return old ? old.value : 0;
  }

  const update = { $set: { value } };
  try {
    const old = await Vote.findOneAndUpdate(filter, update, {
      upsert: true,
      returnDocument: "before",
      runValidators: true,
    }).lean();
    return old ? old.value : 0;
  } catch (err) {
    if (err.code !== 11000) throw err;
    const old = await Vote.findOneAndUpdate(filter, update, {
      returnDocument: "before",
    }).lean();
    return old ? old.value : 0;
  }
}

router.post("/", fakeAuth, async (req, res) => {
  const { title, body, community, spoiler, nsfw, brandAffiliate } = req.body;

  if (typeof title !== "string" || !title.trim()) {
    return res.status(400).json({ error: "Title is required" });
  }
  if (!mongoose.isValidObjectId(community)) {
    return res.status(400).json({ error: "Invalid community" });
  }
  try {
    const exists = await Community.findById(community);
    if (!exists) {
      return res.status(404).json({ error: "Community not found" });
    }
    if (exists.type === "restricted" || exists.type === "private") {
      const isMember = await Membership.exists({
        user: req.user.id,
        community,
      });
      if (!isMember) {
        return res
          .status(403)
          .json({ error: "You must be a member to post in this community" });
      }
    }
    const post = new Post({
      title,
      body,
      author: req.user.id,
      community,
      spoiler: Boolean(spoiler),
      nsfw: Boolean(nsfw) || Boolean(exists.mature),
      brandAffiliate: Boolean(brandAffiliate),
    });

    await post.save();
    res.status(201).json(post);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

router.put("/:id/vote", fakeAuth, async (req, res) => {
  const { id } = req.params;
  const vote = req.body ? req.body.vote : undefined;

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ error: "Invalid post id" });
  }
  if (vote !== 1 && vote !== -1 && vote !== 0) {
    return res.status(400).json({ error: "vote must be 1, -1 or 0" });
  }

  try {
    const post = await Post.findById(id).select("community removed spam").lean();
    if (!post || post.removed || post.spam) {
      return res.status(404).json({ error: "Post not found" });
    }

    const oldVote = await setPostVote(req.user.id, post._id, vote);
    const delta = vote - oldVote; // -2 .. 2

    let score;
    if (delta !== 0) {
      const updated = await Post.findByIdAndUpdate(
        id,
        { $inc: { score: delta } },
        { returnDocument: "after", projection: { score: 1 } },
      ).lean();
      score = updated ? updated.score : 0;

      bumpAffinity(req.user.id, post.community, VOTE_AFFINITY[`${oldVote}:${vote}`]);
    } else {
      const current = await Post.findById(id).select("score").lean();
      score = current ? current.score : 0;
    }

    res.json({ postId: id, vote, score });
  } catch (error) {
    console.error(`PUT /api/posts/${id}/vote failed:`, error);
    res.status(500).json({ error: "Could not save your vote" });
  }
});

module.exports = router;
