import { Outlet, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { useState } from 'react'
import { logout } from '../redux/slices/authSlice'
import Sidebar from '../components/admin/Sidebar'
import AdminHeader from '../components/admin/AdminHeader'

const AdminLayout = () => {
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
      <div className="hidden h-full shrink-0 lg:block">
        <Sidebar onLogout={handleLogout} />
      </div>

      {menuOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 lg:hidden" onClick={() => setMenuOpen(false)}>
          <div className="h-full w-64" onClick={(event) => event.stopPropagation()}>
            <Sidebar onNavigate={() => setMenuOpen(false)} onLogout={handleLogout} />
          </div>
        </div>
      )}

      <section className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <AdminHeader user={user} onMenuClick={() => setMenuOpen(true)} onLogout={handleLogout} />
        <main className="min-h-0 flex-1 overflow-y-auto p-2.5 sm:p-4 lg:p-5">
          <Outlet />
        </main>
      </section>
    </div>
  )
}

export default AdminLayout
