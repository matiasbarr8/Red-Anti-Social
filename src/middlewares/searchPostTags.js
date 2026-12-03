const { Tag } = require("../models");

const searchPostTags = async (req, res, next) => {
  try {
    const { tagIds = [] } = req.body;
    if (tagIds.length === 0) {
      req.tags = [];
      return next();
    }
    const tags = await Tag.find({
      _id: { $in: tagIds },
    });
    if (tags.length !== tagIds.length) {
      return res.status(404).json({message: "One or more tags were not found.",});
    }
    req.tags = tags;
    next();
  } catch (error) {
    console.error(error);
    res.status(500).json({message: "Error getting tags.",});
  }
};

module.exports = searchPostTags;