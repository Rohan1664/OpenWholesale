import Modal from './Modal'
import { useTranslation } from 'react-i18next'

const ConfirmDialog = ({ isOpen, onClose, onConfirm, title, message, confirmText, cancelText }) => {
  const { t } = useTranslation()

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} size="sm">
      <p className="text-gray-600 mb-6">{message}</p>
      <div className="flex space-x-3">
        <button onClick={onClose} className="btn-outline flex-1">
          {cancelText || t('common.cancel')}
        </button>
        <button onClick={onConfirm} className="btn-primary flex-1 bg-red-600 hover:bg-red-700">
          {confirmText || t('common.confirm')}
        </button>
      </div>
    </Modal>
  )
}

export default ConfirmDialog