const Joi = require("joi");

const userSchema = Joi.object({
  nickName: Joi.string().trim().min(3).max(30).required().messages({
    "string.base": "The nickname must be a text.",
    "string.empty": "The nickname cannot be empty.",
    "string.min": "The nickname must be at least 3 characters.",
    "string.max": "The nickname cannot exceed 30 characters.",
    "any.required": "The nickname is mandatory.",
  }),
  email: Joi.string().trim().lowercase().email().required().messages({
    "string.base": "The email must be a text.",
    "string.empty": "The email cannot be empty.",
    "string.email": "The email must have a valid format.",
    "any.required": "Email is mandatory.",
  }),
  password: Joi.string().min(8).max(100).pattern(/^(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s])\S+$/).required().messages({
    "string.base": "The password must be a text.",
    "string.empty": "The password cannot be empty.",
    "string.min": "The password must be at least 8 characters.",
    "string.max": "The password cannot exceed 100 characters.",
    "string.pattern.base": "The password must contain at least one uppercase letter, one number, one special character and no spaces.",
    "any.required": "The password is mandatory.",
  }),
});

const updateUserSchema = userSchema.fork(["nickName", "email", "password"], (schema) => schema.optional()).min(1);

module.exports = {
  userSchema,
  updateUserSchema,
};