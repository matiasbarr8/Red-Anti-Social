const Joi = require("joi");

const tagSchema = Joi.object({
  name: Joi.string().trim().min(2).max(50).required().messages({
    "string.base": "The name must be a text.",
    "string.empty": "The name cannot be empty.",
    "string.min": "The name must have at least 2 characters.",
    "string.max": "The name cannot exceed 50 characters.",
    "any.required": "The name is mandatory.",
  }),
});

module.exports = {
  tagSchema,
};