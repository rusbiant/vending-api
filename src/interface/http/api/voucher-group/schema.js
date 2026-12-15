const Joi = require('joi');

const kioskIdsSchema = Joi.array()
  .items(
    Joi.string()
      .trim()
      .max(100)
      .required()
  )
  .unique()
  .default([]);

const createVoucherGroupSchema = Joi.object({
  groupName: Joi.string()
    .trim()
    .max(150)
    .required(),

  description: Joi.string()
    .trim()
    .allow('', null)
    .optional(),

  status: Joi.string()
    .valid('active', 'inactive')
    .default('active'),

  kioskIds: kioskIdsSchema,
});

const updateVoucherGroupSchema = Joi.object({
  groupName: Joi.string()
    .trim()
    .max(150)
    .required(),

  description: Joi.string()
    .trim()
    .allow('', null)
    .optional(),

  status: Joi.string()
    .valid('active', 'inactive')
    .default('active'),

  kioskIds: Joi.array()
    .items(
      Joi.string()
        .trim()
        .max(100)
        .required()
    )
    .unique()
    .optional(),
});

const updateVoucherGroupStatusSchema = Joi.object({
  status: Joi.string()
    .valid('active', 'inactive')
    .required(),
});

module.exports = {
  createVoucherGroupSchema,
  updateVoucherGroupSchema,
  updateVoucherGroupStatusSchema,
};