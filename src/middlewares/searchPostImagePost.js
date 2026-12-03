const { Post } = require("../models");

const searchPostImagePost = async (req, res, next) => {
  try {
    const { postId } = req.body;
    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({message: "Post not found.",});
    }
    next();
  } catch (error) {
    console.error(error);
    res.status(500).json({message: "Error getting post.",});
  }
};

module.exports = searchPostImagePost;