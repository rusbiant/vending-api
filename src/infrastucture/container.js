
const R2Storage = require('./storage/r2-storage');
const TransactionExcelExporter = require('./export/transaction-excel-exporter');

// Repositories
const KioskRepositoryPostgres = require('./repository/postgres/kiosk-repository-postgres');
const ProductRepositoryPostgres = require('./repository/postgres/product-repository-postgres');
const PlanogramRepositoryPostgres = require('./repository/postgres/planogram-repository-postgres');
const TransactionRepositoryPostgres = require('./repository/postgres/transaction-repository-postgres');
const VoucherRepositoryPostgres = require('./repository/postgres/voucher-repository-postgres');
const VoucherGroupRepositoryPostgres = require('./repository/postgres/voucher-group-repository-postgres');
const UserRepositoryPostgres = require('./repository/postgres/user-repository-postgres');

// User UseCases
const CreateUserUseCase = require('../application/usecase/user/create-user-usecase');
const GetAllUserUseCase = require('../application/usecase/user/get-all-user-usecase');
const GetUserByIdUseCase = require('../application/usecase/user/get-user-by-id-usecase');
const UpdateUserUseCase = require('../application/usecase/user/update-user-usecase');
const UpdateUserStatusUseCase = require('../application/usecase/user/update-user-status-usecase');
const UpdateUserGroupsUseCase = require('../application/usecase/user/update-user-groups-usecase');
const UpdateUserOwnerUseCase = require('../application/usecase/user/update-user-owner-usecase');

// Auth UseCases
const LoginUseCase = require('../application/usecase/auth/login-usecase');

// Kiosk UseCases
const CreateKioskUseCase = require('../application/usecase/kiosk/create-kiosk-usecase');
const GetAllKioskUseCase = require('../application/usecase/kiosk/get-all-kiosk-usecase');
const UpdateKioskPlanogramTemplateUseCase = require('../application/usecase/kiosk/update-kiosk-template-planogram-usecase');
const GetKioskTemplatePlanogramUseCase = require('../application/usecase/kiosk/get-kiosk-template-planogram-usecase');
const UpdateKioskStatusUseCase = require('../application/usecase/kiosk/update-kiosk-status-usecase');

// Product UseCases
const CreateProductUseCase = require('../application/usecase/product/create-product-usecase');
const GetAllProductUseCase = require('../application/usecase/product/get-all-product-usecase');
const GetProductBySkuUseCase = require('../application/usecase/product/get-product-by-sku-usecase');
const GetProductImageUseCase = require('../application/usecase/product/get-product-image-usecase');
const UpdateProductUseCase = require('../application/usecase/product/update-product-usecase');
const DeleteProductUseCase = require('../application/usecase/product/delete-product-usecase');

// Planogram UseCases
const CreatePlanogramUseCase = require('../application/usecase/planogram/create-planogram-usecase');
const GetAllPlanogramUseCase = require('../application/usecase/planogram/get-all-planogram-usecase');
const GetPlanogramByIdUseCase = require('../application/usecase/planogram/get-planogram-by-id-usecase');
const GetActivePlanogramUseCase = require('../application/usecase/planogram/get-active-planogram-usecase');
const UpdatePlanogramInventoryUseCase = require('../application/usecase/planogram/update-planogram-inventory-usecase');

// Transaction UseCases
const CreateTransactionUseCase = require('../application/usecase/transaction/create-transaction-usecase');
const GetTransactionByIdUseCase = require('../application/usecase/transaction/get-transaction-by-id-usecase');
const RecordDispensingReportUseCase = require('../application/usecase/transaction/record-dispensing-report-usecase');
const GetTransactionByKioskIdUseCase = require('../application/usecase/transaction/get-transaction-by-kiosk-id-usecase');
const GetAllTransactionUseCase = require('../application/usecase/transaction/get-all-transaction-usecase');
const ExportTransactionsUseCase = require('../application/usecase/transaction/export-transaction-usecase');

// Voucher UseCases
const GenerateVoucherUseCase = require('../application/usecase/voucher/generate-voucher-usecase');
const RedeemVoucherUseCase = require('../application/usecase/voucher/redeem-voucher-usecase');

