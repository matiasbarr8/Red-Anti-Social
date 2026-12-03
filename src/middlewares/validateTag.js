const { tagSchema } = require("../schemas/tagSchemas");

const validateTag = (req, res, next) => {
  const { error, value } = tagSchema.validate(req.body);
  if (error) {
    return res.status(400).json({message: "Invalid data.",error: error.details[0].message,});
  }
  req.body = value;
  next();
};

module.exports = validateTag;