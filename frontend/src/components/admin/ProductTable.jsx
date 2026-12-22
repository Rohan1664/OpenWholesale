import { Link } from 'react-router-dom'
import { FiEdit2, FiTrash2 } from 'react-icons/fi'
import { formatCurrency } from '../../utils/formatCurrency'

const ProductTable = ({ products, onDelete }) => {
  return (
    <div className="bg-white rounded-xl shadow-soft border border-border overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-cream">
            <tr className="text-left text-sm text-secondary">
              <th className="px-6 py-3">Product</th>
              <th className="px-6 py-3">Category</th>
              <th className="px-6 py-3">Price</th>
              <th className="px-6 py-3">Stock</th>
              <th className="px-6 py-3">Status</th>
              <th className="px-6 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.map(product => (
              <tr key={product._id} className="border-t border-border hover:bg-cream-light">
                <td className="px-6 py-4">
                  <div className="flex items-center space-x-3">
                    <img
                      src={product.thumbnail?.url || '/placeholder.png'}
                      alt={product.name}
                      className="w-10 h-10 object-cover rounded-lg"
                    />
                    <div>
                      <p className="font-medium text-sm">{product.name}</p>
                      <p className="text-xs text-secondary">{product.brand}</p>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 text-sm">{product.category?.name}</td>
                <td className="px-6 py-4">
                  <p className="font-semibold">{formatCurrency(product.price)}</p>
                  {product.discount > 0 && (
                    <p className="text-xs text-green-600">{product.discount}% OFF</p>
                  )}
                </td>
                <td className="px-6 py-4">
                  <span className={`text-sm font-medium ${
                    product.stock === 0 ? 'text-red-600' :
                    product.stock <= 10 ? 'text-yellow-600' :
                    'text-green-600'
                  }`}>
                    {product.stock} {product.unit}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <span className={`text-xs px-2 py-1 rounded-full ${
                    product.isActive ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-600'
                  }`}>
                    {product.isActive ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center space-x-2">
                    <Link
                      to={`/admin/products/edit/${product._id}`}
                      className="p-2 text-secondary hover:text-primary"
                    >
                      <FiEdit2 className="w-4 h-4" />
                    </Link>
                    <button
                      onClick={() => onDelete(product)}
                      className="p-2 text-red-600 hover:text-red-700"
                    >
                      <FiTrash2 className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default ProductTable