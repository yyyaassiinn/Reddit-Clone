const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const Comment = require("../models/Comment");
const Post = require("../models/Post");
const Vote = require("../models/Vote");
const withTransaction = require("../utils/withTransaction");
const optionalAuth = require("../middleware/optionalAuth");
const postAccess = require("../middleware/postAccess");
const authMiddleware = require("../middleware/authMiddleware");

async function setCommentVote(userId, commentId, value) {
    const filter = { user: userId, targetType: "Comment", target: commentId };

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

function validateBody(req, res, next) {
    const body = typeof req.body?.body === "string" ? req.body.body.trim() : "";
    if (!body) {
        return res.status(400).json({ error: "Comment can't be empty" });
    }
    const limit = Comment.schema.path("body").options.maxlength;
    if (body.length > limit) {
        return res
            .status(400)
            .json({ error: `Comment cannot exceed ${limit} characters` });
    }
    res.locals.body = body;
    next();
}

router.get("/posts/:postId", optionalAuth, postAccess, async (req, res) => {
    const postId = req.post._id;
    let page = Number.parseInt(req.query.page, 10);
    if (!Number.isInteger(page) || page < 1) page = 1;
    const PAGE_SIZE = 10;
    const skip = (page - 1) * PAGE_SIZE;
    if (req.post.removed)
        return res.status(404).json({ error: "Post not found" });
    try {
        const comments = await Comment.find({ post: postId })
            .populate("author", "username avatar")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(PAGE_SIZE + 1) // Fetch one extra to check if there's a next page
            .lean();

        const hasMore = comments.length > PAGE_SIZE;
        const pageComments = comments.slice(0, PAGE_SIZE);

        const activeUser = req.user;
        const commentIds = pageComments.map((c) => c._id);
        const votes =
            activeUser && commentIds.length
                ? await Vote.find({
                    user: activeUser.id,
                    targetType: "Comment",
                    target: { $in: commentIds },
                })
                    .select("target value")
                    .lean()
                : [];
        const myVotes = new Map(votes.map((v) => [String(v.target), v.value]));

        const isMod = Boolean(activeUser?.id.equals(req.community.creator));

        res.json(
            {
                comments: pageComments.map((comment) => ({
                    ...comment,
                    body: comment.removed ? "" : comment.body, // never send removed text
                    myVote: myVotes.get(String(comment._id)) || 0,
                    canEdit: Boolean(
                        !comment.removed &&
                        activeUser?.canEdit &&
                        activeUser.id.equals(comment.author?._id),
                    ),
                    canRemove: isMod && !comment.removed,
                })),

                nextPage: hasMore ? page + 1 : null,
            });
    } catch (error) {
        res.status(500).json({ error: error.message });;
    }
});

router.post(
    "/posts/:postId",
    authMiddleware,
    validateBody,
    postAccess,
    async (req, res) => {
        const postId = req.post._id;
        const rawParent = req.body?.parent;
        const parentId = rawParent ? String(rawParent) : null;

        if (parentId && !mongoose.isValidObjectId(parentId)) {
            return res.status(400).json({ error: "Invalid parent comment id" });
        }
        try {
            const post = req.post;
            if (post.removed) {
                return res.status(404).json({ error: "Post not found" });
            }
            if (post.locked) {
                return res
                    .status(403)
                    .json({ error: "Comments are locked on this post" });
            }
            if (parentId) {
                const parentComment = await Comment.findOne({
                    _id: parentId,
                    post: postId,
                });
                if (!parentComment) {
                    return res.status(404).json({ error: "Parent comment not found" });
                }
            }

            const comment = await Comment.create({
                post: postId,
                author: req.user.id,
                parent: parentId,
                body: res.locals.body,
            });
            await Post.updateOne({ _id: postId }, { $inc: { commentCount: 1 } });
            await comment.populate("author", "username avatar");
            res
                .status(201)
                .json({ ...comment.toObject(), myVote: 0, canEdit: req.user.canEdit });
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },
);

async function loadComment(req, res, next) {
    const { commentId } = req.params;
    if (!mongoose.isValidObjectId(commentId)) {
        return res.status(400).json({ error: "Invalid comment id" });
    }
    const comment = await Comment.findById(commentId);
    if (!comment) {
        return res.status(404).json({ error: "Comment not found" });
    }
    res.locals.comment = comment;
    next();
}

function ownedComment(req, res, next) {
    if (!req.user.id.equals(res.locals.comment.author)) {
        return res
            .status(403)
            .json({ error: "You can only change your own comments" });
    }
    next();
}

router.put(
    "/:commentId/vote",
    authMiddleware,
    loadComment,
    postAccess,
    async (req, res) => {
        const { commentId } = req.params;
        const vote = req.body ? req.body.vote : undefined;

        if (vote !== 1 && vote !== -1 && vote !== 0) {
            return res.status(400).json({ error: "vote must be 1, -1 or 0" });
        }

        try {
            const oldVote = await setCommentVote(req.user.id, commentId, vote);
            const delta = vote - oldVote;

            let score;
            if (delta !== 0) {
                const updated = await Comment.findByIdAndUpdate(
                    commentId,
                    { $inc: { score: delta } },
                    { returnDocument: "after", projection: { score: 1 } },
                ).lean();
                score = updated ? updated.score : 0;
            } else {
                const current = await Comment.findById(commentId)
                    .select("score")
                    .lean();
                score = current ? current.score : 0;
            }

            res.json({ commentId, vote, score });
        } catch (error) {
            console.error(`PUT /api/comments/${commentId}/vote failed:`, error);
            res.status(500).json({ error: "Could not save your vote" });
        }
    },
);

router.patch(
    "/:commentId",
    authMiddleware,
    validateBody,
    loadComment,
    postAccess,
    ownedComment,
    async (req, res) => {
        if (Object.keys(req.body).some((key) => key !== "body")) {
            return res.status(400).json({ error: "Only comment text can be edited" });
        }
        const { comment } = res.locals;
        if (comment.removed) {
            return res
                .status(403)
                .json({ error: "Removed comments cannot be edited" });
        }
        if (comment.body !== res.locals.body) {
            comment.body = res.locals.body;
            comment.editedAt = new Date();
            await comment.save();
        }
        res.json({
            _id: comment._id,
            body: comment.body,
            editedAt: comment.editedAt,
        });
    },
);

router.delete(
    "/:commentId",
    authMiddleware,
    loadComment,
    postAccess,
    ownedComment,
    async (req, res) => {
        const deleted = await withTransaction(async (session) => {
            const comment = await Comment.findOneAndDelete(
                { _id: req.params.commentId, author: req.user.id },
                { session },
            );
            if (!comment) return false;

            // Keep replies in the thread, one level closer to the root.
            await Comment.updateMany(
                { parent: comment._id },
                { parent: comment.parent },
                { session },
            );
            await Vote.deleteMany(
                { targetType: "Comment", target: comment._id },
                { session },
            );
            await Post.updateOne(
                { _id: comment.post, commentCount: { $gt: 0 } },
                { $inc: { commentCount: -1 } },
                { session },
            );
            return true;
        });
        if (!deleted) return res.status(404).json({ error: "Comment not found" });
        res.sendStatus(204);
    },
);

router.use((err, req, res, next) => {
    console.error(err);
    res.status(500).json({ error: "Could not process comment request" });
});

module.exports = router;
