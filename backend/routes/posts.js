const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const Post = require("../models/Post");
const Community = require("../models/Community");
const optionalAuth = require("../middleware/optionalAuth");
const postAccess = require("../middleware/postAccess");
const authMiddleware = require("../middleware/authMiddleware");
const Membership = require("../models/Membership");
const Vote = require("../models/Vote");
const withTransaction = require("../utils/withTransaction");
const { POINTS, bumpAffinity } = require("../utils/affinity");

const VOTE_AFFINITY = {
  "0:1": POINTS.UPVOTE,
  "1:0": POINTS.REMOVE_UPVOTE,
  "0:-1": POINTS.DOWNVOTE,
  "-1:0": POINTS.REMOVE_DOWNVOTE,
  "-1:1": POINTS.SWITCH_TO_UP,
  "1:-1": POINTS.SWITCH_TO_DOWN,
};

const IMAGE_DATA_URL =
  /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/;
const MAX_IMAGE_LENGTH = 1_500_000; // about 1 MB of photo
const CAN_POST_RESTRICTED = ["approved", "moderator", "admin"];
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

router.post("/", authMiddleware, async (req, res) => {
  const {
    title,
    body,
    community,
    spoiler,
    nsfw,
    brandAffiliate,
    image = "",
  } = req.body || {};

  if (typeof title !== "string" || !title.trim()) {
    return res.status(400).json({ error: "Title is required" });
  }
  if (typeof image !== "string") {
    return res.status(400).json({ error: "Invalid image" });
  }
  if (image && !IMAGE_DATA_URL.test(image)) {
    return res.status(400).json({ error: "Image must be a JPG, PNG or WebP" });
  }
  if (image.length > MAX_IMAGE_LENGTH) {
    return res.status(400).json({ error: "Image is too large" });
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
      const membership = await Membership.findOne({
        user: req.user.id,
        community,
      });
      if (!membership) {
        return res
          .status(403)
          .json({ error: "You must be a member to post in this community" });
      }
      if (
        exists.type === "restricted" &&
        !CAN_POST_RESTRICTED.includes(membership.role)
      ) {
        return res
          .status(403)
          .json({ error: "Only approved users can post in this community" });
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
      image,
    });

    await post.save();
    res.status(201).json(post);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

function ownedPost(req, res, next) {
  if (!req.user.id.equals(req.post.author)) {
    return res
      .status(403)
      .json({ error: "You can only change your own posts" });
  }
  next();
}

router.patch(
  "/:id",
  authMiddleware,
  postAccess,
  ownedPost,
  async (req, res) => {
    const post = req.post;
    if (post.removed || post.spam) {
      return res.status(403).json({ error: "Removed posts cannot be edited" });
    }
    if (
      typeof req.body?.body !== "string" ||
      Object.keys(req.body).length !== 1
    ) {
      return res
        .status(400)
        .json({ error: "Only the post text can be edited" });
    }
    const body = req.body.body.trim();
    const limit = Post.schema.path("body").options.maxlength;
    if (!body || body.length > limit) {
      return res
        .status(400)
        .json({ error: `Post text must be 1 to ${limit} characters` });
    }
    if (body === post.body) return res.json({ body, editedAt: post.editedAt });

    const updated = await Post.findOneAndUpdate(
      {
        _id: post._id,
        author: req.user.id,
        removed: { $ne: true },
        spam: { $ne: true },
      },
      { body, editedAt: new Date(), summary: "", translation: "" },
      { returnDocument: "after", projection: { body: 1, editedAt: 1 } },
    );
    if (!updated) return res.status(404).json({ error: "Post not found" });
    res.json(updated);
  },
);

router.delete(
  "/:id",
  authMiddleware,
  postAccess,
  ownedPost,
  async (req, res) => {
    // Keep the post ID for existing comment threads. Moderators cannot restore deleted content.
    const deleted = await withTransaction(async (session) => {
      const result = await Post.updateOne(
        { _id: req.post._id, author: req.user.id, deletedAt: null },
        {
          author: null,
          title: "[deleted]",
          body: "",
          image: "",
          summary: "",
          translation: "",
          removed: true,
          locked: true,
          approved: false,
          score: 0,
          deletedAt: new Date(),
        },
        { session },
      );
      if (!result.matchedCount) return false;
      await Vote.deleteMany(
        { targetType: "Post", target: req.post._id },
        { session },
      );
      return true;
    });
    if (!deleted) return res.status(404).json({ error: "Post not found" });
    res.sendStatus(204);
  },
);

router.put("/:id/vote", authMiddleware, postAccess, async (req, res) => {
  const { id } = req.params;
  const vote = req.body ? req.body.vote : undefined;

  if (vote !== 1 && vote !== -1 && vote !== 0) {
    return res.status(400).json({ error: "vote must be 1, -1 or 0" });
  }

  try {
    const post = req.post;
    if (post.removed || post.spam) {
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

      bumpAffinity(
        req.user.id,
        post.community,
        VOTE_AFFINITY[`${oldVote}:${vote}`],
      );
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

// AI buttons: ✨ Summarize and 🌐 Translate (to English).

const MIN_SUMMARY_LENGTH = 300;
const AI_ERROR = "Couldn't reach the AI right now, try again later";

async function askGemini(prompt, image = "") {
  if (!process.env.GEMINI_API_KEY || !process.env.GEMINI_MODEL) {
    console.error(
      "GEMINI_API_KEY or GEMINI_MODEL is missing from backend/.env",
    );
    return null;
  }

  // The text, plus the photo if there is one.
  // A data URL looks like "data:image/jpeg;base64,AAAA...": Gemini wants the type and the AAAA part separately.
  const parts = [{ text: prompt }];
  const match = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(image);
  if (match) {
    parts.unshift({ inline_data: { mime_type: match[1], data: match[2] } });
  }
  // 1. Which model to use, from .env
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${process.env.GEMINI_MODEL}:generateContent`;

  let response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": process.env.GEMINI_API_KEY,
      },
      body: JSON.stringify({
                contents: [{ parts }],
        generationConfig: {
          thinkingConfig: { thinkingLevel: "LOW" },
        },
      }),
      signal: AbortSignal.timeout(30000), // give up after 30 seconds
    });
  } catch (error) {
    console.error("Gemini request failed:", error.message);
    return null;
  }

  if (!response.ok) {
    console.error("Gemini error", response.status, await response.text());
    return null;
  }

  const data = await response.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;

  // 6. Send back the clean text, or null if there wasn't any
  return typeof text === "string" && text.trim() ? text.trim() : null;
}

// A slow AI response must not restore text from a deleted or earlier version.
async function saveGeneratedText(post, fields, res) {
  const result = await Post.updateOne(
    { _id: post._id, body: post.body, removed: { $ne: true }, deletedAt: null },
    fields,
  );
  if (!result.matchedCount) {
    return res
      .status(409)
      .json({ error: "The post changed. Refresh and try again." });
  }
  res.json(fields);
}

router.post("/:id/summarize", optionalAuth, postAccess, async (req, res) => {
  try {
    const post = req.post;
    if (post.removed) {
      return res.status(400).json({ error: "Post has been removed" });
    }
    if (post.summary && post.summary.trim().length > 0) {
      return res.json({ summary: post.summary });
    }
    // postAccess leaves the image out, so load it here
    const { image = "" } =
      (await Post.findById(post._id).select("image").lean()) || {};

    const longEnough = (post.body || "").trim().length >= MIN_SUMMARY_LENGTH;
    if (!longEnough && !image) {
      return res.status(400).json({ error: "Post is too short to summarize" });
    }

    const prompt =
      "Summarize this Reddit post in 2-3 plain sentences. " +
      "Only use what the post says" +
      (image ? " and what the attached image shows" : "") +
      ". No title, no bullet points.\n\n" +
      `Title: ${post.title}\n\n${post.body || ""}`;

    const summary = await askGemini(prompt, image);
    if (!summary) {
      return res.status(502).json({ error: AI_ERROR });
    }

    await saveGeneratedText(post, { summary }, res);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/:id/translate", optionalAuth, postAccess, async (req, res) => {
  try {
    const post = req.post;
    if (post.removed) {
      return res.status(400).json({ error: "Post has been removed" });
    }
    if (post.translation && post.translation.trim().length > 0) {
      return res.json({ translation: post.translation });
    }

    const prompt =
      "Translate this Reddit post into English. Keep the meaning and tone, " +
      "and keep the 'Title:' line at the top. Reply with only the translation.\n" +
      "If the post is already in English, reply with only the word ALREADY_ENGLISH.\n\n" +
      `Title: ${post.title}\n\n${post.body || ""}`;

    const translation = await askGemini(prompt);
    if (!translation) {
      return res.status(502).json({ error: AI_ERROR });
    }
    if (translation.includes("ALREADY_ENGLISH")) {
      return res.status(400).json({ error: "This post is already in English" });
    }

    await saveGeneratedText(post, { translation }, res);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
router.get("/:id", optionalAuth, postAccess, async (req, res) => {
  try {
    const post = req.post;
    if (post.removed) {
      return res.status(404).json({ error: "Post not found" });
    }

    await post.populate("author", "username avatar");
    const { _id, name } = req.community;
    const vote =
      req.user &&
      (await Vote.findOne({
        user: req.user.id,
        targetType: "Post",
        target: post._id,
      })
        .select("value")
        .lean());
    res.json({
      ...post.toObject(),
      community: { _id, name },
      myVote: vote?.value ?? 0,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