// Voucher Group UseCases
const CreateVoucherGroupUseCase = require(
  '../application/usecase/voucher-group/create-voucher-group-usecase'
);
const GetAllVoucherGroupUseCase = require(
  '../application/usecase/voucher-group/get-all-voucher-group-usecase'
);
const GetVoucherGroupByIdUseCase = require(
  '../application/usecase/voucher-group/get-voucher-group-by-id-usecase'
);
const UpdateVoucherGroupUseCase = require(
  '../application/usecase/voucher-group/update-voucher-group-usecase'
);
const UpdateVoucherGroupStatusUseCase = require(
  '../application/usecase/voucher-group/update-voucher-group-status-usecase'
);

// Controllers
const KioskController = require('../interface/http/api/kiosk/controller');
const ProductController = require('../interface/http/api/product/controller');
const PlanogramController = require('../interface/http/api/planogram/controller');
const TransactionController = require('../interface/http/api/transaction/controller');
const EventController = require('../interface/http/api/event/controller');
const VoucherGroupController = require('../interface/http/api/voucher-group/controller');
const UserController = require('../interface/http/api/user/controller');
const AuthController = require('../interface/http/api/auth/controller');

// Repository Instances
const kioskRepository = new KioskRepositoryPostgres();
const productRepository = new ProductRepositoryPostgres();
const planogramRepository = new PlanogramRepositoryPostgres();
const transactionRepository = new TransactionRepositoryPostgres();
const voucherRepository = new VoucherRepositoryPostgres();
const voucherGroupRepository =new VoucherGroupRepositoryPostgres();
const userRepository = new UserRepositoryPostgres();

// Storage
const r2Storage = new R2Storage();

// User UseCase Instances
const createUserUseCase = new CreateUserUseCase({ userRepository });
const getAllUserUseCase = new GetAllUserUseCase({ userRepository });
const getUserByIdUseCase = new GetUserByIdUseCase({ userRepository });
const updateUserUseCase = new UpdateUserUseCase({ userRepository });
const updateUserStatusUseCase = new UpdateUserStatusUseCase({ userRepository });
const updateUserGroupsUseCase = new UpdateUserGroupsUseCase({ userRepository });
const updateUserOwnerUseCase = new UpdateUserOwnerUseCase({ userRepository });

const loginUseCase = new LoginUseCase({ userRepository });

// Kiosk UseCase Instances
const createKioskUseCase = new CreateKioskUseCase(kioskRepository);
const getAllKioskUseCase = new GetAllKioskUseCase(kioskRepository);
const updateKioskTemplatePlanogramUseCase = new UpdateKioskPlanogramTemplateUseCase(kioskRepository);
const getKioskTemplatePlanogramUseCase = new GetKioskTemplatePlanogramUseCase(kioskRepository);
const updateKioskStatusUseCase = new UpdateKioskStatusUseCase(kioskRepository);

// Product UseCase Instances
const createProductUseCase = new CreateProductUseCase({ productRepository, storage: r2Storage });
const getAllProductUseCase = new GetAllProductUseCase({ productRepository });
const getProductBySkuUseCase = new GetProductBySkuUseCase({ productRepository });
const getProductImageUseCase = new GetProductImageUseCase({ productRepository, r2Storage });
const updateProductUseCase = new UpdateProductUseCase({ productRepository, r2Storage });
const deleteProductUseCase = new DeleteProductUseCase({ productRepository, r2Storage });

// Planogram UseCase Instances
const createPlanogramUseCase = new CreatePlanogramUseCase({
  planogramRepository,
  kioskRepository,
  productRepository,
});

const getAllPlanogramUseCase = new GetAllPlanogramUseCase({
  planogramRepository,
});

const getPlanogramByIdUseCase = new GetPlanogramByIdUseCase({
  planogramRepository,
});

const getActivePlanogramUseCase = new GetActivePlanogramUseCase({
  planogramRepository,
});

const updatePlanogramInventoryUseCase =
  new UpdatePlanogramInventoryUseCase({
    planogramRepository,
  });

// Transaction UseCase Instances
const createTransactionUseCase = new CreateTransactionUseCase({
  kioskRepository, planogramRepository, transactionRepository,
});
const getTransactionByIdUseCase = new GetTransactionByIdUseCase({ transactionRepository });
const getTransactionByKioskIdUseCase = new GetTransactionByKioskIdUseCase({ transactionRepository });
const getAllTransactionUseCase = new GetAllTransactionUseCase({ transactionRepository });
const recordDispensingReportUseCase = new RecordDispensingReportUseCase({
  kioskRepository, transactionRepository,
});
const exportTransactionsUseCase = new ExportTransactionsUseCase({
  transactionRepository, excelExporter: new TransactionExcelExporter(),
});

