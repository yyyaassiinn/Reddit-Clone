const express = require("express");
const Community = require("../models/Community");
const Membership = require("../models/Membership");
const fakeAuth = require("../middleware/fakeAuth");

const router = express.Router();

const DEFAULT_RULES = [
  {
    title: "Respect others and be civil",
    description: "No insults or harassment.",
  },
  { title: "No spam", description: "No self-promotion without permission." },
];

router.post("/", fakeAuth, async (req, res) => {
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

    await Membership.create({
      user: req.user.id,
      community: community._id,
      role: "moderator",
    });

    return res.status(201).json(community);
  } catch (err) {
    // The community was saved but the membership failed
    if (community) {
      await Community.deleteOne({ _id: community._id });
    }
    // Name already taken
    if (err.code === 11000) {
      return res.status(409).json({ error: `r/${name} is already taken` });
    }
    // A schema rule was broken
    if (err.name === "ValidationError") {
      const firstError = Object.values(err.errors)[0];
      return res.status(400).json({ error: firstError.message });
    }
    // Anything else is the server's fault
    console.error(err);
    return res.status(500).json({ error: "Could not create community" });
  }
});
router.get("/", fakeAuth, async (req, res) => {
  try {
    const memberships = await Membership.find({ user: req.user.id });
    const joinedIds = memberships.map((m) => m.community);
    const communities = await Community.find({
      $or: [{ type: "public" }, { _id: { $in: joinedIds } }],
    })
      .select("name memberCount")
      .sort({ nameLower: 1 });
    return res.json(communities);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Could not load communities" });
  }
});

router.post("/:name/join", fakeAuth, async (req, res) => {
  try {
    const community = await Community.findOne({
      nameLower: req.params.name.toLowerCase(),
    });
    if (!community) {
      return res
        .status(404)
        .json({ error: `r/${req.params.name} doesn't exist` });
    }

    if (community.type && community.type !== "public") {
      return res
        .status(403)
        .json({
          error: `r/${community.name} needs approval from the moderators to join`,
        });
    }

    await Membership.create({
      user: req.user.id,
      community: community._id,
      role: "member",
    });

    const updated = await Community.findByIdAndUpdate(
      community._id,
      { $inc: { memberCount: 1 } },
      { returnDocument: "after" },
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

router.delete("/:name/join", fakeAuth, async (req, res) => {
  try {
    const community = await Community.findOne({
      nameLower: req.params.name.toLowerCase(),
    });
    if (!community) {
      return res
        .status(404)
        .json({ error: `r/${req.params.name} doesn't exist` });
    }

    if (String(community.creator) === String(req.user.id)) {
      return res
        .status(400)
        .json({ error: "The creator can't leave the community" });
    }

    const deleted = await Membership.findOneAndDelete({
      user: req.user.id,
      community: community._id,
    });
    if (!deleted) {
      return res.status(409).json({ error: "You are not a member" });
    }

    const updated = await Community.findByIdAndUpdate(
      community._id,
      { $inc: { memberCount: -1 } },
      { returnDocument: "after" },
    );

    return res.json({ isJoined: false, memberCount: updated.memberCount });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Could not leave community" });
  }
});

router.get("/joined", fakeAuth, async (req, res) => {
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
router.get("/:name", fakeAuth, async (req, res) => {
  try {
    const community = await Community.findOne({
      nameLower: req.params.name.toLowerCase(),
    });
    if (!community) {
      return res
        .status(404)
        .json({ error: `r/${req.params.name} doesn't exist` });
    }

    const membership = await Membership.findOne({
      user: req.user.id,
      community: community._id,
    });
    const isJoined = Boolean(membership);
    const isModerator = String(community.creator) === String(req.user.id);

    if (community.type === "private" && !isJoined && !isModerator) {
      return res
        .status(403)
        .json({ error: `r/${community.name} is a private community` });
    }

    const modMemberships = await Membership.find({
      community: community._id,
      role: "moderator",
    }).populate("user", "username");
    const moderators = modMemberships
      .filter((m) => m.user)
      .map((m) => m.user.username);

    return res.json({
      ...community.toObject(),
      moderators,
      isJoined,
      isModerator,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Could not load community" });
  }
});

module.exports = router;
