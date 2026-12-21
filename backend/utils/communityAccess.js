const Community = require("../models/Community");
const Membership = require("../models/Membership");

// Finds a community by name and works out what the user may see.
// Returns { community, isJoined, isModerator } when the user may view it,
// or { status, error } (404 = doesn't exist, 403 = private and not a member).
// Every route that shows a community's content uses this, so the rules stay the same.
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

  // Private communities are only visible to members and moderators
  if (community.type === "private" && !isJoined && !isModerator) {
    return { status: 403, error: `r/${community.name} is a private community` };
  }

  return { community, isJoined, isModerator };
}

module.exports = { getCommunityAccess };
