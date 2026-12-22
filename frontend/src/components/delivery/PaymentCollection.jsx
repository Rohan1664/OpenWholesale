import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FiSmartphone, FiCheck } from 'react-icons/fi'
import { formatCurrency } from '../../utils/formatCurrency'

const PaymentCollection = ({ order, onPaymentComplete, paymentSettings }) => {
  const { t } = useTranslation()
  const [cashAmount, setCashAmount] = useState('')
  const [upiAmount, setUpiAmount] = useState('')
  const [upiReference, setUpiReference] = useState('')
  const [showQR, setShowQR] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  const totalPaid = (parseFloat(cashAmount) || 0) + (parseFloat(upiAmount) || 0)
  const remainingAfterPayment = order.totalAmount - totalPaid

  const handleSubmit = async () => {
    setIsLoading(true)
    try {
      await onPaymentComplete({
        cashAmount: parseFloat(cashAmount) || 0,
        upiAmount: parseFloat(upiAmount) || 0,
        upiReference
      })
      setCashAmount('')
      setUpiAmount('')
      setUpiReference('')
      setShowQR(false)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="bg-cream rounded-xl p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-secondary">Order Total</p>
            <p className="text-2xl font-bold text-primary">{formatCurrency(order.totalAmount)}</p>
          </div>
          <div className="text-right">
            <p className="text-sm text-secondary">Remaining</p>
            <p className="text-xl font-bold text-red-600">{formatCurrency(order.remainingAmount)}</p>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1 flex items-center">
            <span className="mr-2 font-bold text-green-600">₹</span>
            Cash Amount
          </label>
          <input
            type="number"
            value={cashAmount}
            onChange={(e) => setCashAmount(e.target.value)}
            placeholder="Enter cash amount"
            className="input-field"
            min="0"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1 flex items-center">
            <FiSmartphone className="mr-2 text-blue-600" />
            UPI Amount
          </label>
          <input
            type="number"
            value={upiAmount}
            onChange={(e) => setUpiAmount(e.target.value)}
            placeholder="Enter UPI amount"
            className="input-field"
            min="0"
          />
        </div>

        {parseFloat(upiAmount) > 0 && (
          <>
            <div>
              <label className="block text-sm font-medium mb-1">UPI Reference</label>
              <input
                type="text"
                value={upiReference}
                onChange={(e) => setUpiReference(e.target.value)}
                placeholder="Enter UPI reference number"
                className="input-field"
              />
            </div>

            <button
              type="button"
              onClick={() => setShowQR(!showQR)}
              className="btn-outline w-full"
            >
              {showQR ? 'Hide QR Code' : 'Show Store QR Code'}
            </button>

            {showQR && (
              <div className="text-center p-4 bg-cream rounded-lg">
                {paymentSettings?.qrCode?.url ? <img src={paymentSettings.qrCode.url} alt="Store QR Code" className="w-48 h-48 mx-auto mb-2" /> : <p className="text-secondary">Payment QR not configured</p>}
                <p className="text-sm font-medium">UPI ID: {paymentSettings?.upiId || 'Not configured'}</p>
              </div>
            )}
          </>
        )}

        <div className="border-t border-border pt-4 space-y-2">
          <div className="flex justify-between">
            <span className="text-secondary">Total Paid</span>
            <span className="font-semibold">{formatCurrency(totalPaid)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-secondary">Remaining After Payment</span>
            <span className={`font-semibold ${remainingAfterPayment > 0 ? 'text-red-600' : 'text-green-600'}`}>
              {formatCurrency(remainingAfterPayment)}
            </span>
          </div>
        </div>

        <button
          onClick={handleSubmit}
          disabled={isLoading || totalPaid <= 0 || totalPaid > order.totalAmount}
          className="btn-primary w-full"
        >
          <FiCheck className="inline-block mr-2" />
          {isLoading ? t('common.loading') : 'Confirm Payment'}
        </button>
      </div>
    </div>
  )
}

export default PaymentCollection