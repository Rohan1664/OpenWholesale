export const validatePayment = (data) => {
  const errors = [];

  if (!data.orderId) {
    errors.push('Order ID is required');
  }

  if (!data.amount || data.amount <= 0) {
    errors.push('Valid payment amount is required');
  }

  if (!data.paymentMethod || !['cash', 'upi', 'bank_transfer', 'cheque'].includes(data.paymentMethod)) {
    errors.push('Valid payment method is required');
  }

  if (data.paymentMethod === 'upi' && !data.upiReference) {
    errors.push('UPI reference is required for UPI payments');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
};