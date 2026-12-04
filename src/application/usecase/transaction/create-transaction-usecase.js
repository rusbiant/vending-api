const { NotFoundError } = require('../../../common/exception');

class CreateTransactionUseCase {
  constructor({
    kioskRepository,
    planogramRepository,
    transactionRepository,
  }) {
    this.kioskRepository = kioskRepository;
    this.planogramRepository = planogramRepository;
    this.transactionRepository = transactionRepository;
  }

  async execute(data) {
    this.validateRequest(data);

    const machineId = data.machineId.trim();
    const paymentMethod = data.paymentMethod.trim().toLowerCase();

    // 1. Cari kiosk berdasarkan machine ID.
    const kiosk = await this.kioskRepository.findByMachineId(
      machineId
    );

    if (!kiosk) {
      throw new NotFoundError('KIOSK.NOT_FOUND');
    }

    // 2. Validasi metode pembayaran dari konfigurasi kiosk.
    const paymentMethods = kiosk.paymentMethod || {};

    if (paymentMethods[paymentMethod] !== true) {
      throw new Error(
        'TRANSACTION.PAYMENT_METHOD_NOT_AVAILABLE'
      );
    }

    // 3. Ambil planogram aktif.
    const planogram = await this.planogramRepository.findActiveByKiosk(
      kiosk.kioskId
    );

    if (!planogram) {
      throw new NotFoundError('PLANOGRAM.NOT_FOUND');
    }

    // 4. Validasi produk berdasarkan kolom planogram.
    const detailsByColumn = new Map(
      planogram.details.map((detail) => [
        detail.columnNumber,
        detail,
      ])
    );

    const requestedColumns = new Set();
    const transactionDetails = [];

    let totalCents = 0;

    for (const item of data.items) {
      const columnNumber = Number(item.columnNumber);
      const quantity = Number(item.quantity);

      if (
        !Number.isInteger(columnNumber) ||
        columnNumber < 1
      ) {
        throw new Error(
          'TRANSACTION.INVALID_COLUMN_NUMBER'
        );
      }

      if (
        !Number.isInteger(quantity) ||
        quantity < 1
      ) {
        throw new Error(
          'TRANSACTION.INVALID_QUANTITY'
        );
      }

      if (requestedColumns.has(columnNumber)) {
        throw new Error(
          'TRANSACTION.DUPLICATE_COLUMN'
        );
      }

      requestedColumns.add(columnNumber);

      const planogramDetail = detailsByColumn.get(
        columnNumber
      );

      if (!planogramDetail) {
        throw new Error(
          'TRANSACTION.COLUMN_NOT_FOUND'
        );
      }

      if (planogramDetail.skuId !== item.skuId) {
        throw new Error(
          'TRANSACTION.PRODUCT_MISMATCH'
        );
      }

      if (quantity > planogramDetail.inventory) {
        throw new Error(
          'TRANSACTION.INSUFFICIENT_INVENTORY'
        );
      }

      const priceCents = this.toCents(
        planogramDetail.price
      );

      const subtotalCents = priceCents * quantity;

      if (!Number.isSafeInteger(subtotalCents)) {
        throw new Error(
          'TRANSACTION.INVALID_SUBTOTAL'
        );
      }

      totalCents += subtotalCents;

      transactionDetails.push({
        columnNumber,
        skuId: planogramDetail.skuId,
        productName: planogramDetail.productName,
        price: this.fromCents(priceCents),
        quantity,
        subtotal: this.fromCents(subtotalCents),
      });
    }

    if (!Number.isSafeInteger(totalCents)) {
      throw new Error(
        'TRANSACTION.INVALID_TOTAL_AMOUNT'
      );
    }

    // 5. Simpan transaksi.
    // Repository bertanggung jawab membuat transId,
    // sequence, dan menyimpan header + detail secara atomik.
    return this.transactionRepository.create({
      machineId,
      kioskId: kiosk.kioskId,
      paymentMethod,
      totalAmount: this.fromCents(totalCents),
      paymentStatus: 'pending',
      transactionStatus: 'pending',
      voucherAmount: 0,
      remainingAmount: this.fromCents(totalCents),
      items: transactionDetails,
    });
  }

  validateRequest(data) {
    if (!data || typeof data !== 'object') {
      throw new Error('TRANSACTION.INVALID_REQUEST');
    }

    if (
      typeof data.machineId !== 'string' ||
      !data.machineId.trim()
    ) {
      throw new Error('TRANSACTION.INVALID_MACHINE_ID');
    }

    if (
      typeof data.paymentMethod !== 'string' ||
      !data.paymentMethod.trim()
    ) {
      throw new Error(
        'TRANSACTION.INVALID_PAYMENT_METHOD'
      );
    }

    if (!Array.isArray(data.items) || data.items.length === 0) {
      throw new Error('TRANSACTION.ITEMS_REQUIRED');
    }

    for (const item of data.items) {
      if (
        !item ||
        typeof item.skuId !== 'string' ||
        !item.skuId.trim()
      ) {
        throw new Error('TRANSACTION.INVALID_SKU_ID');
      }

      if (
        item.columnNumber === undefined ||
        item.quantity === undefined
      ) {
        throw new Error(
          'TRANSACTION.INVALID_TRANSACTION_ITEM'
        );
      }
    }
  }

  toCents(value) {
    const amount = Number(value);

    if (!Number.isFinite(amount) || amount < 0) {
      throw new Error('TRANSACTION.INVALID_PRICE');
    }

    return Math.round(amount * 100);
  }

  fromCents(value) {
    return value / 100;
  }
}

module.exports = CreateTransactionUseCase;