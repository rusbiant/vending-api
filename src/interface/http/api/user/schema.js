const Joi = require('joi');

const createUserSchema = Joi.object({
  fullName: Joi.string().trim().min(2).max(150).required(),
  email: Joi.string().trim().email().max(255).required(),
  password: Joi.string().min(8).max(128).required(),

  role: Joi.string().valid('owner', 'operator'),

  ownerId: Joi.string().guid({
    version: ['uuidv4', 'uuidv5'],
  }),

  groupIds: Joi.array()
    .items(Joi.string().guid({ version: ['uuidv4', 'uuidv5'] }))
    .min(1)
    .unique()
    .required(),
});

const updateUserSchema = Joi.object({
  fullName: Joi.string().trim().min(2).max(150),
  email: Joi.string().trim().email().max(255),
  role: Joi.string().valid('owner', 'operator'),
}).min(1);

const updateUserStatusSchema = Joi.object({
  isActive: Joi.boolean().required(),
});

const updateUserGroupsSchema = Joi.object({
  groupIds: Joi.array()
    .items(Joi.string().guid({ version: ['uuidv4', 'uuidv5'] }))
    .min(1)
    .unique()
    .required(),
});

const updateUserOwnerSchema = Joi.object({
  ownerId: Joi.string().guid({
    version: ['uuidv4', 'uuidv5'],
  }).required(),

  groupIds: Joi.array()
    .items(Joi.string().guid({ version: ['uuidv4', 'uuidv5'] }))
    .min(1)
    .unique()
    .required(),
});

module.exports = {
  createUserSchema,
  updateUserSchema,
  updateUserStatusSchema,
  updateUserGroupsSchema,
  updateUserOwnerSchema
};