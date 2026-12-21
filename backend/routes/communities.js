const express = require("express");
const Post = require("../models/Post");
const Community = require("../models/Community");
const Membership = require("../models/Membership");
const JoinRequest = require("../models/JoinRequest");
const authMiddleware = require("../middleware/authMiddleware");
const optionalAuth = require("../middleware/optionalAuth");
const { getCommunityAccess } = require("../utils/communityAccess");
const mongoose = require("mongoose");
const User = require("../models/User");
const withTransaction = require("../utils/withTransaction");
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

    if (community.type === "private") {
      const isMember = await Membership.exists({ user: req.user.id, community: community._id });
      if (isMember) {
        return res.status(409).json({ error: "You are already a member" });
      }

      try {
        await JoinRequest.create({ user: req.user.id, community: community._id });
      } catch (err) {
        if (err.code !== 11000) throw err;
      }
      return res.json({ requested: true });
    }

    await Membership.create({ user: req.user.id, community: community._id, role: "member" });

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
    const access = await getCommunityAccess(req.params.name, req.user);
    if (access.error) {
      return res.status(access.status).json({ error: access.error });
    }
    const { community, isModerator } = access;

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
// ---------- Moderator: join requests and approved posters ----------

// Loads the community, but only for its moderator.
// Otherwise it sends the error itself and returns null.
async function loadAsModerator(req, res) {
  const access = await getCommunityAccess(req.params.name, req.user);
  if (access.status === 404) {
    res.status(404).json({ error: access.error });
    return null;
  }
  if (!access.isModerator) {
    res.status(403).json({ error: "Only moderators of this community can do that" });
    return null;
  }
  return access.community;
}

// GET /api/communities/:name/requests → people waiting to join, oldest first
router.get("/:name/requests", authMiddleware, async (req, res) => {
  try {
    const community = await loadAsModerator(req, res);
    if (!community) return;

    const requests = await JoinRequest.find({ community: community._id })
      .populate("user", "username avatar")
      .sort({ requestedAt: 1 });

    return res.json(requests.filter((r) => r.user)); // skip deleted accounts
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Could not load join requests" });
  }
});

// POST /api/communities/:name/requests/:id/approve → let the user in
router.post("/:name/requests/:id/approve", authMiddleware, async (req, res) => {
  try {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
      return res.status(400).json({ error: "Invalid request ID" });
    }
    const community = await loadAsModerator(req, res);
    if (!community) return;

    // All three changes happen together, or none of them do
    const approved = await withTransaction(async (session) => {
      const request = await JoinRequest.findOneAndDelete(
        { _id: req.params.id, community: community._id },
        { session },
      );
      if (!request) return false;

      await Membership.create(
        [{ user: request.user, community: community._id, role: "member" }],
        { session },
      );
      await Community.updateOne(
        { _id: community._id },
        { $inc: { memberCount: 1 } },
        { session },
      );
      return true;
    });

    if (!approved) {
      return res.status(404).json({ error: "Join request not found" });
    }
    return res.json({ approved: true });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: "This user is already a member" });
    }
    console.error(err);
    return res.status(500).json({ error: "Could not approve the request" });
  }
});

// DELETE /api/communities/:name/requests/:id → reject the request
router.delete("/:name/requests/:id", authMiddleware, async (req, res) => {
  try {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
      return res.status(400).json({ error: "Invalid request ID" });
    }
    const community = await loadAsModerator(req, res);
    if (!community) return;

    const request = await JoinRequest.findOneAndDelete({
      _id: req.params.id,
      community: community._id,
    });
    if (!request) {
      return res.status(404).json({ error: "Join request not found" });
    }
    return res.json({ rejected: true });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Could not reject the request" });
  }
});

// PATCH /api/communities/:name/members/:username/approve → let a member post (restricted)
router.patch("/:name/members/:username/approve", authMiddleware, async (req, res) => {
  try {
    const community = await loadAsModerator(req, res);
    if (!community) return;

    if (community.type !== "restricted") {
      return res.status(400).json({ error: "Only restricted communities have approved posters" });
    }
    const user = await User.findOne({ username: req.params.username }).select("_id");
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }
    const membership = await Membership.findOne({ user: user._id, community: community._id });
    if (!membership) {
      return res.status(404).json({ error: "This user hasn't joined the community" });
    }
    if (membership.role !== "member") {
      return res.status(409).json({ error: "This user can already post here" });
    }

    membership.role = "approved";
    await membership.save();
    return res.json({ username: req.params.username, role: "approved" });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Could not approve the user" });
  }
});

// GET /api/communities/:name → everything the community page needs
router.get("/:name", optionalAuth, async (req, res) => {
  try {
    const access = await getCommunityAccess(req.params.name, req.user);
    if (access.error) {
     return res.status(access.status).json({ error: access.error, preview: access.preview });
    }
    const { community, isJoined, isModerator, canPost  } = access;

    // Moderators' usernames: find moderator memberships, swap each user id for the username
    const modMemberships = await Membership.find({ community: community._id, role: "moderator" })
      .populate("user", "username");
    const moderators = modMemberships
      .filter((m) => m.user) // skip memberships whose user no longer exists
      .map((m) => m.user.username);

    return res.json({ ...community.toObject(), moderators, isJoined, isModerator, canPost  });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Could not load community" });
  }
});

module.exports = router;