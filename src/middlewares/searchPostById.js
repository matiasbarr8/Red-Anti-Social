const { Post } = require("../models");

const searchPostById = async (req, res, next) => {
  try {
    const id = req.params.id || req.params.postId;
    const post = await Post.findById(id);
    if (!post) {
      return res.status(404).json({ message: "Post not found.", });
    }
    req.post = post;
    next();
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error getting post.", });
  }
};

module.exports = searchPostById;