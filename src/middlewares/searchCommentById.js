const { Comment } = require("../models");

const searchCommentById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const comment = await Comment.findById(id).select("content userId postId");
    if (!comment) {
      return res.status(404).json({message: "Comment not found.",});
    }
    req.comment = comment;
    next();
  } catch (error) {
    console.error(error);
    res.status(500).json({message: "Error getting comment.",});
  }
};

module.exports = searchCommentById;