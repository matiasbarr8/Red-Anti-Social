const { Tag } = require("../models");

const searchTagByName = async (req, res, next) => {
  try {
    const { name } = req.body;
    const tag = await Tag.findOne({ name });
    if (tag) {
      return res.status(409).json({message: "The tag name is already registered.",});
    }
    next();
  } catch (error) {
    console.error(error);
    res.status(500).json({message: "Error checking tag name.",});
  }
};

module.exports = searchTagByName;