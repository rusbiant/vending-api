const Joi = require('joi');

const planogramDetailSchema = Joi.object({
  columnNumber: Joi.number()
    .integer()
    .min(1)
    .required(),

  skuId: Joi.string()
    .trim()
    .max(100)
    .required(),

  price: Joi.number()
    .precision(2)
    .min(0)
    .required(),

  // Capacity boleh 0.
  capacity: Joi.number()
    .integer()
    .min(0)
    .required(),

  // Inventory boleh 0 dan default ke 0.
  inventory: Joi.number()
    .integer()
    .min(0)
    .default(0),
})
  .custom((detail, helpers) => {
    if (detail.inventory > detail.capacity) {
      return helpers.error('planogram.inventoryExceedsCapacity');
    }

    return detail;
  })
  .messages({
    'planogram.inventoryExceedsCapacity':
      '"inventory" must be less than or equal to "capacity"',
  });

const createPlanogramSchema = Joi.object({
  kioskId: Joi.string()
    .trim()
    .max(100)
    .required(),

  planogramName: Joi.string()
    .trim()
    .max(150)
    .required(),

  // Details boleh kosong karena domain saat ini mengizinkan [].
  details: Joi.array()
    .items(planogramDetailSchema)
    .unique('columnNumber')
    .default([]),
});

const getAllPlanogramQuerySchema = Joi.object({
  kioskId: Joi.string()
    .trim()
    .max(100)
    .optional(),

  status: Joi.string()
    .trim()
    .lowercase()
    .valid('active', 'inactive')
    .optional(),

  search: Joi.string()
    .trim()
    .max(255)
    .allow('')
    .optional(),
});

const activePlanogramParamsSchema = Joi.object({
  kioskId: Joi.string()
    .trim()
    .max(100)
    .required(),
});

const planogramIdParamsSchema = Joi.object({
  planogramId: Joi.number()
    .integer()
    .min(1)
    .max(Number.MAX_SAFE_INTEGER)
    .required(),
});

const updateInventoryParamsSchema = Joi.object({
  planogramId: Joi.number()
    .integer()
    .min(1)
    .max(Number.MAX_SAFE_INTEGER)
    .required(),

  columnNumber: Joi.number()
    .integer()
    .min(1)
    .max(Number.MAX_SAFE_INTEGER)
    .required(),
});

const updateInventoryBodySchema = Joi.object({
  inventory: Joi.number()
    .integer()
    .min(0)
    .max(Number.MAX_SAFE_INTEGER)
    .required(),
});

module.exports = {
  createPlanogramSchema,
  getAllPlanogramQuerySchema,
  activePlanogramParamsSchema,
  planogramIdParamsSchema,
  updateInventoryParamsSchema,
  updateInventoryBodySchema,
};