const Joi = require('joi');

const createUserSchema = Joi.object({
  fullName: Joi.string().trim().min(2).max(150).required(),
  email: Joi.string().trim().email().max(255).required(),
  password: Joi.string().min(8).max(128).required(),
  role: Joi.string().valid('admin', 'operator').default('operator'),
});

const updateUserSchema = Joi.object({
  fullName: Joi.string().trim().min(2).max(150),
  email: Joi.string().trim().email().max(255),
  role: Joi.string().valid('admin', 'operator'),
}).min(1);

const updateUserStatusSchema = Joi.object({
  isActive: Joi.boolean().required(),
});

module.exports = {
  createUserSchema,
  updateUserSchema,
  updateUserStatusSchema,
};