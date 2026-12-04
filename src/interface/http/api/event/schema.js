
const Joi = require('joi');

const validateVoucherSchema = Joi.object({
  machineId: Joi.string()
    .trim()
    .max(100)
    .required(),

  transId: Joi.string()
    .trim()
    .max(150)
    .required(),

  voucherCode: Joi.string()
    .trim()
    .max(100)
    .required(),
});

module.exports = {
  validateVoucherSchema,
};
