const Joi = require('joi');

const createProductSchema = Joi.object({
  skuId: Joi.string().trim().max(50).required(),
  productName: Joi.string().trim().max(100).required(),
  unit: Joi.string().trim().max(30).required(),
  brand: Joi.string().trim().max(50).required(),
  category: Joi.string().trim().max(50).required(),
  price: Joi.number().min(0).required(),
});

const updateProductSchema = Joi.object({
  productName: Joi.string().trim().max(100),
  unit: Joi.string().trim().max(30),
  brand: Joi.string().trim().max(50),
  category: Joi.string().trim().max(50),
  price: Joi.number().min(0),
}).min(1);

module.exports = {
  createProductSchema,
  updateProductSchema,
};