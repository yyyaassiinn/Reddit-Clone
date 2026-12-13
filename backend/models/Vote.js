const mongoose = require('mongoose');

const voteSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        targetType: {
            type: String,
            enum: ['Post', 'Comment'],
            required: true,
        },
        target: {
            type: mongoose.Schema.Types.ObjectId,
            required: true,
            refPath: 'targetType',
        },
        value: {
            type: Number,
            enum: [1, -1],
            required: true,
        },
    },
    { timestamps: true }
);

module.exports = mongoose.model('Vote', voteSchema);