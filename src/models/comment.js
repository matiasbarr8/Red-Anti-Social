const mongoose = require("mongoose");

const commentSchema = new mongoose.Schema(
  {
    content: {
      type: String,
      required: true,
      trim: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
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

// COMMENT_MAX_AGE_MONTHS debe ser una cantidad de meses entera y no negativa.
const rawMaxAge = process.env.COMMENT_MAX_AGE_MONTHS ?? "6";
const maxAgeMonths = Number(rawMaxAge);

if (!Number.isInteger(maxAgeMonths) || maxAgeMonths < 1) {
  throw new Error("COMMENT_MAX_AGE_MONTHS debe ser un entero mayor o igual a 1.");
}
commentSchema.virtual("isVisible").get(function () {
  if (!this.createdAt) return false;
  const limitDate = new Date();
  limitDate.setMonth(limitDate.getMonth() - maxAgeMonths);
  return this.createdAt >= limitDate;
});

module.exports = mongoose.model("Comment", commentSchema);
