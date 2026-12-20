const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema(
    {
        post: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Post',
            required: true,
        },
        author: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required() { return this.isNew; }, // Account deletion clears this reference.
        },
        editedAt: Date,
        parent: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Comment',
            default: null,
        },
        body: {
            type: String,
            required: true,
            maxlength: 10000,
        },
        score: {
            type: Number,
            default: 0,
        },

    },
    { timestamps: true }
);

module.exports = mongoose.model('Comment', commentSchema);