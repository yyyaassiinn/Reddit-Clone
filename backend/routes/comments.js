const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const Comment = require("../models/Comment");
const Post = require("../models/Post");
const fakeAuth = require("../middleware/fakeAuth");

function validateBody(req, res, next) {
    const body = typeof req.body?.body === "string" ? req.body.body.trim() : "";
    if (!body) {
        return res.status(400).json({ error: "Comment can't be empty" });
    }
    const limit = Comment.schema.path("body").options.maxlength;
    if (body.length > limit) {
        return res.status(400).json({ error: `Comment cannot exceed ${limit} characters` });
    }
    res.locals.body = body;
    next();
}

router.get("/posts/:postId", fakeAuth, async (req, res) => {

    const postId = req.params.postId;
    if (!mongoose.isValidObjectId(postId)) {
        return res.status(400).json({ error: "Invalid post id" });
    }
    try {
        const post = await Post.findById(postId);
        if (!post || post.removed) {
            return res.status(404).json({ error: "Post not found" });
        }
        const comments = await Comment.find({ post: postId })
            .populate("author", "username avatar")
            .sort({ createdAt: -1 })
            .lean();
        res.json(comments.map(comment => ({
            ...comment,
            canEdit: req.user.canEdit && req.user.id.equals(comment.author?._id),
        })));
    } catch (error) {
        res.status(500).json({ error: error.message })
    }
});

router.post("/posts/:postId", fakeAuth, validateBody, async (req, res) => {
    const postId = req.params.postId;
    if (!mongoose.isValidObjectId(postId)) {
        return res.status(400).json({ error: "Invalid post id" });
    }
    try {
        const post = await Post.findById(postId);
        if (!post || post.removed) {
            return res.status(404).json({ error: "Post not found" });
        }
        if (post.locked) {
            return res.status(403).json({ error: "Comments are locked on this post" });
        }

        const comment = await Comment.create({ post: postId, author: req.user.id, body: res.locals.body });
        await Post.updateOne({ _id: postId }, { $inc: { commentCount: 1 } });
        await comment.populate("author", "username avatar");
        res.status(201).json({ ...comment.toObject(), canEdit: req.user.canEdit });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.patch("/:commentId", fakeAuth, validateBody, async (req, res) => {
    const { commentId } = req.params;
    if (!req.user.canEdit) {
        return res.status(403).json({ error: "Comment edits require a local test database" });
    }
    if (!mongoose.isValidObjectId(commentId)) {
        return res.status(400).json({ error: "Invalid comment id" });
    }

    if (Object.keys(req.body).some(key => key !== "body")) {
        return res.status(400).json({ error: "Only comment text can be edited" });
    }

    try {
        const comment = await Comment.findById(commentId);
        if (!comment) {
            return res.status(404).json({ error: "Comment not found" });
        }
        if (!comment.author.equals(req.user.id)) {
            return res.status(403).json({ error: "You can only edit your own comments" });
        }
        if (comment.body !== res.locals.body) {
            comment.body = res.locals.body;
            comment.editedAt = new Date();
            await comment.save();
        }
        res.json({ _id: comment._id, body: comment.body, editedAt: comment.editedAt });
    } catch (error) {
        res.status(500).json({ error: "Could not edit comment" });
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