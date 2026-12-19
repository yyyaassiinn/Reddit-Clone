const User = require("../models/User");
const Post = require("../models/Post");
const Comment = require("../models/Comment");
const Community = require("../models/Community");
const Membership = require("../models/Membership");
const Affinity = require("../models/Affinity");
const Vote = require("../models/Vote");
const withTransaction = require("../utils/withTransaction");

function deleteAccount(user) {
  return withTransaction(async (session) => {
    // Keep conversations and communities, but remove their link to the account.
    await Post.updateMany({ author: user }, { author: null }, { session });
    await Comment.updateMany({ author: user }, { author: null }, { session });
    await Community.updateMany({ creator: user }, { creator: null }, { session });

    const memberships = Membership.find({ user }).session(session).cursor();
    for await (const membership of memberships) {
      const { deletedCount } = await Membership.deleteOne({ _id: membership._id }, { session });
      if (deletedCount) {
        await Community.updateOne(
          { _id: membership.community, memberCount: { $gt: 0 } },
          { $inc: { memberCount: -1 } }, { session }
        );
      }
    }

    const votes = Vote.find({ user }).session(session).cursor();
    for await (const vote of votes) {
      const { deletedCount } = await Vote.deleteOne({ _id: vote._id }, { session });
      if (deletedCount) {
        const Target = vote.targetType === "Post" ? Post : Comment;
        await Target.updateOne({ _id: vote.target }, { $inc: { score: -vote.value } }, { session });
      }
    }
    await Affinity.deleteMany({ user }, { session });
    return User.findByIdAndDelete(user, { session });
  });
}

module.exports = deleteAccount;
