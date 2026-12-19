const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
    {
        username: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            minlength: 3,
            maxlength: 30,
        },
        email: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            lowercase: true,
        },
        passwordHash: {
            type: String,
            required: true,
            select: false,
        },
        displayName: {
            type: String,
            trim: true,
            maxlength: 30,
        },
        bio: {
            type: String,
            default: '',
            maxlength: 500,
        },
        avatar: {
            type: String,
            default: '',
        },
        bannerUrl: String,
    },
    { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);