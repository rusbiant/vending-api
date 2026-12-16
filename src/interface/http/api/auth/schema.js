const Joi = require('joi');

const loginSchema = Joi.object({
  email: Joi.string().trim().email().max(255).required(),
  password: Joi.string().required(),
});

module.exports = {
  loginSchema,
};