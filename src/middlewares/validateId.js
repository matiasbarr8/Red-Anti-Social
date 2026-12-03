const mongoose = require("mongoose");

const validateId = (req, res, next) => {
  const id = req.params.id || req.params.postId;

  if (!mongoose.isObjectIdOrHexString(id)) {
    return res.status(400).json({ message: "The ID must be a valid ObjectId.", });
  }

  next();
};

module.exports = validateId;
