const { updateUserSchema } = require("../schemas/userSchemas");

const validateUpdateUser = (req, res, next) => {
  const { error, value } = updateUserSchema.validate(req.body ?? {});
  if (error) {
    return res.status(400).json({message: "Invalid data.", error: error.details[0].message,});
  }
  req.body = value;

  next();
};

module.exports = validateUpdateUser;
