const express = require('express');

const validationMiddleware = require('../../../middleware/validation');
const authentication = require('../../../middleware/authentication');
const authorize = require('../../../middleware/authorization');

const {
  createUserSchema,
  updateUserSchema,
  updateUserStatusSchema,
  updateUserGroupsSchema,
  updateUserOwnerSchema,
} = require('./schema');

function userRoutes(controller) {
  const router = express.Router();

  router.use(authentication);
  router.use(authorize('admin', 'owner'));

  router.post('/', validationMiddleware(createUserSchema), controller.create);
  router.get('/', controller.findAll);
  router.get('/:userId', controller.findById);
  router.put('/:userId/owner', authorize('admin'), validationMiddleware(updateUserOwnerSchema), controller.updateOwner);
  router.put('/:userId', validationMiddleware(updateUserSchema), controller.update);
  router.put('/:userId/groups', validationMiddleware(updateUserGroupsSchema), controller.updateGroups);
  router.patch('/:userId/status', validationMiddleware(updateUserStatusSchema), controller.updateStatus);

  return router;
}

module.exports = userRoutes;