const { followIdsSchema } = require("../schemas/followSchemas");

const validateFollowIds = (req, res, next) => {
  const { error } = followIdsSchema.validate(req.params);

  if (error) {
    return res.status(400).json({
      message: "Invalid data.",
      error: error.details[0].message,
    });
  }

  next();
};

module.exports = validateFollowIds;
