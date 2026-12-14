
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

const generateVoucherSchema = Joi.object({
  voucherGroupId: Joi.number()
    .integer()
    .positive()
    .required(),

  prefix: Joi.string()
    .trim()
    .uppercase()
    .max(20)
    .pattern(/^[A-Z0-9-]*$/)
    .default(''),

  expiredAt: Joi.date()
    .iso()
    .greater('now')
    .allow(null)
    .default(null),

  denominations: Joi.array()
    .items(
      Joi.object({
        amount: Joi.number()
          .positive()
          .precision(2)
          .max(9999999999.99)
          .required(),

        quantity: Joi.number()
          .integer()
          .min(1)
          .required(),
      }).required()
    )
    .min(1)
    .required()
    .custom((items, helpers) => {
      const total = items.reduce(
        (sum, item) => sum + item.quantity,
        0
      );

      if (total > 10) {
        return helpers.error('array.max');
      }

      return items;
    })
    .messages({
      'array.max': 'Maximum 10 vouchers per batch',
    }),
});

module.exports = {
  validateVoucherSchema,
  generateVoucherSchema,
};
