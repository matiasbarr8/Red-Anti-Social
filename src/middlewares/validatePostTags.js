const { postTagsSchema } = require("../schemas/postSchemas");

const validatePostTags = (req, res, next) => {
  const { error, value } = postTagsSchema.validate(req.body ?? {});
  if (error) {
    return res.status(400).json({message: "Invalid data. ",error: error.details[0].message,});
  }
  req.body = value;
  next();
};

module.exports = validatePostTags;
