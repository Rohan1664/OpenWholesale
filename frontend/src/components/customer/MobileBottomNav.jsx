import { Link, useLocation } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { FiHome, FiGrid, FiTag, FiShoppingBag, FiUser } from 'react-icons/fi'

const MobileBottomNav=()=>{
 const {pathname}=useLocation()
 const {user,token}=useSelector((state)=>state.auth)
 if(token && user?.role !== 'customer') return null
 const items=[['/',FiHome,'Home'],['/categories',FiGrid,'Categories'],['/shop?sort=discount',FiTag,'Deals'],['/orders',FiShoppingBag,'Orders'],['/profile',FiUser,'Account']]
 return <nav className="fixed bottom-0 left-0 right-0 z-50 flex h-14 items-center justify-around border-t bg-white shadow-lg md:hidden">
 {items.map(([to,Icon,label])=><Link key={label} to={to} className={`flex min-w-0 flex-col items-center gap-0.5 text-[10px] ${pathname===to?'text-primary':'text-gray-500'}`}><Icon className="h-4 w-4"/><span>{label}</span></Link>)}
 </nav>
}
export default MobileBottomNav
