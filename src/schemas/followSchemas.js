const Joi = require("joi");

const followIdsSchema = Joi.object({
  id: Joi.string().hex().length(24).required().messages({
    "string.base": "The user ID must be a string.",
    "string.hex": "The user ID must be a valid ObjectId.",
    "string.length": "The user ID must have 24 characters.",
    "any.required": "The user ID is mandatory.",
  }),

  targetId: Joi.string().hex().length(24).required().messages({
    "string.base": "The target user ID must be a string.",
    "string.hex": "The target user ID must be a valid ObjectId.",
    "string.length": "The target user ID must have 24 characters.",
    "any.required": "The target user ID is mandatory.",
  }),
});

module.exports = {
  followIdsSchema,
};
