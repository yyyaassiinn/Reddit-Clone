const mongoose = require('mongoose');

const membershipSchema = new mongoose.Schema(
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
        role: {
            type: String,
            enum: ['member', 'moderator', 'admin'],
            default: 'member',
        },
    },
    { timestamps: { createdAt: 'joinedAt', updatedAt: false } }
);

module.exports = mongoose.model('Membership', membershipSchema);