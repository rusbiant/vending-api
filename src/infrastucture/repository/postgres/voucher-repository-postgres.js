
const pool = require('../../database/postgres');
const { randomBytes } = require('node:crypto');

const VoucherRepository = require('../../../domain/voucher/voucher-repository');

const {
  NotFoundError,
  ConflictError,
} = require('../../../common/exception');

class VoucherRepositoryPostgres extends VoucherRepository {
  constructor(database = pool) {
    super();
    this.pool = database;
  }

  toCents(value) {
    const amount = Number(value);

    if (!Number.isFinite(amount) || amount < 0) {
      throw new Error('VOUCHER.INVALID_AMOUNT');
    }

    return Math.round(amount * 100);
  }

  fromCents(value) {
    return value / 100;
  }


  generateCode(prefix = '') {
    // 96-bit random value, encoded as uppercase hexadecimal.
    const randomPart = randomBytes(12)
      .toString('hex')
      .toUpperCase();

    return prefix
      ? `${prefix}-${randomPart}`
      : randomPart;
  }

  async lockActiveVoucherGroup(client, voucherGroupId) {
    const result = await client.query(
      `SELECT
         voucher_group_id,
         status
       FROM pandora.voucher_group
       WHERE voucher_group_id = $1
       FOR UPDATE`,
      [voucherGroupId]
    );

    if (result.rowCount === 0) {
      throw new NotFoundError(
        'VOUCHER_GROUP.NOT_FOUND'
      );
    }

    if (result.rows[0].status !== 'active') {
      throw new ConflictError(
        'VOUCHER_GROUP.INACTIVE'
      );
    }
  }

