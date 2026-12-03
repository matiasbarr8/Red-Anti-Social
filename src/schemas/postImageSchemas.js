const Joi = require("joi");

const postImageSchema = Joi.object({
  postId: Joi.string().hex().length(24).required().messages({
    "string.base": "The post ID must be a string.",
    "string.hex": "The post ID must be a valid ObjectId.",
    "string.length": "The post ID must have 24 characters.",
    "any.required": "The post ID is mandatory.",
  }),
});

module.exports = {
  postImageSchema,
};
