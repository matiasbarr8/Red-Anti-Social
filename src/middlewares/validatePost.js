const { postSchema } = require("../schemas/postSchemas");

const validatePost = (req, res, next) => {
  const { error, value } = postSchema.validate(req.body ?? {});
  if (error) {
    return res.status(400).json({message: "Invalid data. ",error: error.details[0].message,});
  }
  req.body = value;
  next();
};

module.exports = validatePost;
