export const validateOrder = (data) => {
  const errors = [];

  if (!data.items || data.items.length === 0) {
    errors.push('At least one item is required');
  }

  if (!data.shippingAddress) {
    errors.push('Shipping address is required');
  } else {
    if (!data.shippingAddress.fullName) {
      errors.push('Full name is required');
    }
    if (!data.shippingAddress.phone) {
      errors.push('Phone number is required');
    }
    if (!data.shippingAddress.addressLine1) {
      errors.push('Address is required');
    }
    if (!data.shippingAddress.city) {
      errors.push('City is required');
    }
    if (!data.shippingAddress.state) {
      errors.push('State is required');
    }
    if (!data.shippingAddress.pincode) {
      errors.push('Pincode is required');
    }
  }

  return {
    isValid: errors.length === 0,
    errors
  };
};

export const validateOrderStatus = (status) => {
  const validStatuses = [
    'placed',
    'confirmed',
    'packed',
    'assigned',
    'picked_up',
    'out_for_delivery',
    'delivered',
    'cancelled',
    'returned',
    'refunded'
  ];

  return validStatuses.includes(status);
};