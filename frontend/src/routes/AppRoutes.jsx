import { Routes, Route, Navigate } from 'react-router-dom'
import CustomerLayout from '../layouts/CustomerLayout'
import AdminLayout from '../layouts/AdminLayout'
import DeliveryLayout from '../layouts/DeliveryLayout'
import ProtectedRoute from '../components/common/ProtectedRoute'
import ScrollToTop from '../components/common/ScrollToTop'
import Register from '../pages/auth/Register'
import ForgotPassword from '../pages/auth/ForgotPassword'
import ResetPassword from '../pages/auth/ResetPassword'
import ChangePassword from '../pages/auth/ChangePassword'

import Home from '../pages/customer/Home'
import Shop from '../pages/customer/Shop'
import Categories from '../pages/customer/Categories'
import ProductDetails from '../pages/customer/ProductDetails'
import Cart from '../pages/customer/Cart'
import Checkout from '../pages/customer/Checkout'
import Orders from '../pages/customer/Orders'
import OrderDetails from '../pages/customer/OrderDetails'
import PaymentHistory from '../pages/customer/PaymentHistory'
import Profile from '../pages/customer/Profile'
import Addresses from '../pages/customer/Addresses'
import Wishlist from '../pages/customer/Wishlist'
import OrderSuccess from '../pages/customer/OrderSuccess'
import OutstandingBalance from '../pages/customer/OutstandingBalance'
import Invoice from '../pages/customer/Invoice'
import About from '../pages/customer/About'
import Contact from '../pages/customer/Contact'
import PrivacyPolicy from '../pages/customer/PrivacyPolicy'
import TermsConditions from '../pages/customer/TermsConditions'
import NotFound from '../pages/NotFound'


import Dashboard from '../pages/admin/Dashboard'
import Products from '../pages/admin/Products'
import CategoriesAdmin from '../pages/admin/Categories'
import OrdersAdmin from '../pages/admin/Orders'
import CreateOrderAdmin from '../pages/admin/CreateOrder'
import OrderDetailAdmin from '../pages/admin/OrderDetail'
import Customers from '../pages/admin/Customers'
import CustomerDetailAdmin from '../pages/admin/CustomerDetail'
import DeliveryPartners from '../pages/admin/DeliveryPartners'
import DeliveryPartnerDetailAdmin from '../pages/admin/DeliveryPartnerDetail'
import Coupons from '../pages/admin/Coupons'
import Payments from '../pages/admin/Payments'
import Inventory from '../pages/admin/Inventory'
import Banners from '../pages/admin/Banners'
import Reports from '../pages/admin/Reports'
import ReportDetail from '../pages/admin/reports/ReportDetail'
import Settings from '../pages/admin/Settings'
import FeedbackAdmin from '../pages/admin/Feedback'
import Contacts from '../pages/admin/Contacts'
import PageContentManager from '../pages/admin/PageContentManager'

import DeliveryDashboard from '../pages/delivery/Dashboard'
import PaymentCollection from '../pages/delivery/PaymentCollection'
import DeliveryProfile from '../pages/delivery/Profile'
import WalkinOrder from '../pages/delivery/WalkinOrder'
import DeliveryHistory from '../pages/delivery/DeliveryHistory'


const AppRoutes = () => {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password/:token" element={<ResetPassword />} />

        <Route element={<CustomerLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/categories" element={<Categories />} />
          <Route path="/product/:id" element={<ProductDetails />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/privacy-policy" element={<PrivacyPolicy />} />
          <Route path="/terms-conditions" element={<TermsConditions />} />
          <Route element={<ProtectedRoute roles={['customer']} />}>
            <Route path="/cart" element={<Cart />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/orders" element={<Orders />} />
            <Route path="/orders/:id" element={<OrderDetails />} />
            <Route path="/order-success/:id" element={<OrderSuccess />} />
            <Route path="/payment-history" element={<PaymentHistory />} />
            <Route path="/outstanding-balance" element={<OutstandingBalance />} />
            <Route path="/invoice/:orderId" element={<Invoice />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/addresses" element={<Addresses />} />
            <Route path="/wishlist" element={<Wishlist />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute roles={['admin']} />}>
          <Route element={<AdminLayout />}>
            <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="/admin/dashboard" element={<Dashboard />} />
            <Route path="/admin/products" element={<Products />} />
            <Route path="/admin/products/add" element={<Navigate to="/admin/products" replace />} />
            <Route path="/admin/products/edit/:id" element={<Navigate to="/admin/products" replace />} />
            <Route path="/admin/categories" element={<CategoriesAdmin />} />
            <Route path="/admin/orders" element={<OrdersAdmin />} />
            <Route path="/admin/orders/new" element={<CreateOrderAdmin />} />
            <Route path="/admin/orders/:id" element={<OrderDetailAdmin />} />
            <Route path="/admin/customers" element={<Customers />} />
            <Route path="/admin/customers/:id" element={<CustomerDetailAdmin />} />
            <Route path="/admin/delivery-partners" element={<DeliveryPartners />} />
            <Route path="/admin/delivery-partners/:id" element={<DeliveryPartnerDetailAdmin />} />
            <Route path="/admin/coupons" element={<Coupons />} />
            <Route path="/admin/payments" element={<Payments />} />
            <Route path="/admin/inventory" element={<Inventory />} />
            <Route path="/admin/banners" element={<Banners />} />
            <Route path="/admin/reports" element={<Reports />} />
            <Route path="/admin/reports/:section/:reportName" element={<ReportDetail />} />
            <Route path="/admin/settings" element={<Settings />} />
            <Route path="/admin/pages" element={<PageContentManager />} />
            <Route path="/admin/feedback" element={<FeedbackAdmin />} />
            <Route path="/admin/contacts" element={<Contacts />} />
            <Route path="/admin/reset-password" element={<ChangePassword />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute roles={['delivery']} />}>
          <Route element={<DeliveryLayout />}>
            <Route path="/delivery" element={<Navigate to="/delivery/dashboard" replace />} />
            <Route path="/delivery/dashboard" element={<DeliveryDashboard />} />
            <Route path="/delivery/products" element={<Products />} />
            <Route path="/delivery/categories" element={<CategoriesAdmin />} />
            <Route path="/delivery/customers" element={<Customers />} />
            <Route path="/delivery/customers/:id" element={<CustomerDetailAdmin />} />
            <Route path="/delivery/orders" element={<OrdersAdmin />} />
            <Route path="/delivery/orders/new" element={<CreateOrderAdmin />} />
            <Route path="/delivery/orders/:id" element={<OrderDetailAdmin />} />
            <Route path="/delivery/payments" element={<Payments />} />
            <Route path="/delivery/assigned" element={<Navigate to="/delivery/orders?view=assigned" replace />} />
            <Route path="/delivery/pending" element={<Navigate to="/delivery/orders?view=pending" replace />} />
            <Route path="/delivery/completed" element={<Navigate to="/delivery/orders?view=completed" replace />} />
            <Route path="/delivery/walkin" element={<WalkinOrder />} />
            <Route path="/delivery/history" element={<DeliveryHistory />} />
            <Route path="/delivery/assigned/:id" element={<OrderDetailAdmin />} />
            <Route path="/delivery/assigned/:id/payment" element={<PaymentCollection />} />
            <Route path="/delivery/profile" element={<DeliveryProfile />} />
            <Route path="/delivery/reset-password" element={<ChangePassword />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  )
}

export default AppRoutes