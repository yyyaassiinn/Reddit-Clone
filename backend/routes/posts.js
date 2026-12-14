const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const Post = require("../models/Post");
const Community = require("../models/Community");
const fakeAuth = require("../middleware/fakeAuth");
const Membership = require("../models/Membership");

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

module.exports = router;
