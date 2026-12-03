const { Tag } = require("../models");

const searchTagById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const tag = await Tag.findById(id).select("name");
    if (!tag) {
      return res.status(404).json({message: "Tag not found.",});
    }
    req.tag = tag;
    next();
  } catch (error) {
    console.error(error);
    res.status(500).json({message: "Error getting tag.",});
  }
};

module.exports = searchTagById;