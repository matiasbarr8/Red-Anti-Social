const mongoose = require("mongoose");

const postImagesSchema = new mongoose.Schema(
  {
    url: {
      type: String,
      required: true,
      maxlength: 2048,
      trim: true,
    },
    postId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Post",
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

module.exports = mongoose.model("PostImages", postImagesSchema);
