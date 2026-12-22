export const validateProduct = (data) => {
  const errors = [];

  if (!data.name || data.name.trim().length < 3) {
    errors.push('Product name must be at least 3 characters');
  }

  if (!data.description || data.description.trim().length < 10) {
    errors.push('Description must be at least 10 characters');
  }

  if (!data.category) {
    errors.push('Category is required');
  }

  if (!data.brand) {
    errors.push('Brand is required');
  }

  if (!data.price || data.price <= 0) {
    errors.push('Valid price is required');
  }

  if (data.originalPrice && data.originalPrice < data.price) {
    errors.push('Original price cannot be less than selling price');
  }

  if (data.stock === undefined || data.stock < 0) {
    errors.push('Stock must be 0 or more');
  }

  if (!data.sku) {
    errors.push('SKU is required');
  }

  if (!data.unit) {
    errors.push('Unit is required');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
};