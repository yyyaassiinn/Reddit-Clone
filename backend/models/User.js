const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
    {
        username: { type: String, required: true, unique: true, trim: true, minlength: 3, maxlength: 30 },
        email: { type: String, unique: true, sparse: true, lowercase: true, trim: true },
        phoneNumber: { type: String, unique: true, sparse: true, trim: true },
        password: { type: String, select: false },
        authProvider: { type: String, enum: ['local', 'google', 'phone'], default: 'local' },
        googleId: { type: String, unique: true, sparse: true },
        isVerified: { type: Boolean, default: false },
        displayName: { type: String, trim: true, maxlength: 30 },
        bio: { type: String, default: '', maxlength: 500 },
        avatar: { type: String, default: '' },
        bannerUrl: String,
    },
    { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);