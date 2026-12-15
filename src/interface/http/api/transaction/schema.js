
const Joi = require('joi');

const createTransactionSchema = Joi.object({
  machineId: Joi.string().trim().max(100).required(),
  paymentMethod: Joi.string().trim().valid('midtrans', 'voucher').required(),
  items: Joi.array()
    .items(
      Joi.object({
        columnNumber: Joi.number().integer().min(1).required(),
        price: Joi.number().precision(2).min(0).required(),
        quantity: Joi.number().integer().min(1).required(),
        skuId: Joi.string().trim().max(100).optional(),
        productName: Joi.string().trim().max(255).allow('', null).optional(),
      }).required()
    )
    .min(1)
    .required(),
});

const dispenseReportSchema = Joi.object({
  machineId: Joi.string().trim().max(100).required(),
  columnNumber: Joi.number().integer().min(1).required(),
  skuId: Joi.string().trim().max(100).required(),
  success: Joi.boolean().required(),
  message: Joi.string().trim().max(500).allow('', null).optional(),
});

const dateOnly = Joi.string()
  .pattern(/^\d{4}-\d{2}-\d{2}$/)
  .custom((value, helpers) => {
    const d = new Date(`${value}T00:00:00Z`);
    return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== value
      ? helpers.error('any.invalid')
      : value;
  })
  .messages({
    'string.pattern.base': '{{#label}} must be in YYYY-MM-DD format',
    'any.invalid': '{{#label}} is not a valid date',
  });

const exportTransactionSchema = Joi.object({
  from: dateOnly.required(),
  to: dateOnly.required(),
  kioskId: Joi.string().trim().max(50).optional(),
  paymentMethod: Joi.string().trim().max(50).optional(),
  paymentStatus: Joi.string().trim().max(30).optional(),
  transactionStatus: Joi.string().trim().max(30).optional(),
});

module.exports = {
  createTransactionSchema,
  dispenseReportSchema,
  exportTransactionSchema,
};


