const { userSchema } = require("../schemas/userSchemas");

const validateUser = (req, res, next) => {
  const { error, value } = userSchema.validate(req.body ?? {});
  if (error) {
    return res.status(400).json({ message: "Invalid data. ", error: error.details[0].message,});
  }
  req.body = value;
  next();
};

module.exports = validateUser;
