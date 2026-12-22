
const Joi = require('joi');

const createKioskSchema = Joi.object({
  kiosk_name: Joi.string()
    .trim()
    .max(50)
    .required(),

  location: Joi.string()
    .trim()
    .max(50)
    .required(),

  machine_id: Joi.string()
    .trim()
    .max(50)
    .required(),

  payment_method: Joi.object()
    .default({
      midtrans: true,
    }),

  kiosk_status: Joi.number()
    .integer()
    .required(),
  
  groupIds: Joi.array()
    .items(Joi.string().uuid())
    .unique()
    .default([]),
});

const updateKioskStatusSchema = Joi.object({
  isActive: Joi.boolean().required(),
});

module.exports = {
  createKioskSchema,
  updateKioskStatusSchema
};
