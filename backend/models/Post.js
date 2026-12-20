const mongoose = require("mongoose");

const postSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300,
    },
    body: {
      type: String,
      default: "",
      maxlength: 40000,
    },
    editedAt: Date,
    deletedAt: Date,
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required() { return this.isNew; }, // Account deletion clears this reference.
    },
    community: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Community",
      required: true,
    },
    score: {
      type: Number,
      default: 0,
    },
    commentCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    spoiler: {
      type: Boolean,
      default: false,
    },
    nsfw: {
      type: Boolean,
      default: false,
    },
    locked: {
      type: Boolean,
      default: false,
    },
    modLabel: {
      type: Boolean,
      default: false,
    },
    removed: {
      type: Boolean,
      default: false,
    },
    spam: {
      type: Boolean,
      default: false,
    },
    approved: {
      type: Boolean,
      default: false,
    },
    brandAffiliate: {
      type: Boolean,
      default: false,
    },
    image: {
      type: String,
      default: "",
    },
    summary: {
      type: String,
      default: "",
    },
    translation: {
      type: String,
      default: "",
    },
  },
  { timestamps: true },
);

postSchema.index({ community: 1, createdAt: -1 });
postSchema.index({ createdAt: -1 });
module.exports = mongoose.model("Post", postSchema);
