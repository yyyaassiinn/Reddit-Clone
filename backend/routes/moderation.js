const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const isMod = require("../middleware/isModerator");
const isCommentMod = require("../middleware/isCommentModerator");

async function updatefields(req, res, changes) {
  //update fields of the post
  try {
    req.post.set(changes);
    const saved = await req.post.save();
    res.json(saved);
  } catch (err) {
    console.error("Moderation update error:", err);
    res.status(500).json({ error: "Server error" });
  }
}

router.patch("/:id/remove", authMiddleware, isMod, (req, res) =>
  updatefields(req, res, { removed: true, approved: false, spam: false }),
);

router.patch("/:id/approve", authMiddleware, isMod, (req, res) =>
  updatefields(req, res, { removed: false, approved: true, spam: false }),
);

router.patch("/:id/spam", authMiddleware, isMod, (req, res) =>
  updatefields(req, res, { removed: true, approved: false, spam: true }),
);

const FLAGS = ["nsfw", "spoiler", "locked", "modLabel"];

router.patch("/:id/flags", authMiddleware, isMod, async (req, res) => {
  const { field } = req.body || {};

  if (!FLAGS.includes(field)) {
    return res
      .status(400)
      .json({ error: `field must be one of: ${FLAGS.join(", ")}` });
  }

  if (field === "modLabel" && String(req.post.author) !== String(req.user.id)) {
    return res
      .status(403)
      .json({ error: "You can only add the mod label to your own posts" });
  }

  return updatefields(req, res, { [field]: !req.post[field] });
});

// Hides a comment. It stays in the database, so its replies keep their place.
router.patch(
  "/comments/:commentId/remove",
  authMiddleware,
  isCommentMod,
  async (req, res) => {
    try {
      req.comment.removed = true;
      await req.comment.save();
      res.json({ _id: req.comment._id, removed: true });
    } catch (err) {
      console.error("Remove comment error:", err);
      res.status(500).json({ error: "Server error" });
    }
  },
);

module.exports = router;
