const { PostImages } = require("../models");

const searchPostImageById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const postImage = await PostImages.findById(id).select("url postId");
    if (!postImage) {
      return res.status(404).json({message: "PostImage not found.",});
    }
    req.postImage = postImage;
    next();
  } catch (error) {
    console.error(error);
    res.status(500).json({message: "Error getting postImage.",});
  }
};

module.exports = searchPostImageById;