const { postImageSchema } = require("../schemas/postImageSchemas");

const validatePostImage = (req, res, next) => {
  const { error, value } = postImageSchema.validate(req.body);
  if (error) {
    return res.status(400).json({message: "Invalid data. ",error: error.details[0].message,});
  }
  req.body = value;
  next();
};

module.exports = validatePostImage;