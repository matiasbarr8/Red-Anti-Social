const { commentSchema } = require("../schemas/commentSchemas");

const validateComment = (req, res, next) => {
  const { error, value } = commentSchema.validate(req.body);
  if (error) {
    return res.status(400).json({message: "Invalid data. ",error: error.details[0].message,});
  }
  req.body = value;
  next();
};

module.exports = validateComment;