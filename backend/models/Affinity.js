const mongoose = require('mongoose');

const affinitySchema = new mongoose.Schema({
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
    score: {
        type: Number,
        default: 0,
        min: 0,
    },
    lastUpdated: {
        type: Date,
        default: Date.now,
    },
});

affinitySchema.index({ user: 1, community: 1 }, { unique: true });

module.exports = mongoose.model('Affinity', affinitySchema);