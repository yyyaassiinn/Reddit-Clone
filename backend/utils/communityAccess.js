const Community = require("../models/Community");
const Membership = require("../models/Membership");
const JoinRequest = require("../models/JoinRequest");

async function getCommunityAccess(name, user) {
  // Find it by the lowercase name, so any capitals in the URL work
  const community = await Community.findOne({ nameLower: name.toLowerCase() });
  if (!community) {
    return { status: 404, error: `r/${name} doesn't exist` };
  }

  const isModerator = Boolean(user) && String(community.creator) === String(user.id);
  const membership = user
    ? await Membership.findOne({ user: user.id, community: community._id })
    : null;
  const isJoined = Boolean(membership);


  if (community.type === "private" && !isJoined && !isModerator) {
    // Has this user already asked to join? (Logged-out users can't have asked.)
    const hasRequested = user
      ? Boolean(await JoinRequest.exists({ user: user.id, community: community._id }))
      : false;

    return {
      status: 403,
      error: `r/${community.name} is a private community`,
      // Only safe, public fields: never posts, rules or moderators
      preview: {
        name: community.name,
        description: community.description,
        memberCount: community.memberCount,
        type: community.type,
        hasRequested,
      },
    };
  }

  // In restricted communities, plain members can read but not post
const canPost =
  community.type !== "restricted" ||
  isModerator ||
  ["approved", "moderator", "admin"].includes(membership?.role);

return { community, isJoined, isModerator, canPost };;
}

module.exports = { getCommunityAccess };