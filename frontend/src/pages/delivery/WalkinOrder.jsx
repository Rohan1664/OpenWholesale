// src/pages/delivery/WalkinOrder.jsx
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { 
  FiUser, 
  FiPhone, 
  FiMapPin, 
  
  FiPlus, 
  FiMinus, 
  FiShoppingCart,
  FiArrowRight,
  FiCheckCircle,
  FiPackage,
  FiMail
} from 'react-icons/fi'
import toast from 'react-hot-toast'

const WalkinOrder = () => {
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [customerType, setCustomerType] = useState('new')
  const [customer, setCustomer] = useState({
    name: '',
    phone: '',
    address: '',
    email: ''
  })
  const [cart, setCart] = useState([])
  const [searchTerm, setSearchTerm] = useState('')

  // Sample products
  const products = [
    { id: 1, name: 'Product A', price: 500, unit: 'kg' },
    { id: 2, name: 'Product B', price: 750, unit: 'kg' },
    { id: 3, name: 'Product C', price: 350, unit: 'piece' },
    { id: 4, name: 'Product D', price: 1200, unit: 'kg' },
    { id: 5, name: 'Product E', price: 325, unit: 'piece' },
  ]

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const addToCart = (product) => {
    const existing = cart.find(item => item.id === product.id)
    if (existing) {
      setCart(cart.map(item => 
        item.id === product.id ? { ...item, qty: item.qty + 1 } : item
      ))
    } else {
      setCart([...cart, { ...product, qty: 1 }])
    }
    toast.success(`${product.name} added to cart`)
  }

  const updateQuantity = (productId, delta) => {
    const item = cart.find(p => p.id === productId)
    if (!item) return
    
    const newQty = item.qty + delta
    if (newQty <= 0) {
      setCart(cart.filter(p => p.id !== productId))
    } else {
      setCart(cart.map(p => 
        p.id === productId ? { ...p, qty: newQty } : p
      ))
    }
  }

  const getTotal = () => {
    return cart.reduce((sum, item) => sum + (item.price * item.qty), 0)
  }

  const getItemCount = () => {
    return cart.reduce((sum, item) => sum + item.qty, 0)
  }

  const handleCreateOrder = () => {
    toast.success('Order created successfully!')
    navigate('/delivery/orders')
  }

  const renderStep = () => {
    switch(step) {
      case 1:
        return (
          <div className="space-y-4">
            <h3 className="font-semibold text-lg">Customer Details</h3>
            
            <div className="flex gap-4 mb-4">
              <button
                onClick={() => setCustomerType('new')}
                className={`px-4 py-2 rounded-lg border transition-colors flex-1 ${
                  customerType === 'new' 
                    ? 'bg-primary text-white border-primary' 
                    : 'border-border hover:bg-cream'
                }`}
              >
                New Customer
              </button>
              <button
                onClick={() => setCustomerType('existing')}
                className={`px-4 py-2 rounded-lg border transition-colors flex-1 ${
                  customerType === 'existing' 
                    ? 'bg-primary text-white border-primary' 
                    : 'border-border hover:bg-cream'
                }`}
              >
                Existing Customer
              </button>
            </div>

            {customerType === 'existing' ? (
              <div>
                <label className="text-sm font-medium">Search Customer</label>
                <input
                  type="text"
                  placeholder="Search by name or phone..."
                  className="w-full rounded-lg border border-border px-4 py-2 mt-1 outline-none focus:border-primary"
                />
                <div className="mt-4 p-4 border border-border rounded-lg">
                  <p className="text-sm text-secondary">Select a customer to continue</p>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <label className="text-sm font-medium">Full Name *</label>
                  <input
                    type="text"
                    value={customer.name}
                    onChange={(e) => setCustomer({...customer, name: e.target.value})}
                    className="w-full rounded-lg border border-border px-4 py-2 mt-1 outline-none focus:border-primary"
                    placeholder="Enter customer name"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Mobile Number *</label>
                  <input
                    type="tel"
                    value={customer.phone}
                    onChange={(e) => setCustomer({...customer, phone: e.target.value})}
                    className="w-full rounded-lg border border-border px-4 py-2 mt-1 outline-none focus:border-primary"
                    placeholder="Enter mobile number"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Delivery Address *</label>
                  <textarea
                    value={customer.address}
                    onChange={(e) => setCustomer({...customer, address: e.target.value})}
                    className="w-full rounded-lg border border-border px-4 py-2 mt-1 outline-none focus:border-primary resize-none"
                    placeholder="Enter delivery address"
                    rows="2"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Email (Optional)</label>
                  <input
                    type="email"
                    value={customer.email}
                    onChange={(e) => setCustomer({...customer, email: e.target.value})}
                    className="w-full rounded-lg border border-border px-4 py-2 mt-1 outline-none focus:border-primary"
                    placeholder="Enter email address"
                  />
                </div>
              </div>
            )}

            <button
              onClick={() => setStep(2)}
              className="w-full py-3 bg-primary text-white rounded-lg font-medium hover:bg-primary-dark transition-colors"
            >
              Continue → Add Products
            </button>
          </div>
        )

      case 2:
        return (
          <div className="space-y-4">
            <h3 className="font-semibold text-lg flex items-center gap-2">
              <FiPackage className="text-primary" />
              Add Products
            </h3>

            <div className="relative">
              <input
                type="text"
                placeholder="Search products..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full rounded-lg border border-border px-4 py-2 outline-none focus:border-primary"
              />
            </div>

            <div className="max-h-64 overflow-y-auto space-y-2">
              {filteredProducts.map(product => (
                <div key={product.id} className="flex items-center justify-between p-3 border border-border rounded-lg hover:bg-cream-light transition-colors">
                  <div>
                    <p className="font-medium">{product.name}</p>
                    <p className="text-sm text-secondary">₹{product.price} / {product.unit}</p>
                  </div>
                  <button
                    onClick={() => addToCart(product)}
                    className="px-3 py-1 bg-primary text-white rounded-lg hover:bg-primary-dark text-sm"
                  >
                    Add
                  </button>
                </div>
              ))}
              {filteredProducts.length === 0 && (
                <p className="text-center text-secondary py-4">No products found</p>
              )}
            </div>

            {/* Cart Summary */}
            {cart.length > 0 && (
              <div className="border-t border-border pt-4">
                <p className="font-semibold mb-2">Cart ({getItemCount()} items)</p>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {cart.map(item => (
                    <div key={item.id} className="flex items-center justify-between text-sm">
                      <span>{item.name}</span>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => updateQuantity(item.id, -1)}
                          className="p-1 rounded border border-border hover:bg-cream"
                        >
                          <FiMinus className="h-3 w-3" />
                        </button>
                        <span className="w-6 text-center">{item.qty}</span>
                        <button
                          onClick={() => updateQuantity(item.id, 1)}
                          className="p-1 rounded border border-border hover:bg-cream"
                        >
                          <FiPlus className="h-3 w-3" />
                        </button>
                        <span className="font-semibold">₹{item.price * item.qty}</span>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-between mt-3 pt-3 border-t border-border">
                  <span className="font-semibold">Total</span>
                  <span className="font-bold text-lg">₹{getTotal()}</span>
                </div>
              </div>
            )}

            <div className="flex gap-3">
              <button
                onClick={() => setStep(1)}
                className="flex-1 py-3 border border-border rounded-lg hover:bg-cream transition-colors"
              >
                Back
              </button>
              <button
                onClick={() => setStep(3)}
                disabled={cart.length === 0}
                className="flex-1 py-3 bg-primary text-white rounded-lg font-medium hover:bg-primary-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Review Order
              </button>
            </div>
          </div>
        )

      case 3:
        return (
          <div className="space-y-4">
            <h3 className="font-semibold text-lg flex items-center gap-2 text-green-600">
              <FiCheckCircle className="h-6 w-6" />
              Order Summary
            </h3>

            <div className="bg-cream-light rounded-lg p-4 space-y-2">
              <p className="font-medium">Customer Details</p>
              <div className="text-sm space-y-1">
                <p><span className="text-secondary">Name:</span> {customer.name || 'Customer'}</p>
                <p><span className="text-secondary">Phone:</span> {customer.phone || 'N/A'}</p>
                <p><span className="text-secondary">Address:</span> {customer.address || 'N/A'}</p>
              </div>
            </div>

            <div className="bg-white border border-border rounded-lg p-4">
              <p className="font-medium mb-2">Order Items</p>
              <div className="space-y-2">
                {cart.map(item => (
                  <div key={item.id} className="flex justify-between text-sm border-b border-border pb-2 last:border-0 last:pb-0">
                    <span>{item.name} × {item.qty}</span>
                    <span className="font-semibold">₹{item.price * item.qty}</span>
                  </div>
                ))}
              </div>
              <div className="flex justify-between mt-3 pt-3 border-t border-border font-bold">
                <span>Grand Total</span>
                <span>₹{getTotal()}</span>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setStep(2)}
                className="flex-1 py-3 border border-border rounded-lg hover:bg-cream transition-colors"
              >
                Back
              </button>
              <button
                onClick={handleCreateOrder}
                className="flex-1 py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition-colors flex items-center justify-center gap-2"
              >
                Create Order
                <FiArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )

      default:
        return null
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-5 pb-2">
      <div>
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <FiShoppingCart className="text-primary" />
          Walk-in Order
        </h2>
        <p className="text-sm text-secondary">Create a new order for walk-in customers</p>
      </div>

      {/* Step Indicator */}
      <div className="flex items-center gap-2">
        {[1, 2, 3].map((s) => (
          <div key={s} className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold ${
              s <= step ? 'bg-primary text-white' : 'bg-gray-200 text-gray-500'
            }`}>
              {s}
            </div>
            {s < 3 && (
              <div className={`w-12 h-0.5 ${s < step ? 'bg-primary' : 'bg-gray-200'}`} />
            )}
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-border p-6 shadow-soft">
        {renderStep()}
      </div>
    </div>
  )
}

export default WalkinOrder