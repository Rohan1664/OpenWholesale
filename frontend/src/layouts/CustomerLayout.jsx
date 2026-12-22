import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Outlet, useLocation } from 'react-router-dom'
import { FiAlertTriangle } from 'react-icons/fi'

import Header from '../components/common/Header'
import Footer from '../components/common/Footer'
import MobileBottomNav from '../components/customer/MobileBottomNav'
import BannerPopup from '../components/customer/BannerPopup'
import adminService from '../services/adminService'
import { getMe } from '../redux/slices/authSlice'

export const GLOBAL_BANNER_TIME_KEY = 'openwholesale_global_popup_last_shown_at'
const GLOBAL_BANNER_COOLDOWN_MS = 30 * 60 * 1000

const CustomerLayout = () => {
  const dispatch = useDispatch()
  const location = useLocation()
  const { user, token } = useSelector((state) => state.auth)
  const [banner, setBanner] = useState(null)
  const [showBanner, setShowBanner] = useState(false)


  useEffect(() => {
    if (!token || (user?.role && user.role !== 'customer')) return
    dispatch(getMe())
  }, [dispatch, token, user?.role, location.pathname])

  const creditLimit = Number(user?.creditLimit || 0)
  const currentCredit = Number(user?.outstandingBalance || 0)
  const creditLimitReached = Boolean(
    token &&
    user?.role === 'customer' &&
    creditLimit > 0 &&
    currentCredit >= creditLimit
  )

  useEffect(() => {
    let mounted = true
    const lastShown = Number(localStorage.getItem(GLOBAL_BANNER_TIME_KEY) || 0)
    if (Date.now() - lastShown < GLOBAL_BANNER_COOLDOWN_MS) return undefined

    adminService.getPublicBanners()
      .then((response) => {
        if (!mounted) return
        const banners = Array.isArray(response?.data) ? response.data : []
        const popup = banners
          .filter((item) => item?.isActive !== false && item?.image?.url && ['promo-popup', 'promotional'].includes(item?.bannerType))
          .sort((a, b) => (Number(a.displayOrder) || 0) - (Number(b.displayOrder) || 0))[0]
        if (!popup) return
        setBanner(popup)
        localStorage.setItem(GLOBAL_BANNER_TIME_KEY, String(Date.now()))
        setShowBanner(true)
      })
      .catch(() => {})

    return () => { mounted = false }
  }, [])

  return (
    <div className="min-h-screen flex flex-col bg-cream-light">
      <Header />
      {creditLimitReached && (
        <div className="border-y border-amber-300 bg-amber-50 text-amber-900">
          <div className="container-custom flex items-start gap-2 py-2 text-xs font-semibold sm:items-center sm:py-2.5 sm:text-sm">
            <FiAlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 sm:mt-0 sm:h-5 sm:w-5" />
            <span>Your credit limit has been reached. Please clear pending credit before placing another order.</span>
          </div>
        </div>
      )}
      <main className="flex-1 pb-20 md:pb-0"><Outlet /></main>
      <Footer />
      <MobileBottomNav />
      <BannerPopup banner={banner} isOpen={showBanner} onClose={() => setShowBanner(false)} />
    </div>
  )
}

export default CustomerLayout
