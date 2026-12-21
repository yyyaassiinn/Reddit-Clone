const mongoose = require('mongoose');

const joinRequestSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        community: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Community',
            required: true,
        },
    },
    { timestamps: { createdAt: 'requestedAt', updatedAt: false } }
);

joinRequestSchema.index({ user: 1, community: 1 }, { unique: true });
module.exports = mongoose.model('JoinRequest', joinRequestSchema);