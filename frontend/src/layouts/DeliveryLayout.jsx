import { Outlet, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { logout } from '../redux/slices/authSlice'
import { FiBell, FiLogOut, FiMenu } from 'react-icons/fi'
import Sidebar from '../components/delivery/Sidebar'
import logo from '../assets/icons/logo2.png'

const DeliveryLayout = () => {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { user } = useSelector((state) => state.auth)
  const [menuOpen, setMenuOpen] = useState(false)

  const handleLogout = async () => {
    await dispatch(logout())
    navigate('/')
  }

  return (
    <div className="flex h-screen overflow-hidden bg-cream-light">
      <div className="hidden h-full shrink-0 lg:block"><Sidebar onLogout={handleLogout} /></div>
      {menuOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 lg:hidden" onClick={() => setMenuOpen(false)}>
          <div className="h-full w-64" onClick={(e) => e.stopPropagation()}>
            <Sidebar onNavigate={() => setMenuOpen(false)} onLogout={handleLogout} />
          </div>
        </div>
      )}
      <section className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex min-h-12 items-center justify-between border-b border-gray-200 bg-white px-3 py-2 shadow-sm sm:px-4 sm:py-2.5 md:px-5">
          <div className="flex items-center gap-3">
            <button onClick={() => setMenuOpen(true)} className="rounded-lg p-2 hover:bg-gray-100 lg:hidden"><FiMenu className="h-5 w-5 text-gray-600" /></button>
            <img src={logo} alt="OpenWholesale" className="h-8 w-20 object-contain lg:hidden" /><h1 className="text-sm font-semibold text-gray-800 sm:text-base lg:hidden">Partner Panel</h1>
          </div>
          <div className="flex items-center gap-3">
            <button title="Alerts" onClick={() => navigate('/delivery/orders?view=assigned')} className="relative rounded-full p-2 hover:bg-gray-100">
              <FiBell /><span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-red-500" />
            </button>
            <button onClick={() => navigate('/delivery/profile')} className="flex items-center gap-2">
              <div className="h-8 w-8 overflow-hidden rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-sm">
                {user?.deliveryProfile?.profileImage?.url || user?.avatar ? <img src={user?.deliveryProfile?.profileImage?.url || user.avatar} alt={user?.name} className="h-full w-full object-cover" /> : (user?.name?.charAt(0) || 'D')}
              </div>
              <span className="hidden text-sm font-medium text-gray-700 sm:block">{user?.name || 'Delivery Partner'}</span>
            </button>
            <button title="Logout" onClick={handleLogout} className="rounded-full p-2 text-red-600 hover:bg-red-50"><FiLogOut /></button>
          </div>
        </header>
        <main className="min-h-0 flex-1 overflow-y-auto p-2.5 sm:p-4 lg:p-5"><Outlet /></main>
      </section>
    </div>
  )
}
export default DeliveryLayout
