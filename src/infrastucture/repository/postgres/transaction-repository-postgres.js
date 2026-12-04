
const pool = require('../../database/postgres');

const TransactionRepository = require(
  '../../../domain/transaction/transaction-repository'
);

class TransactionRepositoryPostgres extends TransactionRepository {
  constructor(database = pool) {
    super();
    this.pool = database;
  }

  getJakartaDate(date = new Date()) {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Jakarta',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(date);

    const values = Object.fromEntries(
      parts.map((part) => [part.type, part.value])
    );

    return {
      date: `${values.year}-${values.month}-${values.day}`,
      dateCode: `${values.year}${values.month}${values.day}`,
    };
  }

  async create(data) {
    const client = await this.pool.connect();

    try {
      await client.query('BEGIN');

      const { date, dateCode } = this.getJakartaDate();

      // Generate sequence per machine per tanggal Jakarta.
      const sequenceResult = await client.query(
        `INSERT INTO pandora.transaction_sequence (
          machine_id,
          transaction_date,
          last_sequence
        )
        VALUES ($1, $2, 1)
        ON CONFLICT (machine_id, transaction_date)
        DO UPDATE SET
          last_sequence =
            pandora.transaction_sequence.last_sequence + 1,
          updated_at = CURRENT_TIMESTAMP
        WHERE pandora.transaction_sequence.last_sequence < 999999
        RETURNING last_sequence`,
        [data.machineId, date]
      );

      if (sequenceResult.rowCount === 0) {
        throw new Error(
          'TRANSACTION.SEQUENCE_LIMIT_REACHED'
        );
      }

      const sequence = String(
        sequenceResult.rows[0].last_sequence
      ).padStart(6, '0');

      const transId = `${data.machineId}${dateCode}${sequence}`;

      // Simpan transaction header.
      const transactionResult = await client.query(
        `INSERT INTO pandora.transaction (
          trans_id,
          kiosk_id,
          planogram_id,
          total_amount,
          payment_method,
          payment_status,
          transaction_status,
          voucher_amount,
          remaining_amount
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        RETURNING *`,
        [
          transId,
          data.kioskId,
          data.planogramId ?? null,
          data.totalAmount,
          data.paymentMethod,
          data.paymentStatus || 'pending',
          data.transactionStatus || 'pending',
          data.voucherAmount ?? 0,
          data.remainingAmount ?? data.totalAmount,
        ]
      );

      // Simpan transaction details sebagai snapshot.
      const savedDetails = [];

      for (const item of data.items) {
        const detailResult = await client.query(
          `INSERT INTO pandora.transaction_detail (
            trans_id,
            column_number,
            sku_id,
            product_name,
            price,
            quantity,
            subtotal
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7)
          RETURNING *`,
          [
            transId,
            item.columnNumber,
            item.skuId,
            item.productName,
            item.price,
            item.quantity,
            item.subtotal,
          ]
        );

        savedDetails.push(detailResult.rows[0]);
      }

      await client.query('COMMIT');

      const transaction = transactionResult.rows[0];

      return {
        transId: transaction.trans_id,
        kioskId: transaction.kiosk_id,
        machineId: data.machineId,
        planogramId: transaction.planogram_id === null
          ? null
          : Number(transaction.planogram_id),
        totalAmount: Number(transaction.total_amount),
        paymentMethod: transaction.payment_method,
        paymentStatus: transaction.payment_status,
        transactionStatus: transaction.transaction_status,
        voucherAmount: Number(transaction.voucher_amount),
        remainingAmount: Number(transaction.remaining_amount),
        createdAt: transaction.created_at,
        items: savedDetails.map((item) => ({
          transactionDetailId: Number(
            item.transaction_detail_id
          ),
          columnNumber: Number(item.column_number),
          skuId: item.sku_id,
          productName: item.product_name,
          price: Number(item.price),
          quantity: Number(item.quantity),
          subtotal: Number(item.subtotal),
        })),
      };
    } catch (error) {
      try {
        await client.query('ROLLBACK');
      } catch (rollbackError) {
        // Pertahankan error utama.
      }

      throw error;
    } finally {
      client.release();
    }
  }

  async findById(transId) {
    const transactionResult = await this.pool.query(
      `SELECT *
       FROM pandora.transaction
       WHERE trans_id = $1
       LIMIT 1`,
      [transId]
    );

    if (transactionResult.rowCount === 0) {
      return null;
    }

    const transaction = transactionResult.rows[0];

    const detailResult = await this.pool.query(
      `SELECT *
       FROM pandora.transaction_detail
       WHERE trans_id = $1
       ORDER BY column_number ASC`,
      [transId]
    );

    return {
      transId: transaction.trans_id,
      kioskId: transaction.kiosk_id,
      planogramId: transaction.planogram_id === null
        ? null
        : Number(transaction.planogram_id),
      totalAmount: Number(transaction.total_amount),
      paymentMethod: transaction.payment_method,
      paymentStatus: transaction.payment_status,
      transactionStatus: transaction.transaction_status,
      voucherAmount: Number(transaction.voucher_amount),
      remainingAmount: Number(transaction.remaining_amount),
      createdAt: transaction.created_at,
      updatedAt: transaction.updated_at,
      items: detailResult.rows.map((item) => ({
        transactionDetailId: Number(
          item.transaction_detail_id
        ),
        columnNumber: Number(item.column_number),
        skuId: item.sku_id,
        productName: item.product_name,
        price: Number(item.price),
        quantity: Number(item.quantity),
        subtotal: Number(item.subtotal),
        dispensingStatus: item.dispensing_status,
        dispensedQuantity: Number(
          item.dispensed_quantity || 0
        ),
        dispensingAt: item.dispensing_at,
        dispensingMessage: item.dispensing_message,
      })),
    };
  }

  async updateStatus(transId, transactionStatus) {
    const result = await this.pool.query(
      `UPDATE pandora.transaction
       SET
         transaction_status = $1,
         updated_at = CURRENT_TIMESTAMP
       WHERE trans_id = $2
       RETURNING *`,
      [transactionStatus, transId]
    );

    return result.rows[0] || null;
  }
}

module.exports = TransactionRepositoryPostgres;
