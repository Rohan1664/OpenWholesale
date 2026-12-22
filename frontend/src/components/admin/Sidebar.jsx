import { Link, useLocation } from 'react-router-dom'
import {
  FiBarChart2, FiBox, FiCreditCard, FiGrid, FiHome, FiImage,
  FiPackage, FiSettings, FiShoppingCart, FiTag, FiTruck, FiUsers, FiKey, FiMessageSquare, FiMail, FiFileText
} from 'react-icons/fi'
import logo from '../../assets/icons/logo2.png'

const groups = [
  { label: 'Overview', items: [{ to: '/admin/dashboard', icon: FiHome, label: 'Dashboard' }] },
  {
    label: 'Master Data', items: [
      { to: '/admin/products', icon: FiPackage, label: 'Products' },
      { to: '/admin/categories', icon: FiGrid, label: 'Categories' },
      { to: '/admin/inventory', icon: FiBox, label: 'Inventory' },
    ]
  },
  {
    label: 'Operations', items: [
      { to: '/admin/customers', icon: FiUsers, label: 'Customers' },
      { to: '/admin/orders', icon: FiShoppingCart, label: 'Orders' },
      { to: '/admin/payments', icon: FiCreditCard, label: 'Payments' },
      { to: '/admin/delivery-partners', icon: FiTruck, label: 'Delivery Partners' },
      { to: '/admin/coupons', icon: FiTag, label: 'Coupons' },
      { to: '/admin/banners', icon: FiImage, label: 'Banners' },
      { to: '/admin/pages', icon: FiFileText, label: 'Page Content' },
      { to: '/admin/feedback', icon: FiMessageSquare, label: 'Feedback' },
      { to: '/admin/contacts', icon: FiMail, label: 'Contact Messages' }
    ]
  },
  { label: 'Reports', items: [{ to: '/admin/reports', icon: FiBarChart2, label: 'Reports' }] },
  {
    label: 'System', items: [
      { to: '/admin/settings', icon: FiSettings, label: 'Settings' },
      { to: '/admin/reset-password', icon: FiKey, label: 'Change Password' },
    ]
  },
]

const Sidebar = ({ onNavigate }) => {
  const location = useLocation()
  const active = (to) => location.pathname === to || (to !== '/admin/dashboard' && location.pathname.startsWith(`${to}/`))

  return (
    <aside className="flex h-full w-64 flex-col bg-dark text-white">
      <Link to="/admin/dashboard" onClick={onNavigate} className="flex shrink-0 items-center gap-3 border-b border-white/10 px-4 py-4">
        <div className="flex h-10 w-12 items-center justify-center overflow-hidden rounded-lg bg-white p-1"><img src={logo} alt="OpenWholesale" className="h-full w-full object-contain" /></div>
        <div className="min-w-0">
          <div className="truncate font-semibold">OpenWholesale</div>
          <div className="text-xs text-white/55">Admin • Demo</div>
        </div>
      </Link>

      <nav className="no-scrollbar min-h-0 flex-1 space-y-3 overflow-y-auto px-3 py-3">
        {groups.map((group) => (
          <section key={group.label} className="rounded-xl border border-white/10 bg-white/[0.035] p-2">
            <p className="px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.15em] text-white/45">{group.label}</p>
            <div className="space-y-1">
              {group.items.map((item) => {
                const isActive = active(item.to)
                const Icon = item.icon
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={onNavigate}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${isActive ? 'bg-primary font-semibold text-white shadow-sm' : 'text-white/75 hover:bg-white/10 hover:text-white'
                      }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                )
              })}
            </div>
          </section>
        ))}
      </nav>
    </aside>
  )
}

export default Sidebar
