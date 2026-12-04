
const Joi = require('joi');

const createTransactionSchema = Joi.object({
  machineId: Joi.string().trim().max(100).required(),

  paymentMethod: Joi.string()
    .trim()
    .valid('midtrans', 'voucher')
    .required(),

  items: Joi.array()
    .items(
      Joi.object({
        columnNumber: Joi.number()
          .integer()
          .min(1)
          .required(),

        skuId: Joi.string()
          .trim()
          .max(100)
          .required(),

        // Digunakan sebagai Machine Snapshot
        // jika kiosk tidak memiliki active planogram.
        productName: Joi.string()
          .trim()
          .max(255)
          .allow('', null)
          .optional(),

        price: Joi.number()
          .precision(2)
          .min(0)
          .optional(),

        quantity: Joi.number()
          .integer()
          .min(1)
          .required(),
      }).required()
    )
    .min(1)
    .required(),
});

const dispenseReportSchema = Joi.object({
  machineId: Joi.string().trim().max(100).required(),

  columnNumber: Joi.number()
    .integer()
    .min(1)
    .required(),

  skuId: Joi.string()
    .trim()
    .max(100)
    .required(),

  success: Joi.boolean().required(),

  message: Joi.string()
    .trim()
    .max(500)
    .allow('', null)
    .optional(),
});

module.exports = {
  createTransactionSchema,
  dispenseReportSchema,
};

