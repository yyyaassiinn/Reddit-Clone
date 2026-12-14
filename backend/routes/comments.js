const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const Comment = require("../models/Comment");
const Post = require("../models/Post");
const fakeAuth = require("../middleware/fakeAuth");


router.get("/posts/:postId", async (req, res) => {

    const postId = req.params.postId;
    if (!mongoose.isValidObjectId(postId)) {
        return res.status(400).json({ error: "Invalid post id" });
    }
    try {
        const post = await Post.findById(postId);
        if (!post || post.removed) {
            return res.status(404).json({ error: "Post not found" });
        }
        const comments = await Comment.find({ post: postId }).populate("author", "username avatar").sort({ createdAt: -1 });
        res.json(comments);
    } catch (error) {
        res.status(500).json({ error: error.message })
    }
});

router.post("/posts/:postId", fakeAuth, async (req, res) => {
    const postId = req.params.postId;
    const { body } = req.body;
    if (!mongoose.isValidObjectId(postId)) {
        return res.status(400).json({ error: "Invalid post id" });
    }
    if (typeof body !== "string" || !body.trim()) {
        return res.status(400).json({ error: "Comment can't be empty" });
    }
    try {
        const post = await Post.findById(postId);
        if (!post || post.removed) {
            return res.status(404).json({ error: "Post not found" });
        }
        if (post.locked) {
            return res.status(403).json({ error: "Comments are locked on this post" });
        }

        const new_comment = await Comment.create({ post: postId, author: req.user.id, body: body.trim() });
        await Post.updateOne({ _id: postId }, { $inc: { commentCount: 1 } });
        res.status(201).json(new_comment);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});
/*
router.delete("/", async (req, res) => {
    const postId = req.params.postId;
    if (!mongoose.isValidObjectId(postId)) {
        return res.status(400).json({ error: "Invalid post id" });
    }
    try {
        const post = await Post.findById(postId);
        if (!post || post.removed) {
            return res.status(404).json({ error: "Post not found" });
        }

        await Comment.deleteOne({ post: postId, author: req.user.id });
        res.status(200).json({ message: "Comment deleted successfully" });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});
*/

module.exports = router;