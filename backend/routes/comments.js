const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const Comment = require("../models/Comment");
const Post = require("../models/Post");
const Vote = require("../models/Vote");
const withTransaction = require("../utils/withTransaction");
const fakeAuth = require("../middleware/fakeAuth");
const authMiddleware = require("../middleware/authMiddleware");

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

router.post("/posts/:postId", authMiddleware, validateBody, async (req, res) => {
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

async function ownedComment(req, res, next) {
    const { commentId } = req.params;
    if (!req.user.canEdit) {
        return res.status(403).json({ error: "Comment changes require a local test database" });
    }
    if (!mongoose.isValidObjectId(commentId)) {
        return res.status(400).json({ error: "Invalid comment id" });
    }
    const comment = await Comment.findById(commentId);
    if (!comment) {
        return res.status(404).json({ error: "Comment not found" });
    }
    if (!req.user.id.equals(comment.author)) {
        return res.status(403).json({ error: "You can only change your own comments" });
    }
    res.locals.comment = comment;
    next();
}

router.patch("/:commentId", authMiddleware, validateBody, ownedComment, async (req, res) => {
    if (Object.keys(req.body).some(key => key !== "body")) {
        return res.status(400).json({ error: "Only comment text can be edited" });
    }
    const { comment } = res.locals;
    if (comment.body !== res.locals.body) {
        comment.body = res.locals.body;
        comment.editedAt = new Date();
        await comment.save();
    }
    res.json({ _id: comment._id, body: comment.body, editedAt: comment.editedAt });
});

router.delete("/:commentId", authMiddleware, ownedComment, async (req, res) => {
    const deleted = await withTransaction(async (session) => {
        const comment = await Comment.findOneAndDelete(
            { _id: req.params.commentId, author: req.user.id }, { session }
        );
        if (!comment) return false;

        // Keep replies in the thread, one level closer to the root.
        await Comment.updateMany({ parent: comment._id }, { parent: comment.parent }, { session });
        await Vote.deleteMany({ targetType: "Comment", target: comment._id }, { session });
        await Post.updateOne(
            { _id: comment.post, commentCount: { $gt: 0 } },
            { $inc: { commentCount: -1 } }, { session }
        );
        return true;
    });
    if (!deleted) return res.status(404).json({ error: "Comment not found" });
    res.sendStatus(204);
});

router.use((err, req, res, next) => {
    console.error(err);
    res.status(500).json({ error: "Could not process comment request" });
});

module.exports = router;
