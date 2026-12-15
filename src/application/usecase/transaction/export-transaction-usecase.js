const { ValidationError } = require('../../../common/exception');

const MAX_RANGE_DAYS = 366;

// Awal dan akhir bulan berjalan menurut tanggal Jakarta.
function currentMonthRange(now = new Date()) {
  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
  }).format(now); // YYYY-MM-DD

  const [year, month] = today.split('-').map(Number);
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const mm = String(month).padStart(2, '0');

  return {
    from: `${year}-${mm}-01`,
    to: `${year}-${mm}-${String(lastDay).padStart(2, '0')}`,
  };
}

class ExportTransactionsUseCase {
  constructor({ transactionRepository, excelExporter }) {
    this.transactionRepository = transactionRepository;
    this.excelExporter = excelExporter;
  }

  async execute({ from, to, kioskId, paymentMethod, transactionStatus }) {
    // Tanggal kosong -> default bulan berjalan.
    if (!from || !to) {
      ({ from, to } = currentMonthRange());
    }

    const rangeDays = (Date.parse(to) - Date.parse(from)) / 86_400_000 + 1;

    if (rangeDays < 1) {
      throw new ValidationError('"to" must not be before "from"');
    }
    if (rangeDays > MAX_RANGE_DAYS) {
      throw new ValidationError(`Date range must not exceed ${MAX_RANGE_DAYS} days`);
    }

    const filters = { from, to, kioskId, paymentMethod, transactionStatus };

    const transactions = await this.transactionRepository.findAllForExport(filters);
    const workbook = this.excelExporter.build(transactions, filters);

    return { filename: `transaksi_${from}_${to}.xlsx`, workbook };
  }
}

module.exports = ExportTransactionsUseCase;