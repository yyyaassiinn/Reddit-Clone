const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Post = require('../models/Post');
const Community = require('../models/Community');
const fakeAuth = require('../middleware/fakeauth');

router.post('/', fakeAuth, async (req, res) => {
  // your code here
  req.body.author = req.user.id; 
  const { title, body, community, spoiler, nsfw } = req.body;

if (!mongoose.isValidObjectId(community)) {
  return res.status(400).json({ error: 'Invalid community' });
}
const exists = await Community.findById(community);
if (!exists) {
  return res.status(404).json({ error: 'Community not found' });
}
  try {
    const post = new Post({
      title,
      body,
      author: req.body.author,
      community,
      spoiler,
      nsfw,
    });

    await post.save();
    res.status(201).json(post);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

module.exports = router;