// Voucher UseCase Instances
const redeemVoucherUseCase = new RedeemVoucherUseCase({ voucherRepository });
const generateVoucherUseCase = new GenerateVoucherUseCase({ voucherRepository });
const createVoucherGroupUseCase = new CreateVoucherGroupUseCase({ voucherGroupRepository });
const getAllVoucherGroupUseCase = new GetAllVoucherGroupUseCase({ voucherGroupRepository });
const getVoucherGroupByIdUseCase = new GetVoucherGroupByIdUseCase({ voucherGroupRepository });
const updateVoucherGroupUseCase = new UpdateVoucherGroupUseCase({ voucherGroupRepository });
const updateVoucherGroupStatusUseCase = new UpdateVoucherGroupStatusUseCase({ voucherGroupRepository });

// Controller Instances
const userController = new UserController({
  createUserUseCase,
  getAllUserUseCase,
  getUserByIdUseCase,
  updateUserUseCase,
  updateUserStatusUseCase,
  updateUserGroupsUseCase,
  updateUserOwnerUseCase
});
const authController = new AuthController({
  loginUseCase, getUserByIdUseCase,
});
const voucherGroupController = new VoucherGroupController({
  createVoucherGroupUseCase,
  getAllVoucherGroupUseCase,
  getVoucherGroupByIdUseCase,
  updateVoucherGroupUseCase,
  updateVoucherGroupStatusUseCase,
});

const transactionController = new TransactionController({
  createTransactionUseCase,
  getTransactionByIdUseCase,
  getAllTransactionUseCase,
  getTransactionByKioskIdUseCase,
  recordDispensingReportUseCase,
  exportTransactionsUseCase
});

const kioskController = new KioskController({
  createKioskUseCase,
  getAllKioskUseCase,
  updateKioskTemplatePlanogramUseCase,
  getKioskTemplatePlanogramUseCase,
  updateKioskStatusUseCase,
});

const productController = new ProductController({
  createProductUseCase,
  getAllProductUseCase,
  getProductBySkuUseCase,
  getProductImageUseCase,
  updateProductUseCase,
  deleteProductUseCase,
});

const planogramController = new PlanogramController({
  createPlanogramUseCase,
  getAllPlanogramUseCase,
  getPlanogramByIdUseCase,
  getActivePlanogramUseCase,
  updatePlanogramInventoryUseCase,
});

const eventController = new EventController({
  redeemVoucherUseCase, generateVoucherUseCase
});

module.exports = {
  // Repositories
  kioskRepository,
  productRepository,
  planogramRepository,
  transactionRepository,
  voucherRepository,
  voucherGroupRepository,
  userRepository,

  // Storage
  r2Storage,

  // User
  createUserUseCase,
  getAllUserUseCase,
  getUserByIdUseCase,
  updateUserUseCase,
  updateUserStatusUseCase,
  updateUserGroupsUseCase,
  updateUserOwnerUseCase,

  // Auth
  loginUseCase,

  // Kiosk UseCases
  createKioskUseCase,
  getAllKioskUseCase,
  updateKioskTemplatePlanogramUseCase,
  getKioskTemplatePlanogramUseCase,
  updateKioskStatusUseCase,

  // Product UseCases
  createProductUseCase,
  getAllProductUseCase,
  getProductBySkuUseCase,
  getProductImageUseCase,
  updateProductUseCase,
  deleteProductUseCase,

  // Planogram UseCases
  createPlanogramUseCase,
  getAllPlanogramUseCase,
  getPlanogramByIdUseCase,
  getActivePlanogramUseCase,
  updatePlanogramInventoryUseCase,

  // Transaction UseCases
  createTransactionUseCase,
  getTransactionByIdUseCase,
  getAllTransactionUseCase,
  getTransactionByKioskIdUseCase,
  recordDispensingReportUseCase,
  exportTransactionsUseCase,

  // Voucher UseCases
  redeemVoucherUseCase,
  generateVoucherUseCase,

  // Voucher Group UseCases
  createVoucherGroupUseCase,
  getAllVoucherGroupUseCase,
  getVoucherGroupByIdUseCase,
  updateVoucherGroupUseCase,
  updateVoucherGroupStatusUseCase,

  // Controllers
  userController,
  authController,
  kioskController,
  productController,
  planogramController,
  transactionController,
  eventController,
  voucherGroupController,
};
