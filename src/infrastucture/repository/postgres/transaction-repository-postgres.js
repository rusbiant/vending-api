
const pool = require('../../database/postgres');

const {
  mapTransactionDBToModel,
  mapTransactionDetailDBToModel,
} = require('../../util/transaction');

const {
  NotFoundError,
  ConflictError,
  ValidationError,
} = require('../../../common/exception');

const TransactionRepository = require(
  '../../../domain/transaction/transaction-repository'
);

const EXPORT_MAX_ROWS = 50000;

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
        item.dispensed_quantity || 0,
        ),
        failedQuantity: Number(
        item.failed_quantity || 0,
        ),
        reportedQuantity:
        Number(item.dispensed_quantity || 0) +
        Number(item.failed_quantity || 0),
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

  async recordDispensingReport({
    transId,
    machineId,
    columnNumber,
    skuId,
    success,
    message = null,
    }) {
    const client = await this.pool.connect();

    try {
        await client.query('BEGIN');

        // 1. Lock transaction.
        const transactionResult = await client.query(
        `SELECT
            t.trans_id,
            t.kiosk_id,
            t.planogram_id,
            t.payment_status,
            t.transaction_status,
            k.machine_id
        FROM pandora.transaction t
        INNER JOIN pandora.kiosk k
            ON k.kiosk_id = t.kiosk_id
        WHERE t.trans_id = $1
        FOR UPDATE OF t`,
        [transId],
        );

        if (transactionResult.rowCount === 0) {
        throw new NotFoundError('TRANSACTION.NOT_FOUND');
        }

        const transaction = transactionResult.rows[0];

        // 2. Pastikan laporan berasal dari mesin transaksi.
        if (transaction.machine_id !== machineId) {
        throw new ConflictError(
            'TRANSACTION.MACHINE_MISMATCH',
        );
        }

        // 3. Transaksi harus sudah dibayar.
        if (transaction.payment_status !== 'paid') {
        throw new ConflictError(
            'TRANSACTION.PAYMENT_NOT_COMPLETED',
        );
        }

        if (
        !['pending', 'processing'].includes(
            transaction.transaction_status,
        )
        ) {
        throw new ConflictError(
            'TRANSACTION.NOT_AVAILABLE_FOR_DISPENSING',
        );
        }

        // 4. Lock detail berdasarkan kolom transaksi.
        const detailResult = await client.query(
        `SELECT *
        FROM pandora.transaction_detail
        WHERE trans_id = $1
            AND column_number = $2
        FOR UPDATE`,
        [transId, columnNumber],
        );

        if (detailResult.rowCount === 0) {
        throw new NotFoundError(
            'TRANSACTION.DETAIL_NOT_FOUND',
        );
        }

        const detail = detailResult.rows[0];

        if (detail.sku_id !== skuId) {
        throw new ConflictError(
            'TRANSACTION.PRODUCT_MISMATCH',
        );
        }

        const quantity = Number(detail.quantity);
        const currentDispensed = Number(
        detail.dispensed_quantity,
        );
        const currentFailed = Number(
        detail.failed_quantity,
        );

        const reportedQuantity =
        currentDispensed + currentFailed;

        // 5. Satu laporan hanya untuk satu unit.
        if (reportedQuantity >= quantity) {
        throw new ConflictError(
            'TRANSACTION.DISPENSING_REPORT_LIMIT_REACHED',
        );
        }

        let inventory = null;

        // 6. Kurangi inventory hanya jika berhasil
        //    dan transaksi menggunakan snapshot Planogram.
        if (success && transaction.planogram_id !== null) {
        const inventoryResult = await client.query(
            `UPDATE pandora.planogram_detail pd
            SET
            inventory = pd.inventory - 1,
            updated_at = CURRENT_TIMESTAMP
            FROM pandora.planogram pg
            WHERE pd.planogram_id = pg.planogram_id
            AND pg.planogram_id = $1
            AND pg.kiosk_id = $2
            AND pg.status = 'active'
            AND pd.column_number = $3
            AND pd.sku_id = $4
            AND pd.inventory > 0
            RETURNING pd.inventory`,
            [
            transaction.planogram_id,
            transaction.kiosk_id,
            columnNumber,
            skuId,
            ],
        );

        if (inventoryResult.rowCount === 0) {
            throw new ConflictError(
            'PLANOGRAM.INVENTORY_NOT_AVAILABLE_OR_PLANOGRAM_CHANGED',
            );
        }

        inventory = Number(
            inventoryResult.rows[0].inventory,
        );
        }

        // 7. Hitung jumlah sukses dan gagal setelah laporan.
        const newDispensed =
        currentDispensed + (success ? 1 : 0);

        const newFailed =
        currentFailed + (success ? 0 : 1);

        const newReported = newDispensed + newFailed;

        let dispensingStatus = 'processing';

        if (newReported === quantity) {
        if (newDispensed === quantity) {
            dispensingStatus = 'completed';
        } else if (newDispensed === 0) {
            dispensingStatus = 'failed';
        } else {
            dispensingStatus = 'partially_completed';
        }
        }

        // 8. Update transaction detail.
        const updatedDetailResult = await client.query(
        `UPDATE pandora.transaction_detail
        SET
            dispensed_quantity = $1,
            failed_quantity = $2,
            dispensing_status = $3,
            dispensing_at = CURRENT_TIMESTAMP,
            dispensing_message = CASE
            WHEN $4::boolean = FALSE THEN $5
            ELSE dispensing_message
            END
        WHERE transaction_detail_id = $6
        RETURNING *`,
        [
            newDispensed,
            newFailed,
            dispensingStatus,
            success,
            message,
            detail.transaction_detail_id,
        ],
        );

        // 9. Hitung progres seluruh transaction detail.
        const aggregateResult = await client.query(
        `SELECT
            COALESCE(SUM(quantity), 0)::INTEGER AS total_quantity,
            COALESCE(SUM(dispensed_quantity), 0)::INTEGER
            AS total_dispensed,
            COALESCE(SUM(failed_quantity), 0)::INTEGER
            AS total_failed
        FROM pandora.transaction_detail
        WHERE trans_id = $1`,
        [transId],
        );

        const aggregate = aggregateResult.rows[0];

        const totalQuantity = Number(
        aggregate.total_quantity,
        );

        const totalDispensed = Number(
        aggregate.total_dispensed,
        );

        const totalFailed = Number(
        aggregate.total_failed,
        );

        const totalReported =
        totalDispensed + totalFailed;

        let transactionStatus = 'pending';

        if (totalReported > 0 && totalReported < totalQuantity) {
        transactionStatus = 'processing';
        } else if (totalReported === totalQuantity) {
        if (totalDispensed === totalQuantity) {
            transactionStatus = 'completed';
        } else if (totalDispensed === 0) {
            transactionStatus = 'failed';
        } else {
            transactionStatus = 'partially_completed';
        }
        }

        // 10. Update transaction header.
        await client.query(
        `UPDATE pandora.transaction
        SET
            transaction_status = $1,
            updated_at = CURRENT_TIMESTAMP
        WHERE trans_id = $2`,
        [transactionStatus, transId],
        );

        const updatedDetail = updatedDetailResult.rows[0];

        await client.query('COMMIT');

        return {
        transId,
        columnNumber: Number(updatedDetail.column_number),
        skuId: updatedDetail.sku_id,

        quantity,

        success,
        dispensingStatus: updatedDetail.dispensing_status,
        dispensedQuantity: Number(
            updatedDetail.dispensed_quantity,
        ),
        failedQuantity: Number(
            updatedDetail.failed_quantity,
        ),
        reportedQuantity: newReported,

        transactionStatus,

        inventory,
        message: updatedDetail.dispensing_message,
        dispensingAt: updatedDetail.dispensing_at,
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

  async findByKioskId(kioskId) {
    // Pastikan Kiosk tersedia.
    const kioskResult = await this.pool.query(
      `SELECT kiosk_id, machine_id
      FROM pandora.kiosk
      WHERE kiosk_id = $1
      LIMIT 1`,
      [kioskId]
    );

    if (kioskResult.rowCount === 0) {
      throw new NotFoundError('KIOSK.NOT_FOUND');
    }

    const kiosk = kioskResult.rows[0];

    // Ambil seluruh transaksi milik Kiosk.
    const transactionResult = await this.pool.query(
      `SELECT *
      FROM pandora.transaction
      WHERE kiosk_id = $1
      ORDER BY created_at DESC`,
      [kioskId]
    );

    if (transactionResult.rowCount === 0) {
      return [];
    }

    const transactions = transactionResult.rows;
    const transIds = transactions.map((item) => item.trans_id);

    // Ambil seluruh detail transaksi sekaligus.
    const detailResult = await this.pool.query(
      `SELECT *
      FROM pandora.transaction_detail
      WHERE trans_id = ANY($1::varchar[])
      ORDER BY trans_id, column_number ASC`,
      [transIds]
    );

    // Kelompokkan detail berdasarkan trans_id.
    const detailsMap = new Map();

    for (const item of detailResult.rows) {
      if (!detailsMap.has(item.trans_id)) {
        detailsMap.set(item.trans_id, []);
      }

      detailsMap.get(item.trans_id).push({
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
        failedQuantity: Number(
          item.failed_quantity || 0
        ),
        reportedQuantity:
          Number(item.dispensed_quantity || 0) +
          Number(item.failed_quantity || 0),
        dispensingAt: item.dispensing_at,
        dispensingMessage: item.dispensing_message,
      });
    }

    return transactions.map((transaction) => ({
      transId: transaction.trans_id,
      kioskId: transaction.kiosk_id,
      machineId: kiosk.machine_id,
      planogramId:
        transaction.planogram_id === null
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
      items: detailsMap.get(transaction.trans_id) || [],
    }));
  }

  async findAll() {
    const transactionResult = await this.pool.query(
      `SELECT
        t.*,
        k.kiosk_name
      FROM pandora.transaction t
      LEFT JOIN pandora.kiosk k
        ON k.kiosk_id = t.kiosk_id
      ORDER BY t.created_at DESC`,
    );

    if (transactionResult.rowCount === 0) {
      return [];
    }

    const transactions = transactionResult.rows;
    const transIds = transactions.map((item) => item.trans_id);

    // Ambil seluruh detail transaksi sekaligus.
    const detailResult = await this.pool.query(
      `SELECT *
      FROM pandora.transaction_detail
      WHERE trans_id = ANY($1::varchar[])
      ORDER BY trans_id, column_number ASC`,
      [transIds],
    );

    // Kelompokkan detail berdasarkan trans_id.
    const detailsMap = new Map();

    for (const item of detailResult.rows) {
      if (!detailsMap.has(item.trans_id)) {
        detailsMap.set(item.trans_id, []);
      }

      detailsMap.get(item.trans_id).push(item);   // <- tanpa mapTransactionDetailDBToModel
    }

    // Mapping transaksi beserta detail.
    return transactions.map((transaction) =>
      mapTransactionDBToModel(
        transaction,
        detailsMap.get(transaction.trans_id) || [],
      ),
    );
  }

  async findAllForExport({ from, to, kioskId, paymentMethod, transactionStatus }) {
    const params = [from, to];
    const conditions = [
      't.created_at >= $1::date',
      "t.created_at < ($2::date + INTERVAL '1 day')",
      "t.payment_status IN ('paid', 'settlement')",   // <- tetap, bukan parameter
    ];

    if (kioskId) {
      params.push(kioskId);
      conditions.push(`t.kiosk_id = $${params.length}`);
    }

    if (paymentMethod) {
      params.push(paymentMethod);
      conditions.push(`t.payment_method = $${params.length}`);
    }

    if (transactionStatus) {
      params.push(transactionStatus);
      conditions.push(`t.transaction_status = $${params.length}`);
    }

    params.push(EXPORT_MAX_ROWS + 1);

    const result = await this.pool.query(
      `SELECT
         t.trans_id,
         to_char(t.created_at, 'YYYY-MM-DD HH24:MI:SS') AS created_at_text,
         k.machine_id, k.kiosk_name, k.location,
         t.payment_method, t.payment_status, t.transaction_status,
         t.total_amount, t.voucher_amount, t.remaining_amount,
         d.column_number, d.sku_id, d.product_name, d.price, d.quantity,
         d.subtotal, d.dispensed_quantity, d.failed_quantity,
         d.dispensing_status, d.dispensing_message
       FROM pandora.transaction t
       INNER JOIN pandora.kiosk k ON k.kiosk_id = t.kiosk_id
       LEFT JOIN pandora.transaction_detail d ON d.trans_id = t.trans_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY t.created_at ASC, t.trans_id ASC, d.column_number ASC
       LIMIT $${params.length}`,
      params,
    );

    if (result.rowCount > EXPORT_MAX_ROWS) {
      throw new ValidationError(
        `Export exceeds ${EXPORT_MAX_ROWS} rows, please narrow the date range or filters`,
      );
    }

    const byTransId = new Map();

    for (const row of result.rows) {
      let trx = byTransId.get(row.trans_id);

      if (!trx) {
        trx = {
          transId: row.trans_id,
          createdAt: row.created_at_text,
          machineId: row.machine_id,
          kioskName: row.kiosk_name,
          location: row.location,
          paymentMethod: row.payment_method,
          paymentStatus: row.payment_status,
          transactionStatus: row.transaction_status,
          totalAmount: Number(row.total_amount),
          voucherAmount: Number(row.voucher_amount),
          remainingAmount: Number(row.remaining_amount),
          items: [],
        };
        byTransId.set(row.trans_id, trx);
      }

      if (row.column_number !== null) {
        trx.items.push({
          columnNumber: Number(row.column_number),
          skuId: row.sku_id,
          productName: row.product_name,
          price: Number(row.price),
          quantity: Number(row.quantity),
          subtotal: Number(row.subtotal),
          dispensedQuantity: Number(row.dispensed_quantity),
          failedQuantity: Number(row.failed_quantity),
          dispensingStatus: row.dispensing_status,
          dispensingMessage: row.dispensing_message,
        });
      }
    }

    return [...byTransId.values()];
  }

}

module.exports = TransactionRepositoryPostgres;
