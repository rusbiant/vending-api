
class ApiResponse {
  static success(data, message = 'Success') {
    return {
      success: true,
      message,
      data,
    };
  }

  static error(message = 'An error occurred') {
    return {
      success: false,
      message,
      data: null,
    };
  }
}

module.exports = ApiResponse;
