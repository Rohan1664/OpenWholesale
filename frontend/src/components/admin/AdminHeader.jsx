import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { FiChevronDown, FiKey, FiMenu, FiSettings, FiUser } from 'react-icons/fi'
import logo from '../../assets/icons/logo2.png'

const AdminHeader = ({ onMenuClick, user, onLogout }) => {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    const close = (event) => {
      if (ref.current && !ref.current.contains(event.target)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  return (
    <header className="sticky top-0 z-30 flex h-[52px] min-h-[52px] shrink-0 items-center justify-between border-b border-border bg-white/95 px-3 shadow-sm backdrop-blur sm:h-14 sm:px-4 lg:h-16 lg:px-6">
      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
        <button type="button" onClick={onMenuClick} className="rounded-lg border border-border p-1.5 lg:hidden sm:p-2" aria-label="Open menu">
          <FiMenu />
        </button>
        <img src={logo} alt="OpenWholesale" className="hidden h-9 w-24 object-contain sm:block" />
        <div>
          <p className="text-sm font-semibold text-dark-text">Admin Panel</p>
          <p className="hidden text-xs text-secondary sm:block">Wholesale operations • Demo</p>
        </div>
      </div>

      <div ref={ref} className="relative">
        <button type="button" onClick={() => setOpen((value) => !value)} className="flex items-center gap-1.5 rounded-xl border border-border bg-white px-2 py-1.5 hover:bg-cream sm:gap-2 sm:px-2.5 sm:py-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-cream text-primary"><FiUser /></div>
          <div className="hidden text-left sm:block">
            <p className="max-w-36 truncate text-sm font-semibold">{user?.name || 'Admin'}</p>
            <p className="text-[11px] text-secondary">Administrator</p>
          </div>
          <FiChevronDown className={`transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>

        {open && (
          <div className="absolute right-0 mt-2 w-[min(14rem,calc(100vw-1rem))] overflow-hidden rounded-xl border border-border bg-white py-1 shadow-medium">
            <div className="border-b border-border px-4 py-3 sm:hidden">
              <p className="text-sm font-semibold">{user?.name || 'Admin'}</p>
              <p className="truncate text-xs text-secondary">{user?.email || ''}</p>
            </div>
            <Link to="/admin/settings" onClick={() => setOpen(false)} className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-cream"><FiSettings /> Settings</Link>
            <Link to="/admin/reset-password" onClick={() => setOpen(false)} className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-cream"><FiKey /> Change Password</Link>
            <button type="button" onClick={onLogout} className="flex w-full items-center gap-2 border-t border-border px-4 py-2.5 text-left text-sm text-red-600 hover:bg-red-50">Logout</button>
          </div>
        )}
      </div>
    </header>
  )
}

export default AdminHeader
