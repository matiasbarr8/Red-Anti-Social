const Joi = require("joi");

const commentSchema = Joi.object({
  content: Joi.string().trim().min(1).max(2000).required().messages({
    "string.base": "The content must be a text.",
    "string.empty": "The content cannot be empty.",
    "string.min": "The content must have at least 1 character.",
    "string.max": "The content cannot exceed 2000 characters.",
    "any.required": "The content is mandatory.",
  }),
  userId: Joi.string().hex().length(24).required().messages({
    "string.base": "The user ID must be a string.",
    "string.hex": "The user ID must be a valid ObjectId.",
    "string.length": "The user ID must have 24 characters.",
    "any.required": "The user ID is mandatory.",
  }),
  postId: Joi.string().hex().length(24).required().messages({
    "numstringber.base": "The post ID must be a string.",
    "string.hex": "The post ID must be a valid ObjectId.",
    "string.length": "The post ID must have 24 characters.",
    "any.required": "The post ID is mandatory.",
  }),
});

module.exports = {
  commentSchema,
};