
const {
  NotFoundError,
  InvariantError,
} = require('../../../common/exception');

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

    const kiosk = await this.kioskRepository.findByMachineId(
      machineId
    );

    if (!kiosk) {
      throw new NotFoundError('KIOSK.NOT_FOUND');
    }

    if (kiosk.isActive === false) {
      throw new InvariantError('KIOSK.INACTIVE');
    }

    const paymentMethods = kiosk.paymentMethod || {};

    if (paymentMethods[paymentMethod] !== true) {
      throw new InvariantError(
        'TRANSACTION.PAYMENT_METHOD_NOT_ACTIVATED'
      );
    }

    const planogram =
      await this.planogramRepository.findActiveByKiosk(
        kiosk.kioskId
      );

    const hasActivePlanogram = Boolean(planogram);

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

    for (const item of data.items) {
      const columnNumber = Number(item.columnNumber);
      const quantity = Number(item.quantity);

      if (
        !Number.isInteger(columnNumber) ||
        columnNumber < 1
      ) {
        throw new InvariantError(
          'TRANSACTION.INVALID_COLUMN_NUMBER'
        );
      }

      if (
        !Number.isInteger(quantity) ||
        quantity < 1
      ) {
        throw new InvariantError(
          'TRANSACTION.INVALID_QUANTITY'
        );
      }

      if (requestedColumns.has(columnNumber)) {
        throw new InvariantError(
          'TRANSACTION.DUPLICATE_COLUMN'
        );
      }

      requestedColumns.add(columnNumber);

      let skuId = null;
      let productName = null;
      let price;

      if (hasActivePlanogram) {
        // MODE 1: BACKEND PLANOGRAM

        const planogramDetail =
          detailsByColumn.get(columnNumber);

        if (!planogramDetail) {
          throw new InvariantError(
            'TRANSACTION.COLUMN_NOT_FOUND'
          );
        }

        if (
          quantity > Number(planogramDetail.inventory)
        ) {
          throw new InvariantError(
            'TRANSACTION.INSUFFICIENT_INVENTORY'
          );
        }

        skuId = planogramDetail.skuId ?? null;
        productName = planogramDetail.productName ?? null;
        price = planogramDetail.price;
      } else {
        // MODE 2: MACHINE SNAPSHOT

        skuId = item.skuId || null;

        productName =
          typeof item.productName === 'string' &&
          item.productName.trim()
            ? item.productName.trim()
            : null;

        price = item.price;
      }

      const priceCents = this.toCents(price);

      if (priceCents <= 0) {
        throw new InvariantError(
          'TRANSACTION.INVALID_PRICE'
        );
      }

      const subtotalCents = priceCents * quantity;

      if (!Number.isSafeInteger(subtotalCents)) {
        throw new InvariantError(
          'TRANSACTION.INVALID_SUBTOTAL'
        );
      }

      totalCents += subtotalCents;

      if (!Number.isSafeInteger(totalCents)) {
        throw new InvariantError(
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
      throw new InvariantError(
        'TRANSACTION.INVALID_REQUEST'
      );
    }

    if (
      typeof data.machineId !== 'string' ||
      !data.machineId.trim()
    ) {
      throw new InvariantError(
        'TRANSACTION.INVALID_MACHINE_ID'
      );
    }

    if (
      typeof data.paymentMethod !== 'string' ||
      !data.paymentMethod.trim()
    ) {
      throw new InvariantError(
        'TRANSACTION.INVALID_PAYMENT_METHOD'
      );
    }

    if (
      !Array.isArray(data.items) ||
      data.items.length === 0
    ) {
      throw new InvariantError(
        'TRANSACTION.ITEMS_REQUIRED'
      );
    }

    for (const item of data.items) {
      if (!item || typeof item !== 'object') {
        throw new InvariantError(
          'TRANSACTION.INVALID_TRANSACTION_ITEM'
        );
      }

      if (
        item.columnNumber === undefined ||
        item.columnNumber === null ||
        item.price === undefined ||
        item.price === null ||
        item.quantity === undefined ||
        item.quantity === null
      ) {
        throw new InvariantError(
          'TRANSACTION.INVALID_TRANSACTION_ITEM'
        );
      }
    }
  }

  toCents(value) {
    const amount = Number(value);

    if (
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      throw new InvariantError(
        'TRANSACTION.INVALID_PRICE'
      );
    }

    const cents = Math.round(amount * 100);

    if (
      Math.abs(amount * 100 - cents) > 0.000001
    ) {
      throw new InvariantError(
        'TRANSACTION.INVALID_PRICE_PRECISION'
      );
    }

    return cents;
  }

  fromCents(value) {
    return value / 100;
  }
}

module.exports = CreateTransactionUseCase;
