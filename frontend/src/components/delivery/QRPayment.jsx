import { useState } from 'react'
import { FiSmartphone, FiCopy, FiCheck } from 'react-icons/fi'
import toast from 'react-hot-toast'

const QRPayment = ({ upiId = '', amount }) => {
  const [copied, setCopied] = useState(false)

  const handleCopyUPI = () => {
    navigator.clipboard.writeText(upiId)
    setCopied(true)
    toast.success('UPI ID copied to clipboard')
    setTimeout(() => setCopied(false), 2000)
  }

  if (!upiId) return <p className="text-secondary">UPI is not configured for this demo.</p>

  return (
    <div className="text-center p-6 bg-cream rounded-xl">
      <FiSmartphone className="w-12 h-12 text-primary mx-auto mb-4" />
      
      <div className="bg-white p-4 rounded-lg inline-block mb-4">
        <img
          src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=upi://pay?pa=${upiId}${amount ? `&am=${amount}` : ''}`}
          alt="UPI QR Code"
          className="w-48 h-48"
        />
      </div>

      <p className="text-sm text-secondary mb-2">Scan QR Code to Pay</p>
      <p className="text-lg font-bold text-dark mb-4">UPI ID: {upiId}</p>

      <button
        onClick={handleCopyUPI}
        className="btn-outline inline-flex items-center"
      >
        {copied ? (
          <>
            <FiCheck className="mr-2 text-green-600" />
            Copied!
          </>
        ) : (
          <>
            <FiCopy className="mr-2" />
            Copy UPI ID
          </>
        )}
      </button>
    </div>
  )
}

export default QRPayment