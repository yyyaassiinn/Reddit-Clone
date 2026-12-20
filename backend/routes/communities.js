const express = require("express");
const Post = require("../models/Post");
const Community = require("../models/Community");
const Membership = require("../models/Membership");
const authMiddleware = require("../middleware/authMiddleware");
const optionalAuth = require("../middleware/optionalAuth");

const router = express.Router();

// Every new community starts with these rules
const DEFAULT_RULES = [
  { title: "Respect others and be civil", description: "No insults or harassment." },
  { title: "No spam", description: "No self-promotion without permission." },
];

// POST /api/communities → create a new community
router.post("/", authMiddleware, async (req, res) => {
  // Take only the fields the user is allowed to choose
  const { name, description, topic, type, mature } = req.body ?? {};

  let community;
  try {
    community = await Community.create({
      name,
      description,
      topic,
      type,
      mature,
      creator: req.user.id, 
      memberCount: 1, 
      rules: DEFAULT_RULES,
    });

    // The creator joins as moderator
    await Membership.create({
      user: req.user.id,
      community: community._id,
      role: "moderator",
    });

    return res.status(201).json(community);
  } catch (err) {
    // The community was saved but the membership failed: undo it
    if (community) {
      await Community.deleteOne({ _id: community._id });
    }

    // Name already taken (unique index on nameLower)
    if (err.code === 11000) {
      return res.status(409).json({ error: `r/${name} is already taken` });
    }

    // A schema rule was broken: send the first message
    if (err.name === "ValidationError") {
      const firstError = Object.values(err.errors)[0];
      return res.status(400).json({ error: firstError.message });
    }

    console.error(err);
    return res.status(500).json({ error: "Could not create community" });
  }
});

// GET /api/communities → communities the user can post in (public + the ones they joined)
router.get("/", optionalAuth, async (req, res) => {
  try {
    const memberships = req.user ? await Membership.find({ user: req.user.id }) : [];
    const joinedIds = memberships.map((m) => m.community);
    const communities = await Community.find({
      $or: [
        { type: "public" },
        { type: { $exists: false } }, // old communities saved before "type" existed
        { _id: { $in: joinedIds } },
      ],
    })
      .select("name memberCount")
      .sort({ nameLower: 1 });
    return res.json(communities);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Could not load communities" });
  }
});

// GET /api/communities/joined → the communities the current user joined (for the sidebar)
// Must stay ABOVE "/:name", or "joined" would be treated as a community name
router.get("/joined", authMiddleware, async (req, res) => {
  try {
    const memberships = await Membership.find({ user: req.user.id });
    const joinedIds = memberships.map((m) => m.community);

    const communities = await Community.find({ _id: { $in: joinedIds } })
      .select("name type")
      .sort({ nameLower: 1 });

    return res.json(communities);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Could not load your communities" });
  }
});

// POST /api/communities/:name/join → join a community
router.post("/:name/join", authMiddleware, async (req, res) => {
  try {
    const community = await Community.findOne({ nameLower: req.params.name.toLowerCase() });
    if (!community) {
      return res.status(404).json({ error: `r/${req.params.name} doesn't exist` });
    }

    // Only public communities can be joined directly
    if (community.type && community.type !== "public") {
      return res.status(403).json({ error: `r/${community.name} needs approval from the moderators to join` });
    }

    // The unique index { user, community } stops joining twice (error 11000)
    await Membership.create({ user: req.user.id, community: community._id, role: "member" });

    // Add 1 to memberCount, and get the updated community back
    const updated = await Community.findByIdAndUpdate(
      community._id,
      { $inc: { memberCount: 1 } },
      { returnDocument: "after" }
    );

    return res.json({ isJoined: true, memberCount: updated.memberCount });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: "You are already a member" });
    }
    console.error(err);
    return res.status(500).json({ error: "Could not join community" });
  }
});

// DELETE /api/communities/:name/join → leave a community
router.delete("/:name/join", authMiddleware, async (req, res) => {
  try {
    const community = await Community.findOne({ nameLower: req.params.name.toLowerCase() });
    if (!community) {
      return res.status(404).json({ error: `r/${req.params.name} doesn't exist` });
    }

    // The creator is the moderator, so they can't leave
    if (String(community.creator) === String(req.user.id)) {
      return res.status(400).json({ error: "The creator can't leave the community" });
    }

    // Delete the membership; null means there was none
    const deleted = await Membership.findOneAndDelete({ user: req.user.id, community: community._id });
    if (!deleted) {
      return res.status(409).json({ error: "You are not a member" });
    }

    // Subtract 1 from memberCount
    const updated = await Community.findByIdAndUpdate(
      community._id,
      { $inc: { memberCount: -1 } },
      { returnDocument: "after" }
    );

    return res.json({ isJoined: false, memberCount: updated.memberCount });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Could not leave community" });
  }
});

// GET /api/communities/:name/posts → the community's posts, newest first
// Moderators (the creator) also get removed posts; everyone else doesn't.
router.get("/:name/posts", optionalAuth, async (req, res) => {
  try {
    const community = await Community.findOne({ nameLower: req.params.name.toLowerCase() });
    if (!community) {
      return res.status(404).json({ error: `r/${req.params.name} doesn't exist` });
    }

    const isModerator = Boolean(req.user) && String(community.creator) === String(req.user.id);
    const membership = req.user
      ? await Membership.findOne({ user: req.user.id, community: community._id })
      : null;
    const isJoined = Boolean(membership);

    // Same rule as GET /:name
    if (community.type === "private" && !isJoined && !isModerator) {
      return res.status(403).json({ error: `r/${community.name} is a private community` });
    }

    const filter = { community: community._id, deletedAt: null };
    if (!isModerator) {
      // $ne also matches old posts that don't have the field
      filter.removed = { $ne: true };
    }

    const posts = await Post.find(filter)
      .populate("author", "username")
      .sort({ createdAt: -1 });

    return res.json(posts);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Could not load posts" });
  }
});

// GET /api/communities/:name → everything the community page needs
router.get("/:name", optionalAuth, async (req, res) => {
  try {
    // Find it by the lowercase name, so any capitals in the URL work
    const community = await Community.findOne({ nameLower: req.params.name.toLowerCase() });
    if (!community) {
      return res.status(404).json({ error: `r/${req.params.name} doesn't exist` });
    }

    // Is the current user a member? The moderator (the creator)?
    const membership = req.user
      ? await Membership.findOne({ user: req.user.id, community: community._id })
      : null;
    const isJoined = Boolean(membership);
    const isModerator = Boolean(req.user) && String(community.creator) === String(req.user.id);

    // Private communities are only visible to members and moderators
    if (community.type === "private" && !isJoined && !isModerator) {
      return res.status(403).json({ error: `r/${community.name} is a private community` });
    }

    // Moderators' usernames: find moderator memberships, swap each user id for the username
    const modMemberships = await Membership.find({ community: community._id, role: "moderator" })
      .populate("user", "username");
    const moderators = modMemberships
      .filter((m) => m.user) // skip memberships whose user no longer exists
      .map((m) => m.user.username);

    return res.json({ ...community.toObject(), moderators, isJoined, isModerator });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Could not load community" });
  }
});

module.exports = router;