  mapGeneratedVoucher(row) {
    return {
      voucherId: Number(row.voucher_id),
      voucherGroupId: Number(row.voucher_group_id),
      voucherCode: row.voucher_code,
      amount: Number(row.amount),
      status: row.status,
      expiredAt: row.expired_at,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  async generate({
    voucherGroupId,
    prefix = '',
    expiredAt = null,
    denominations,
  }) {
    const client = await this.pool.connect();
    const generatedVouchers = [];

    try {
      await client.query('BEGIN');

      // Pastikan group tersedia dan masih aktif.
      // Row lock juga mencegah perubahan status group
      // berlangsung bersamaan dengan proses generate.
      await this.lockActiveVoucherGroup(
        client,
        voucherGroupId
      );

      for (const denomination of denominations) {
        for (
          let index = 0;
          index < denomination.quantity;
          index += 1
        ) {
          let insertedVoucher = null;

          // Retry jika terjadi collision kode voucher.
          for (let attempt = 0; attempt < 5; attempt += 1) {
            const voucherCode = this.generateCode(prefix);

            const result = await client.query(
              `INSERT INTO pandora.voucher (
                 voucher_group_id,
                 voucher_code,
                 amount,
                 status,
                 expired_at
               )
               VALUES ($1, $2, $3, 'active', $4)
               ON CONFLICT (voucher_code) DO NOTHING
               RETURNING *`,
              [
                voucherGroupId,
                voucherCode,
                denomination.amount,
                expiredAt,
              ]
            );

            if (result.rowCount > 0) {
              insertedVoucher = result.rows[0];
              break;
            }
          }

          if (!insertedVoucher) {
            throw new ConflictError(
              'VOUCHER.CODE_GENERATION_FAILED'
            );
          }

          generatedVouchers.push(
            this.mapGeneratedVoucher(insertedVoucher)
          );
        }
      }

      await client.query('COMMIT');

      return {
        voucherGroupId,
        totalGenerated: generatedVouchers.length,
        vouchers: generatedVouchers,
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


  async findByCode(voucherCode) {
    const result = await this.pool.query(
      `SELECT
         voucher_id,
         voucher_group_id,
         voucher_code,
         amount,
         status,
         expired_at
       FROM pandora.voucher
       WHERE voucher_code = $1
       LIMIT 1`,
      [voucherCode]
    );

    if (!result.rows[0]) {
      return null;
    }

    const row = result.rows[0];

    return {
      voucherId: Number(row.voucher_id),
      voucherGroupId: Number(row.voucher_group_id),
      voucherCode: row.voucher_code,
      amount: Number(row.amount),
      status: row.status,
      expiredAt: row.expired_at,
    };
  }

  async redeem({ machineId, transId, voucherCode }) {
    const client = await this.pool.connect();

    try {
      await client.query('BEGIN');

      // 1. Lock transaksi agar dua redemption tidak
      //    mengubah nominal transaksi secara bersamaan.
      const transactionResult = await client.query(
        `SELECT
            t.*,
            k.machine_id,
            k.payment_method AS kiosk_payment_methods
            FROM pandora.transaction t
            INNER JOIN pandora.kiosk k
            ON k.kiosk_id = t.kiosk_id
            WHERE t.trans_id = $1
            FOR UPDATE OF t`,
        [transId]
      );

      if (transactionResult.rowCount === 0) {
        throw new NotFoundError('TRANSACTION.NOT_FOUND');
      }

      const transaction = transactionResult.rows[0];

      // 2. Pastikan transaksi berasal dari mesin yang benar.
      if (transaction.machine_id !== machineId) {
        throw new ConflictError(
          'TRANSACTION.MACHINE_MISMATCH'
        );
      }

      const kioskPaymentMethods =
        transaction.kiosk_payment_methods || {};

        if (kioskPaymentMethods.voucher !== true) {
        throw new ConflictError(
            'VOUCHER.NOT_AVAILABLE_FOR_KIOSK'
        );
      }

      // 3. Voucher hanya dapat digunakan selama transaksi
      //    masih menunggu pembayaran.
      if (
        transaction.payment_status !== 'pending' ||
        transaction.transaction_status !== 'pending'
      ) {
        throw new ConflictError(
          'TRANSACTION.NOT_AVAILABLE_FOR_VOUCHER'
        );
      }

      const totalCents = this.toCents(
        transaction.total_amount
      );

      const currentVoucherCents = this.toCents(
        transaction.voucher_amount
      );

      const remainingCents = this.toCents(
        transaction.remaining_amount
      );

      if (remainingCents <= 0) {
        throw new ConflictError(
          'TRANSACTION.ALREADY_PAID'
        );
      }

      // 4. Lock voucher.
      const voucherResult = await client.query(
        `SELECT
           v.*,
           vg.status AS voucher_group_status,
           (
             v.expired_at IS NOT NULL
             AND v.expired_at <= CURRENT_TIMESTAMP
           ) AS is_expired,
           EXISTS (
             SELECT 1
             FROM pandora.kiosk_voucher_group kvg
             WHERE kvg.kiosk_id = $2
               AND kvg.voucher_group_id = v.voucher_group_id
           ) AS assigned_to_kiosk
         FROM pandora.voucher v
         INNER JOIN pandora.voucher_group vg
           ON vg.voucher_group_id = v.voucher_group_id
         WHERE v.voucher_code = $1
         FOR UPDATE OF v`,
        [voucherCode, transaction.kiosk_id]
      );

      if (voucherResult.rowCount === 0) {
        throw new NotFoundError('Voucher Not Valid');
      }

      const voucher = voucherResult.rows[0];

      // 5. Validasi status voucher.
      if (voucher.status !== 'active') {
        throw new ConflictError(
          voucher.status === 'redeemed'
            ? 'VOUCHER.ALREADY_REDEEMED'
            : 'VOUCHER.INACTIVE'
        );
      }

      if (voucher.is_expired) {
        throw new ConflictError('VOUCHER.EXPIRED');
      }

      if (voucher.voucher_group_status !== 'active') {
        throw new ConflictError(
          'VOUCHER.GROUP_INACTIVE'
        );
      }

      if (!voucher.assigned_to_kiosk) {
        throw new ConflictError(
          'VOUCHER.NOT_AVAILABLE_FOR_KIOSK'
        );
      }

      // 6. Hitung nilai yang digunakan dan yang hangus.
      const voucherCents = this.toCents(voucher.amount);

      const appliedCents = Math.min(
        voucherCents,
        remainingCents
      );

      const forfeitedCents =
        voucherCents - appliedCents;

      const newVoucherCents =
        currentVoucherCents + appliedCents;

      const newRemainingCents =
        remainingCents - appliedCents;

        if (
            newRemainingCents > 0 &&
            kioskPaymentMethods.midtrans !== true
            ) {
            throw new ConflictError(
                'TRANSACTION.MIDTRANS_NOT_AVAILABLE'
            );
        }

      if (
        newVoucherCents + newRemainingCents !== totalCents
      ) {
        throw new Error(
          'VOUCHER.TRANSACTION_AMOUNT_INCONSISTENT'
        );
      }

      // 7. Simpan redemption.
      const redemptionResult = await client.query(
        `INSERT INTO pandora.voucher_redemption (
           voucher_id,
           voucher_group_id,
           kiosk_id,
           trans_id,
           voucher_code,
           voucher_amount,
           applied_amount,
           forfeited_amount
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING *`,
        [
          voucher.voucher_id,
          voucher.voucher_group_id,
          transaction.kiosk_id,
          transId,
          voucher.voucher_code,
          this.fromCents(voucherCents),
          this.fromCents(appliedCents),
          this.fromCents(forfeitedCents),
        ]
      );

      // 8. Tandai voucher sudah digunakan.
      await client.query(
        `UPDATE pandora.voucher
         SET
           status = 'redeemed',
           updated_at = CURRENT_TIMESTAMP
         WHERE voucher_id = $1`,
        [voucher.voucher_id]
      );

      // 9. Update nominal transaksi.
      //    transaction_status tetap pending.
      // 9. Tentukan metode pembayaran akhir.
      // Voucher penuh: tidak memerlukan pembayaran Midtrans.
      // Voucher parsial: sisa tagihan dibayar melalui Midtrans.
      const paymentStatus =
        newRemainingCents === 0 ? 'paid' : 'pending';

      const paymentMethod =
        newRemainingCents === 0 ? 'voucher' : 'midtrans';

      // transaction_status tetap pending karena dispensing
      // belum dimulai.
      const updatedTransactionResult = await client.query(
        `UPDATE pandora.transaction
         SET
           voucher_amount = $1,
           remaining_amount = $2,
           payment_method = $3,
           payment_status = $4,
           updated_at = CURRENT_TIMESTAMP
         WHERE trans_id = $5
         RETURNING *`,
        [
          this.fromCents(newVoucherCents),
          this.fromCents(newRemainingCents),
          paymentMethod,
          paymentStatus,
          transId,
        ]
      );

      const redemption = redemptionResult.rows[0];
      const updatedTransaction =
        updatedTransactionResult.rows[0];

      await client.query('COMMIT');

      return {
        redemption: {
          redemptionId: Number(redemption.redemption_id),
          voucherId: Number(redemption.voucher_id),
          voucherGroupId: Number(
            redemption.voucher_group_id
          ),
          voucherCode: redemption.voucher_code,
          voucherAmount: Number(redemption.voucher_amount),
          appliedAmount: Number(redemption.applied_amount),
          forfeitedAmount: Number(
            redemption.forfeited_amount
          ),
          redeemedAt: redemption.redeemed_at,
        },
        transaction: {
          transId: updatedTransaction.trans_id,
          kioskId: updatedTransaction.kiosk_id,
          totalAmount: Number(
            updatedTransaction.total_amount
          ),
          voucherAmount: Number(
            updatedTransaction.voucher_amount
          ),
          remainingAmount: Number(
            updatedTransaction.remaining_amount
          ),
          paymentMethod: updatedTransaction.payment_method,
          paymentStatus: updatedTransaction.payment_status,
          transactionStatus:
            updatedTransaction.transaction_status,
        },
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
}

module.exports = VoucherRepositoryPostgres;
