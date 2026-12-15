
class TransactionRepository {
  /**
   * Membuat transaksi beserta detail produknya.
   * @param {object} data
   * @returns {Promise<object>}
   */
  async create(data) {
    throw new Error('Method create() must be implemented');
  }

  /**
   * Mengambil transaksi berdasarkan ID.
   * @param {string} transId
   * @returns {Promise<object|null>}
   */
  async findById(transId) {
    throw new Error('Method findById() must be implemented');
  }

  /**
   * Memperbarui status transaksi.
   * @param {string} transId
   * @param {string} transactionStatus
   * @returns {Promise<object|null>}
   */
  async updateStatus(transId, transactionStatus) {
    throw new Error('Method updateStatus() must be implemented');
  }

  /**
   * Mencatat satu laporan dispensing untuk satu unit produk.
   * Tidak menggunakan eventId karena protokol mesin tidak mengirimkannya.
   *
   * @param {object} data
   * @param {string} data.transId
   * @param {string} data.machineId
   * @param {number} data.columnNumber
   * @param {string} data.skuId
   * @param {boolean} data.success
   * @param {string|null} [data.message]
   * @returns {Promise<object>}
   */
  async recordDispensingReport(data) {
    throw new Error('Method recordDispensingReport() must be implemented');
  }

  async findByKioskId(kioskId) {
    throw new Error(
      'Method findByKioskId() must be implemented'
    );
  }

  async findAll() {
    throw new Error(
      'Method findAll() must be implemented'
    );
  }

  async findAllForExport(filters) {
    throw new Error('Method findAllForExport() must be implemented');
  }
}

module.exports = TransactionRepository;
