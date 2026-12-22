import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  FiChevronDown, FiClock, FiCreditCard, FiGrid, FiHome, FiKey, FiLogOut,
  FiPackage, FiShoppingCart, FiTruck, FiUser, FiUsers,
} from 'react-icons/fi'
import logo from '../../assets/icons/logo2.png'

const groups = [
  { label: 'Overview', items: [{ to: '/delivery/dashboard', icon: FiHome, label: 'Dashboard' }] },
  { label: 'Master Data', items: [
    { to: '/delivery/products', icon: FiPackage, label: 'Products' },
    { to: '/delivery/categories', icon: FiGrid, label: 'Categories' },
  ] },
  { label: 'Operations', items: [
    { to: '/delivery/customers', icon: FiUsers, label: 'Customers' },
    {
      key: 'orders',
      icon: FiShoppingCart,
      label: 'Orders',
      children: [
        { to: '/delivery/orders?view=all', icon: FiShoppingCart, label: 'Orders' },
        { to: '/delivery/orders?view=pending', icon: FiClock, label: 'Pending Delivery' },
      ],
    },
    { to: '/delivery/payments', icon: FiCreditCard, label: 'Payments' },
  ] },
  { label: 'Account', items: [
    { to: '/delivery/profile', icon: FiUser, label: 'My Profile' },
    { to: '/delivery/reset-password', icon: FiKey, label: 'Change Password' },
  ] },
]

const Sidebar = ({ onNavigate, onLogout }) => {
  const location = useLocation()
  const isOrderPath = location.pathname.startsWith('/delivery/orders') || ['/delivery/assigned', '/delivery/pending', '/delivery/completed'].some(
    (path) => location.pathname === path || location.pathname.startsWith(`${path}/`)
  )
  const [ordersOpen, setOrdersOpen] = useState(isOrderPath)

  useEffect(() => {
    if (isOrderPath) setOrdersOpen(true)
  }, [isOrderPath])

  const active = (to) => {
    const [path, search = ''] = to.split('?')
    if (location.pathname !== path && !(path !== '/delivery/dashboard' && location.pathname.startsWith(`${path}/`))) return false
    if (!search) return location.pathname === path || location.pathname.startsWith(`${path}/`)
    const expected = new URLSearchParams(search)
    const current = new URLSearchParams(location.search)
    return [...expected.entries()].every(([key, value]) => current.get(key) === value)
  }

  return (
    <aside className="flex h-full w-64 flex-col bg-dark text-white">
      <Link to="/delivery/dashboard" onClick={onNavigate} className="flex shrink-0 items-center gap-3 border-b border-white/10 px-4 py-4">
        <div className="flex h-10 w-12 items-center justify-center overflow-hidden rounded-lg bg-white p-1"><img src={logo} alt="OpenWholesale" className="h-full w-full object-contain" /></div>
        <div className="min-w-0"><div className="truncate font-semibold">OpenWholesale</div><div className="text-xs text-white/55">Partner Panel</div></div>
      </Link>

      <nav className="no-scrollbar min-h-0 flex-1 space-y-3 overflow-y-auto px-3 py-3">
        {groups.map((group) => (
          <section key={group.label} className="rounded-xl border border-white/10 bg-white/[0.035] p-2">
            <p className="px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.15em] text-white/45">{group.label}</p>
            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon

                if (item.children) {
                  const childActive = item.children.some((child) => active(child.to))
                  return (
                    <div key={item.key || item.label}>
                      <button
                        type="button"
                        onClick={() => setOrdersOpen((current) => !current)}
                        className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${childActive ? 'bg-white/10 font-semibold text-white' : 'text-white/75 hover:bg-white/10 hover:text-white'}`}
                        aria-expanded={ordersOpen}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span className="flex-1 text-left">{item.label}</span>
                        <FiChevronDown className={`h-4 w-4 shrink-0 transition-transform ${ordersOpen ? 'rotate-180' : ''}`} />
                      </button>

                      {ordersOpen && (
                        <div className="mt-1 space-y-1 border-l border-white/10 pl-3 ml-5">
                          {item.children.map((child) => {
                            const ChildIcon = child.icon
                            const isActive = active(child.to)
                            return (
                              <Link
                                key={child.to}
                                to={child.to}
                                onClick={onNavigate}
                                className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs transition-colors ${isActive ? 'bg-primary font-semibold text-white shadow-sm' : 'text-white/70 hover:bg-white/10 hover:text-white'}`}
                              >
                                <ChildIcon className="h-3.5 w-3.5 shrink-0" />
                                <span>{child.label}</span>
                              </Link>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  )
                }

                const isActive = active(item.to)
                return (
                  <Link key={item.to} to={item.to} onClick={onNavigate} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${isActive ? 'bg-primary font-semibold text-white shadow-sm' : 'text-white/75 hover:bg-white/10 hover:text-white'}`}>
                    <Icon className="h-4 w-4 shrink-0" /><span>{item.label}</span>
                  </Link>
                )
              })}
            </div>
          </section>
        ))}
      </nav>

      <div className="shrink-0 border-t border-white/10 p-3">
        <button onClick={onLogout} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-white/75 transition-colors hover:bg-red-500/10 hover:text-red-400">
          <FiLogOut className="h-4 w-4 shrink-0" /><span>Logout</span>
        </button>
      </div>
    </aside>
  )
}

export default Sidebar
