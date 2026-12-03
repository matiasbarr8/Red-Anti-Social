const Joi = require("joi");

const postSchema = Joi.object({
  description: Joi.string().trim().min(1).max(2000).required().messages({
    "string.base": "The description must be a text.",
    "string.empty": "The description cannot be empty.",
    "string.min": "The description must have at least 1 character.",
    "string.max": "The description cannot exceed 2000 characters.",
    "any.required": "The description is mandatory.",
  }),

  userId: Joi.string().hex().length(24).required().messages({
    "string.base": "The user ID must be a string.",
    "string.hex": "The user ID must be a valid ObjectId.",
    "string.length": "The user ID must have 24 characters.",
    "any.required": "The user ID is mandatory.",
  }),

  tagIds: Joi.array().items(Joi.string().hex().length(24)).unique().optional().messages({
    "array.base": "tagIds must be an array.",
    "array.unique": "Tag IDs cannot be repeated.",
  }),
});

const postTagsSchema = Joi.object({
  tagIds: Joi.array().items(Joi.string().hex().length(24)).unique().min(1).required().messages({
    "array.base": "tagIds must be an array.",
    "array.unique": "Tag IDs cannot be repeated.",
    "array.min": "At least one tag ID is required.",
    "any.required": "tagIds is mandatory.",
  }),
});

module.exports = {
  postSchema,
  postTagsSchema,
};