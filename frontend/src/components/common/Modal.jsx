import { useEffect } from 'react'
import { FiX } from 'react-icons/fi'

const Modal = ({ isOpen, onClose, title, children, size = 'md', panelClassName = '', bodyClassName = '', zIndex = 100 }) => {
  useEffect(() => {
    if (!isOpen) return undefined
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const key = (event) => event.key === 'Escape' && onClose?.()
    window.addEventListener('keydown', key)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('keydown', key)
    }
  }, [isOpen, onClose])

  if (!isOpen) return null
  const sizes = { sm: 'max-w-md', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl', '2xl': 'max-w-6xl' }

  return (
    <div className="app-modal-shell fixed inset-0 z-[100] flex items-center justify-center p-2 sm:p-4 lg:p-6" style={{ zIndex }}>
      <button aria-label="Close modal" className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className={`app-modal-panel relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-2xl bg-white shadow-xl ${sizes[size] || sizes.md} ${panelClassName}`}>
        <div className="app-modal-header flex shrink-0 items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-5 sm:py-4">
          <h3 className="app-modal-title min-w-0 truncate text-base font-semibold sm:text-lg">{title}</h3>
          <button type="button" onClick={onClose} className="shrink-0 rounded-lg p-1.5 text-secondary hover:bg-cream sm:p-2" aria-label="Close">
            <FiX className="h-4 w-4 sm:h-5 sm:w-5" />
          </button>
        </div>
        <div className={`app-modal-body min-h-0 flex-1 overflow-y-auto p-3 sm:p-5 ${bodyClassName}`}>{children}</div>
      </div>
    </div>
  )
}

export default Modal
