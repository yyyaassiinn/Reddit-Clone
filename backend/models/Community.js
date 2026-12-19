const mongoose = require("mongoose");
const TOPICS = require("../constants/topics");


const ruleSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, default: "", trim: true, maxlength: 500 },
  },
  { _id: false }
);

const communitySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Community name is required"],
      trim: true,
      minlength: [3, "Name must be at least 3 characters"],
      maxlength: [21, "Name must be at most 21 characters"],
      match: [/^[A-Za-z0-9_]+$/, "Name can only contain letters, numbers and _"],
    },
    nameLower: {
      type: String,
      unique: true,
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
      maxlength: [500, "Description must be at most 500 characters"],
    },
    topic: {
      type: String,
      required: [true, "Topic is required"],
      enum: { values: TOPICS, message: "Unknown topic" },
    },
    creator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required() { return this.isNew; }, // Account deletion clears this reference.
    },
    memberCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    type: {
      type: String,
      enum: ["public", "restricted", "private"],
      default: "public",
    },
    mature: {
      type: Boolean,
      default: false,
    },
    rules: {
      type: [ruleSchema],
      default: [],
    },
  },
  { timestamps: true }
);

// Save a lowercase copy of the name so MongoDB can block duplicates like WebDev/webdev.
communitySchema.pre("validate", function () {
  if (this.name) {
    this.nameLower = this.name.toLowerCase();
  }
});

module.exports = mongoose.model("Community", communitySchema);