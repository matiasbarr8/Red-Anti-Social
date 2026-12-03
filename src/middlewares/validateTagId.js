const mongoose = require("mongoose");

const validateTagId = (req, res, next) => {
  if (!mongoose.isObjectIdOrHexString(req.params.tagId)) {
    return res.status(400).json({
      message: "The tag ID must be a valid ObjectId.",
    });
  }

  next();
};

module.exports = validateTagId;
