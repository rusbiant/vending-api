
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

    // 2. Validasi metode pembayaran.
    const paymentMethods = kiosk.paymentMethod || {};

    if (paymentMethods[paymentMethod] !== true) {
      throw new Error(
        'TRANSACTION.PAYMENT_METHOD_NOT_AVAILABLE'
      );
    }

    // 3. Cari planogram aktif.
    // Planogram tidak wajib tersedia.
    const planogram =
      await this.planogramRepository.findActiveByKiosk(
        kiosk.kioskId
      );

    const hasActivePlanogram = Boolean(planogram);

    // Simpan ID planogram sebagai snapshot referensi.
    const planogramId = hasActivePlanogram
      ? planogram.planogramId
      : null;

    const detailsByColumn = new Map(
      (planogram?.details || []).map((detail) => [
        Number(detail.columnNumber),
        detail,
      ])
    );

    const requestedColumns = new Set();
    const transactionDetails = [];

    let totalCents = 0;

    // 4. Validasi dan buat snapshot transaction detail.
    for (const item of data.items) {
      const columnNumber = Number(item.columnNumber);
      const quantity = Number(item.quantity);
      const skuId = item.skuId.trim();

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

      let productName;
      let price;

      if (hasActivePlanogram) {
        // ==========================================
        // MODE 1: BACKEND PLANOGRAM
        // ==========================================

        const planogramDetail =
          detailsByColumn.get(columnNumber);

        if (!planogramDetail) {
          throw new Error(
            'TRANSACTION.COLUMN_NOT_FOUND'
          );
        }

        if (planogramDetail.skuId !== skuId) {
          throw new Error(
            'TRANSACTION.PRODUCT_MISMATCH'
          );
        }

        if (
          quantity > Number(planogramDetail.inventory)
        ) {
          throw new Error(
            'TRANSACTION.INSUFFICIENT_INVENTORY'
          );
        }

        // Abaikan productName dan price dari mesin.
        productName = planogramDetail.productName;
        price = planogramDetail.price;
      } else {
        // ==========================================
        // MODE 2: MACHINE SNAPSHOT
        // ==========================================

        if (
          typeof item.productName !== 'string' ||
          !item.productName.trim()
        ) {
          throw new Error(
            'TRANSACTION.INVALID_PRODUCT_NAME'
          );
        }

        if (
          item.price === undefined ||
          item.price === null
        ) {
          throw new Error(
            'TRANSACTION.INVALID_PRICE'
          );
        }

        // Gunakan data produk yang dikirim mesin.
        productName = item.productName.trim();
        price = item.price;
      }

      const priceCents = this.toCents(price);

      const subtotalCents = priceCents * quantity;

      if (!Number.isSafeInteger(subtotalCents)) {
        throw new Error(
          'TRANSACTION.INVALID_SUBTOTAL'
        );
      }

      totalCents += subtotalCents;

      if (!Number.isSafeInteger(totalCents)) {
        throw new Error(
          'TRANSACTION.INVALID_TOTAL_AMOUNT'
        );
      }

      transactionDetails.push({
        columnNumber,
        skuId,
        productName,
        price: this.fromCents(priceCents),
        quantity,
        subtotal: this.fromCents(subtotalCents),
      });
    }

    // 5. Simpan transaksi.
    return this.transactionRepository.create({
      machineId,
      kioskId: kiosk.kioskId,
      planogramId,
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
      throw new Error(
        'TRANSACTION.INVALID_MACHINE_ID'
      );
    }

    if (
      typeof data.paymentMethod !== 'string' ||
      !data.paymentMethod.trim()
    ) {
      throw new Error(
        'TRANSACTION.INVALID_PAYMENT_METHOD'
      );
    }

    if (
      !Array.isArray(data.items) ||
      data.items.length === 0
    ) {
      throw new Error('TRANSACTION.ITEMS_REQUIRED');
    }

    for (const item of data.items) {
      if (
        !item ||
        typeof item.skuId !== 'string' ||
        !item.skuId.trim()
      ) {
        throw new Error(
          'TRANSACTION.INVALID_SKU_ID'
        );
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

    if (
      !Number.isFinite(amount) ||
      amount < 0
    ) {
      throw new Error(
        'TRANSACTION.INVALID_PRICE'
      );
    }

    return Math.round(amount * 100);
  }

  fromCents(value) {
    return value / 100;
  }
}

module.exports = CreateTransactionUseCase;
