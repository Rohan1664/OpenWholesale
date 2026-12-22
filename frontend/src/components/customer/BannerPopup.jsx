import { useEffect } from 'react'
import { FiArrowRight, FiX } from 'react-icons/fi'
import { useNavigate } from 'react-router-dom'

const BannerPopup = ({
  banner,
  isOpen,
  onClose,
  type = 'promo',
}) => {
  const navigate = useNavigate()

  useEffect(() => {
    if (!isOpen) return

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    document.addEventListener('keydown', handleEscape)

    document.body.style.overflow = 'hidden'

    return () => {
      document.removeEventListener('keydown', handleEscape)
      document.body.style.overflow = ''
    }
  }, [isOpen, onClose])

  if (!isOpen || !banner) return null

  const handleAction = () => {
    onClose()

    if (!banner.link) return

    if (/^https?:\/\//i.test(banner.link)) {
      window.location.href = banner.link
      return
    }

    navigate(banner.link)
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-2 backdrop-blur-sm sm:items-center sm:px-4 sm:py-6"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onClose()
        }
      }}
    >
      <div className="relative max-h-[calc(100dvh-1rem)] w-full max-w-[760px] overflow-y-auto rounded-xl bg-white shadow-2xl">

        {/* Close */}
        <button
          type="button"
          onClick={onClose}
          className="absolute right-2 top-2 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-gray-700 shadow-md transition hover:bg-white hover:text-black sm:right-3 sm:top-3 sm:h-10 sm:w-10"
          aria-label="Close popup"
        >
          <FiX className="h-5 w-5" />
        </button>

        {/* Image */}
        {banner.image?.url && (
          <div className="w-full">
            <img
              src={banner.image.url}
              alt={banner.title || 'Banner'}
              className="max-h-[220px] w-full object-cover sm:max-h-[320px]"
            />
          </div>
        )}

        {/* Content */}
        <div className="p-4 text-center sm:p-8">

          <h2 className="text-xl font-bold text-dark sm:text-2xl">
            {banner.title}
          </h2>

          {banner.subtitle && (
            <p className="mt-2 text-sm leading-6 text-secondary sm:text-base">
              {banner.subtitle}
            </p>
          )}

          {banner.link && (
            <button
              type="button"
              onClick={handleAction}
              className="btn-primary mt-5 inline-flex items-center justify-center gap-2"
            >
              {type === 'login' ? 'Login Now' : 'Shop Now'}

              <FiArrowRight className="h-4 w-4" />
            </button>
          )}

        </div>
      </div>
    </div>
  )
}

export default BannerPopup