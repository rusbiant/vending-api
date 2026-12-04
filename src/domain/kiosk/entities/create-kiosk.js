
const ValidationError = require('../../../common/exception/validation-error');

class CreateKiosk {
  constructor({
    kiosk_name,
    location,
    machine_id,
    payment_method,
    kiosk_status,
  } = {}) {
    if (!kiosk_name || !kiosk_name.trim()) {
      throw new ValidationError('kiosk_name is required');
    }

    if (!location || !location.trim()) {
      throw new ValidationError('location is required');
    }

    if (!machine_id || !machine_id.trim()) {
      throw new ValidationError('machine_id is required');
    }

    if (!Number.isInteger(kiosk_status)) {
      throw new ValidationError('kiosk_status must be an integer');
    }

    this.kiosk_name = kiosk_name.trim();
    this.location = location.trim();
    this.machine_id = machine_id.trim();

    this.payment_method = payment_method || {
      midtrans: true,
    };

    this.kiosk_status = kiosk_status;
  }
}

module.exports = CreateKiosk;
