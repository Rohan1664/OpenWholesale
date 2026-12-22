import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useSelector, useDispatch } from 'react-redux'
import { useTranslation } from 'react-i18next'
import {
  FiShoppingCart,
  FiMenu,
  FiX,
  FiChevronDown,
  FiSettings,
  FiLogOut,
  FiPackage
} from 'react-icons/fi'
import { logout } from '../../redux/slices/authSlice'
import LanguageSwitcher from './LanguageSwitcher'
import categoryService from '../../services/categoryService'
import logo from '../../assets/icons/logo2.png'
import ProductSearch from '../customer/ProductSearch'
import { useLoginModal } from '../../context/LoginModalContext'

const Header = () => {
  const { t } = useTranslation()
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const { openLogin } = useLoginModal()

  const { user, token } = useSelector((state) => state.auth)
  const { cart } = useSelector((state) => state.cart)
  const isAdmin = Boolean(token && user?.role === 'admin')
  const isCustomer = Boolean(token && user?.role === 'customer')

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [mobileCategoriesOpen, setMobileCategoriesOpen] = useState(false)
  const [categories, setCategories] = useState([])
  const [categoriesOpen, setCategoriesOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)

  const categoryMenuRef = useRef(null)
  const accountMenuRef = useRef(null)
  const mobileMenuRef = useRef(null)
  const mobileButtonRef = useRef(null)

  useEffect(() => {
    if (isAdmin) {
      setCategories([])
      return undefined
    }

    let mounted = true

    categoryService.getCategories()
      .then((response) => {
        if (!mounted) return

        const list = Array.isArray(response?.data)
          ? response.data
          : Array.isArray(response?.data?.categories)
            ? response.data.categories
            : Array.isArray(response?.categories)
              ? response.categories
              : []

        setCategories(list.filter((item) => item?.isActive !== false))
      })
      .catch(() => {})

    return () => {
      mounted = false
    }
  }, [isAdmin])

  // Close menus when clicking outside
  useEffect(() => {
    const close = (event) => {
      if (!categoryMenuRef.current?.contains(event.target)) {
        setCategoriesOpen(false)
      }

      if (!accountMenuRef.current?.contains(event.target)) {
        setAccountOpen(false)
      }

      if (
        isMobileMenuOpen &&
        !mobileMenuRef.current?.contains(event.target) &&
        !mobileButtonRef.current?.contains(event.target)
      ) {
        setIsMobileMenuOpen(false)
        setMobileCategoriesOpen(false)
      }
    }

    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [isMobileMenuOpen])

  // Close mobile menu after navigation
  useEffect(() => {
    setIsMobileMenuOpen(false)
    setMobileCategoriesOpen(false)
  }, [location.pathname, location.search])

  const handleLogout = () => {
    dispatch(logout())
    navigate('/')
    setIsMobileMenuOpen(false)
    setMobileCategoriesOpen(false)
  }

  const closeMobileMenu = () => {
    setIsMobileMenuOpen(false)
    setMobileCategoriesOpen(false)
  }

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen((value) => !value)
    setMobileCategoriesOpen(false)
  }

  const navLinks = [
    { to: '/', label: t('nav.home') },
    { to: '/shop?sort=discount', label: t('nav.deals') },
    { to: '/shop?sort=popular', label: t('nav.topSellers') },
    { to: '/shop?sort=newest', label: t('nav.newArrivals') },
  ]

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-white shadow-sm">

      {/* Top Header */}
      <div className="border-b border-border bg-cream">
        <div className="container-custom py-2 sm:py-2.5">
          <div className="flex min-w-0 items-center justify-between gap-2 sm:gap-4">

            {/* Logo */}
            <Link to="/" className="flex min-w-0 items-center">
              <div className="flex h-10 w-28 shrink-0 items-center sm:h-12 sm:w-32 lg:h-14 lg:w-36">
                <img
                  src={logo}
                  alt="OpenWholesale Logo"
                  className="h-full w-full object-contain"
                />
              </div>
            </Link>

            {/* Desktop Search: live recommendations (maximum 10) */}
            {!isAdmin && <div className="hidden flex-1 lg:block lg:max-w-2xl lg:px-6 xl:px-10">
              <ProductSearch className="w-full max-w-none" />
            </div>}

            {/* Right Side */}
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">

              {/* Language */}
              <div className="md:hidden">
                <LanguageSwitcher compact />
              </div>

              <div className="hidden md:block">
                <LanguageSwitcher />
              </div>

              {token ? (
                <>
                  {isAdmin ? (
                    <Link to="/admin/dashboard" className="btn-primary px-4 py-2 text-sm font-semibold">Dashboard</Link>
                  ) : isCustomer ? (
                    <Link
                      to="/cart"
                      className="relative rounded-lg p-2 hover:bg-white"
                      aria-label={t('nav.cart')}
                    >
                      <FiShoppingCart className="h-5 w-5 text-dark sm:h-6 sm:w-6" />
                      {cart?.totalItems > 0 && (
                        <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-white sm:h-5 sm:min-w-5 sm:text-xs">{cart.totalItems}</span>
                      )}
                    </Link>
                  ) : null}

                  {/* Mobile Menu Button */}
                  {!isAdmin && <>
                  <button
                    ref={mobileButtonRef}
                    type="button"
                    onClick={toggleMobileMenu}
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-white lg:hidden"
                    aria-label={isMobileMenuOpen ? t('common.close') : 'Menu'}
                    aria-expanded={isMobileMenuOpen}
                  >
                    {isMobileMenuOpen
                      ? <FiX className="h-5 w-5" />
                      : <FiMenu className="h-5 w-5" />}
                  </button>
                  </>}

                  {/* Customer Account */}
                  {isCustomer && <div
                    ref={accountMenuRef}
                    className="relative hidden sm:block"
                  >
                    <button
                      type="button"
                      onClick={() => setAccountOpen((value) => !value)}
                      className="flex items-center gap-2 rounded-xl px-2.5 py-1.5 hover:bg-white"
                      aria-expanded={accountOpen}
                    >
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 font-semibold text-primary">
                        {String(user?.name || 'U').slice(0, 1).toUpperCase()}
                      </span>

                      <span className="hidden text-left lg:block">
                        <span className="block max-w-32 truncate text-sm font-semibold text-dark">
                          {user?.name}
                        </span>
                        <span className="block text-[11px] text-secondary">
                          My Account
                        </span>
                      </span>

                      <FiChevronDown
                        className={`h-4 w-4 text-secondary transition-transform ${
                          accountOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {accountOpen && (
                      <div className="absolute right-0 top-full z-[90] mt-2 w-56 overflow-hidden rounded-xl border border-border bg-white py-2 shadow-xl">
                        <Link
                          to="/profile"
                          onClick={() => setAccountOpen(false)}
                          className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-cream"
                        >
                          <FiSettings />
                          Account Settings
                        </Link>

                        <Link
                          to="/orders"
                          onClick={() => setAccountOpen(false)}
                          className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-cream"
                        >
                          <FiPackage />
                          My Orders
                        </Link>

                        <button
                          type="button"
                          onClick={handleLogout}
                          className="flex w-full items-center gap-3 border-t border-border px-4 py-3 text-left text-sm text-red-600 hover:bg-red-50"
                        >
                          <FiLogOut />
                          {t('nav.logout')}
                        </button>
                      </div>
                    )}
                  </div>}
                </>
              ) : (
                <>
                  {/* Login */}
                  <button
                    type="button"
                    onClick={() => openLogin({ returnTo: `${location.pathname}${location.search}${location.hash}` })}
                    className="btn-outline px-2.5 py-2 text-xs sm:px-4 sm:text-sm"
                  >
                    {t('nav.login')}
                  </button>

                  {/* Register */}
                  <Link
                    to="/register"
                    className="btn-primary hidden px-4 py-2 text-sm sm:inline-flex"
                  >
                    {t('nav.register')}
                  </Link>

                  {/* Mobile Menu Button */}
                  <button
                    ref={mobileButtonRef}
                    type="button"
                    onClick={toggleMobileMenu}
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-white lg:hidden"
                    aria-label={isMobileMenuOpen ? t('common.close') : 'Menu'}
                    aria-expanded={isMobileMenuOpen}
                  >
                    {isMobileMenuOpen
                      ? <FiX className="h-5 w-5" />
                      : <FiMenu className="h-5 w-5" />}
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Mobile Search: same live recommendations as desktop */}
          {!isAdmin && <div className="mt-2.5 lg:hidden">
            <ProductSearch className="w-full max-w-none" />
          </div>}
        </div>
      </div>

      {/* Desktop Navigation */}
      <nav className={`${isAdmin ? 'hidden' : 'container-custom py-2'}`}>
        <div className="flex items-center justify-between gap-3">

          <div className="hidden min-w-0 flex-1 items-center gap-5 overflow-visible whitespace-nowrap lg:flex lg:gap-6">

            <Link
              to="/"
              className="shrink-0 text-sm font-medium hover:text-primary"
            >
              {t('nav.home')}
            </Link>

            {/* Desktop Categories */}
            <div ref={categoryMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setCategoriesOpen((v) => !v)}
                className="flex items-center gap-1 text-sm font-medium hover:text-primary"
                aria-expanded={categoriesOpen}
              >
                {t('nav.categories')}

                <FiChevronDown
                  className={`h-4 w-4 transition-transform ${
                    categoriesOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {categoriesOpen && (
                <div className="absolute left-0 top-full z-[80] mt-3 max-h-[65vh] w-[680px] max-w-[calc(100vw-2rem)] overflow-y-auto rounded-2xl border border-border bg-white p-3 shadow-2xl lg:p-4">

                  <div className="mb-3 flex items-center justify-between border-b border-border pb-3">
                    <span className="text-sm font-semibold text-dark">
                      {t('nav.categories')}
                    </span>

                    <Link
                      to="/categories"
                      onClick={() => setCategoriesOpen(false)}
                      className="text-xs font-semibold text-primary"
                    >
                      View all
                    </Link>
                  </div>

                  <div className="grid grid-cols-3 gap-2 lg:grid-cols-5">
                    {categories.map((category) => (
                      <Link
                        key={category._id}
                        to={`/categories?category=${category._id}`}
                        onClick={() => setCategoriesOpen(false)}
                        className="flex min-h-12 items-center gap-2 rounded-xl px-2.5 py-2 text-sm font-medium text-dark hover:bg-cream hover:text-primary"
                      >
                        <span className="text-lg">
                          {category.sticker || '📦'}
                        </span>

                        <span className="whitespace-normal leading-tight">
                          {category.name}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {navLinks.slice(1).map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className="shrink-0 text-sm font-medium hover:text-primary"
              >
                {link.label}
              </Link>
            ))}
          </div>

          {/* Desktop Customer Links */}
          {isCustomer && (
            <div className="ml-auto hidden items-center gap-5 lg:flex">
              <Link
                to="/orders"
                className="shrink-0 text-sm font-medium text-secondary hover:text-primary"
              >
                {t('nav.orders')}
              </Link>

              <Link
                to="/wishlist"
                className="shrink-0 text-sm font-medium text-secondary hover:text-primary"
              >
                {t('nav.wishlist')}
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Menu */}
        {isMobileMenuOpen && (
          <div
            ref={mobileMenuRef}
            className="mt-2 rounded-xl border border-border bg-white p-2 shadow-soft lg:hidden"
          >

            <Link
              to="/"
              onClick={closeMobileMenu}
              className="block rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-cream"
            >
              {t('nav.home')}
            </Link>

            {/* Categories */}
            <div className="border-b border-border">
              <button
                type="button"
                onClick={() => setMobileCategoriesOpen((v) => !v)}
                className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-cream"
                aria-expanded={mobileCategoriesOpen}
              >
                <span>{t('nav.categories')}</span>

                <FiChevronDown
                  className={`h-4 w-4 transition-transform ${
                    mobileCategoriesOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {mobileCategoriesOpen && (
                <div className="mb-2 grid max-h-72 grid-cols-2 gap-1 overflow-y-auto rounded-lg bg-cream-light p-1">
                  {categories.map((category) => (
                    <Link
                      key={category._id}
                      to={`/categories?category=${category._id}`}
                      onClick={closeMobileMenu}
                      className="rounded-lg px-3 py-2 text-xs hover:bg-white hover:text-primary"
                    >
                      {category.sticker || '📦'} {category.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Other Links */}
            <div className="mt-1 grid grid-cols-2 gap-1">
              {navLinks.slice(1).map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  onClick={closeMobileMenu}
                  className="rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-cream hover:text-primary"
                >
                  {link.label}
                </Link>
              ))}

              {token ? (
                <>
                  <Link
                    to="/orders"
                    onClick={closeMobileMenu}
                    className="rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-cream"
                  >
                    {t('nav.orders')}
                  </Link>

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="rounded-lg px-3 py-2.5 text-left text-sm font-medium text-secondary hover:bg-cream"
                  >
                    {t('nav.logout')}
                  </button>
                </>
              ) : (
                <Link
                  to="/register"
                  onClick={closeMobileMenu}
                  className="rounded-lg px-3 py-2.5 text-sm font-medium text-primary hover:bg-cream"
                >
                  {t('nav.register')}
                </Link>
              )}
            </div>
          </div>
        )}
      </nav>
    </header>
  )
}

export default Header