class DispensingRepository {
  /**
   * Mencatat laporan dispensing.
   * eventId harus unik dan laporan duplikat tidak boleh
   * menambah jumlah produk yang berhasil dikeluarkan.
   * @param {DispensingReport} report
   * @returns {Promise<DispensingReport>}
   */
  async record(report) {
    throw new Error('Method record() must be implemented');
  }

  /**
   * Mencari laporan berdasarkan eventId.
   * @param {string} eventId
   * @returns {Promise<DispensingReport|null>}
   */
  async findByEventId(eventId) {
    throw new Error('Method findByEventId() must be implemented');
  }

  /**
   * Mengambil seluruh laporan untuk satu transaksi.
   * @param {string} transId
   * @returns {Promise<DispensingReport[]>}
   */
  async findByTransactionId(transId) {
    throw new Error('Method findByTransactionId() must be implemented');
  }
}

module.exports = DispensingRepository;