import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { motion, AnimatePresence } from 'framer-motion'

import {
  FiArrowRight,
  FiTruck,
  FiShield,
  FiRefreshCw,
  FiTag,
  FiStar,
    FiShoppingBag,
  FiTrendingUp,
  FiPackage,
  FiUsers,
  FiCheckCircle,
  FiPercent,
  FiHome,
  FiCoffee,
  FiBriefcase,
  FiShoppingCart,
  FiChevronLeft,
  FiChevronRight,
} from 'react-icons/fi'

import ProductCard from '../../components/customer/ProductCard'
import CategoryCard from '../../components/customer/CategoryCard'

import productService from '../../services/productService'
import categoryService from '../../services/categoryService'
import adminService from '../../services/adminService'
import pageContentService from '../../services/pageContentService'

import Loader from '../../components/common/Loader'
import toast from 'react-hot-toast'

// Animation variants
const fadeInUp = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: "easeOut" } }
}

const fadeInLeft = {
  hidden: { opacity: 0, x: -50 },
  visible: { opacity: 1, x: 0, transition: { duration: 0.7, ease: "easeOut" } }
}

const fadeInRight = {
  hidden: { opacity: 0, x: 50 },
  visible: { opacity: 1, x: 0, transition: { duration: 0.7, ease: "easeOut" } }
}

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.3
    }
  }
}


const HeroBannerCard = ({ banner }) => {
  const navigate = useNavigate()
  const openLink = () => {
    if (!banner?.link) return
    if (/^https?:\/\//i.test(banner.link)) window.location.href = banner.link
    else navigate(banner.link)
  }

  return (
    <div className="relative mx-auto min-h-[300px] w-full max-w-6xl overflow-hidden rounded-2xl border border-border bg-dark shadow-medium sm:min-h-[360px] sm:rounded-3xl lg:min-h-[390px]">
      {banner?.image?.url ? (
        <img src={banner.image.url} alt={banner.title || 'Hero offer'} className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-primary/80 to-dark" />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-black/10" />
      <div className="absolute inset-x-0 bottom-0 p-4 text-white sm:p-6 lg:p-7">
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-white/80">Featured offer</p>
        {banner?.link ? (
          <button type="button" onClick={openLink} className="block text-left text-xl font-bold leading-tight underline-offset-4 hover:underline sm:text-2xl lg:text-3xl">{banner?.title || 'OpenWholesale Special Offer'}</button>
        ) : (
          <h2 className="text-xl font-bold leading-tight sm:text-2xl lg:text-3xl">{banner?.title || 'OpenWholesale Special Offer'}</h2>
        )}
        <p className="mt-2 max-w-md text-sm leading-6 text-white/85">{banner?.subtitle || 'Add a Hero Banner from Admin to control this image, title, description and offer link.'}</p>
        {banner?.link && <button type="button" onClick={openLink} className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-xs font-bold text-dark shadow-lg hover:bg-cream sm:mt-5 sm:gap-2 sm:rounded-xl sm:px-5 sm:py-3 sm:text-sm">{banner.buttonText || 'View Offer'}<FiArrowRight /></button>}
      </div>
    </div>
  )
}

const Home = () => {
  const [storeSettings, setStoreSettings] = useState(null)
  const { t } = useTranslation()
  useEffect(() => { adminService.getPublicSettings().then((r)=>setStoreSettings(r.data)).catch(()=>{}) }, [])
  const navigate = useNavigate()

  // =========================================================
  // STATE
  // =========================================================

  const [categories, setCategories] = useState([])
  const [featuredProducts, setFeaturedProducts] = useState([])
  const [bestsellers, setBestsellers] = useState([])

  const [searchTerm, setSearchTerm] = useState('')
  const [isLoading, setIsLoading] = useState(true)

  // Banner popup
  const [popupBanners, setPopupBanners] = useState([])
  const [heroBanners, setHeroBanners] = useState([])
  const [currentHeroIndex, setCurrentHeroIndex] = useState(0)

  // Deals carousel
  const [currentDealIndex, setCurrentDealIndex] = useState(0)
  const [isAutoPlaying, setIsAutoPlaying] = useState(true)

  // Dynamic CMS content
  const [homeContent, setHomeContent] = useState(null)

  useEffect(() => {
    const fetchHomeContent = async () => {
      try {
        const res = await pageContentService.getPageContent('home')
        if (res?.data?.content) {
          setHomeContent(res.data.content)
        }
      } catch (err) {
        console.error('Failed to load dynamic home content:', err)
      }
    }
    fetchHomeContent()
  }, [])


  // =========================================================
  // FETCH HOME PAGE DATA
  // =========================================================

  useEffect(() => {
    let isMounted = true

    const fetchData = async () => {
      try {
        const [
          categoriesRes,
          featuredRes,
          bestsellersRes,
        ] = await Promise.all([
          categoryService.getCategories(),
          productService.getFeaturedProducts(),
          productService.getBestsellerProducts(),
        ])

        if (!isMounted) return

        const categoryList = Array.isArray(categoriesRes?.data)
          ? categoriesRes.data
          : Array.isArray(categoriesRes?.data?.categories)
            ? categoriesRes.data.categories
            : Array.isArray(categoriesRes?.categories)
              ? categoriesRes.categories
              : []
        setCategories(categoryList.filter((category) => category?.isActive !== false))

        setFeaturedProducts(
          Array.isArray(featuredRes?.data)
            ? featuredRes.data
            : []
        )

        setBestsellers(
          Array.isArray(bestsellersRes?.data)
            ? bestsellersRes.data
            : []
        )
      } catch (error) {
        if (!isMounted) return

        console.error(
          'Error fetching homepage data:',
          error
        )

        toast.error(
          error?.response?.data?.message ||
          error?.message ||
          'Unable to load data. Please try again.'
        )
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    fetchData()

    return () => {
      isMounted = false
    }
  }, [])

  // =========================================================
  // FETCH ADMIN CONTROLLED POPUP BANNER
  // =========================================================

  useEffect(() => {
    const fetchPopupBanners = async () => {
      try {
        const response = await adminService.getPublicBanners()

        const banners = Array.isArray(response?.data)
          ? response.data
          : []

        const promotionalBanners = banners
          .filter((banner) => banner.isActive === true && banner.image?.url && banner.bannerType === 'promotional')
          .sort((a, b) => (Number(a.displayOrder) || 0) - (Number(b.displayOrder) || 0))
        const heroes = banners
          .filter((banner) => banner.isActive === true && banner.image?.url && banner.bannerType === 'hero')
          .sort((a, b) => (Number(a.displayOrder) || 0) - (Number(b.displayOrder) || 0))

        setPopupBanners(promotionalBanners)
        setHeroBanners(heroes)
        setCurrentHeroIndex(0)
      } catch (error) {
        console.error('Failed to load promotional banners:', error)
      }
    }

    fetchPopupBanners()
  }, [])

  useEffect(() => {
    if (heroBanners.length <= 1) return undefined
    const interval = setInterval(() => {
      setCurrentHeroIndex((previous) => (previous + 1) % heroBanners.length)
    }, 4500)
    return () => clearInterval(interval)
  }, [heroBanners.length])

  const heroBanner = heroBanners[currentHeroIndex] || null

  // =========================================================
  // AUTO-PLAY FOR DEALS CAROUSEL
  // =========================================================

  useEffect(() => {
    if (!isAutoPlaying || popupBanners.length === 0) return

    const interval = setInterval(() => {
      setCurrentDealIndex((prev) => (prev + 1) % popupBanners.length)
    }, 5000)

    return () => clearInterval(interval)
  }, [isAutoPlaying, popupBanners.length])

  // =========================================================
  // SEARCH
  // =========================================================

  const handleSearch = (e) => {
    e.preventDefault()

    const query = searchTerm.trim()

    if (!query) {
      navigate('/shop')
      return
    }

    navigate(
      `/shop?search=${encodeURIComponent(query)}`
    )
  }

  // =========================================================
  // CAROUSEL NAVIGATION
  // =========================================================

  const nextDeal = () => {
    setCurrentDealIndex((prev) => (prev + 1) % popupBanners.length)
    setIsAutoPlaying(false)
    setTimeout(() => setIsAutoPlaying(true), 10000)
  }

  const prevDeal = () => {
    setCurrentDealIndex((prev) => (prev - 1 + popupBanners.length) % popupBanners.length)
    setIsAutoPlaying(false)
    setTimeout(() => setIsAutoPlaying(true), 10000)
  }

  // =========================================================
  // BENEFITS
  // =========================================================

  const benefitIcons = [FiTag, FiPercent, FiTruck, FiShield, FiRefreshCw]

  const benefits =
    homeContent?.features && homeContent.features.length > 0
      ? homeContent.features.map((feat, idx) => ({
          icon: benefitIcons[idx % benefitIcons.length],
          title: feat.title,
          description: feat.description,
        }))
      : [
          {
            icon: FiTag,
            title: t('home.bestPrices', {
              defaultValue: 'Best Wholesale Prices',
            }),
            description: t('home.bestPriceDescription', {
              defaultValue: 'Competitive prices for every business',
            }),
          },
          {
            icon: FiPercent,
            title: t('home.bulkDiscounts', {
              defaultValue: 'Bulk Discounts',
            }),
            description: t('home.bulkDiscountDescription', {
              defaultValue: 'Save more when you order more',
            }),
          },
          {
            icon: FiTruck,
            title: t('home.fastDelivery', {
              defaultValue: 'Fast Delivery',
            }),
            description: t('home.fastDeliveryDescription', {
              defaultValue: 'Reliable delivery to your doorstep',
            }),
          },
          {
            icon: FiShield,
            title: t('home.securePayments', {
              defaultValue: 'Secure Payments',
            }),
            description: t('home.securePaymentsDescription', {
              defaultValue: 'Safe and trusted payment options',
            }),
          },
          {
            icon: FiRefreshCw,
            title: t('home.easyReturns', {
              defaultValue: 'Easy Returns',
            }),
            description: t('home.easyReturnsDescription', {
              defaultValue: 'Simple support when you need it',
            }),
          },
        ]

  // =========================================================
  // BUSINESS TYPES
  // =========================================================

  const businessTypes = [
    {
      icon: FiShoppingBag,
      title: 'Kirana Store',
      description: 'Daily grocery essentials',
      link: '/shop',
    },
    {
      icon: FiCoffee,
      title: 'Restaurant & Cafe',
      description: 'Bulk food supplies',
      link: '/shop',
    },
    {
      icon: FiHome,
      title: 'Hotel',
      description: 'Hospitality essentials',
      link: '/shop',
    },
    {
      icon: FiBriefcase,
      title: 'Business & Institution',
      description: 'Regular bulk requirements',
      link: '/shop',
    },
  ]

  // =========================================================
  // BULK DISCOUNTS
  // =========================================================

  const bulkDiscounts = [
    {
      amount: '₹1,000+',
      discount: '3% OFF',
    },
    {
      amount: '₹2,500+',
      discount: '5% OFF',
    },
    {
      amount: '₹5,000+',
      discount: '8% OFF',
    },
    {
      amount: '₹10,000+',
      discount: '12% OFF',
    },
  ]

  // =========================================================
  // STATS
  // =========================================================

  const stats =
    homeContent?.stats && homeContent.stats.length > 0
      ? homeContent.stats.map((s) => ({
          value: s.value,
          label: s.label,
        }))
      : [
          {
            value: 'Demo',
            label: t('home.happyBusinesses', {
              defaultValue: 'Happy Businesses',
            }),
          },
          {
            value: 'Demo',
            label: t('home.trustedWholesalers', {
              defaultValue: 'Trusted Products',
            }),
          },
          {
            value: 'Demo',
            label: t('home.productsAvailable', {
              defaultValue: 'Products Available',
            }),
          },
          {
            value: 'Demo area',
            label: t('home.deliveryNetwork', {
              defaultValue: 'Delivery Network',
            }),
          },
          {
            value: 'Demo',
            label: t('home.support', {
              defaultValue: 'Customer Support',
            }),
          },
        ]

  // =========================================================
  // LOADING
  // =========================================================

  if (isLoading) {
    return <Loader />
  }

  // =========================================================
  // REDESIGNED HOMEPAGE UI
  // =========================================================

  return (
    <div className="overflow-x-hidden bg-white text-dark">
      {/* 1. HERO */}
      <section className="relative overflow-hidden bg-cream-light">
        <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-primary/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 -left-24 h-96 w-96 rounded-full bg-primary/10 blur-3xl" />
        <div className="container-custom relative z-10 py-10 sm:py-14 lg:py-20">
          <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-12">
            <motion.div initial="hidden" animate="visible" variants={fadeInLeft}>
              <span className="mb-4 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-semibold text-primary shadow-sm sm:text-sm">
                <FiStar />
                {storeSettings?.trustedTitle || t('home.heroBadge', { defaultValue: 'Your Trusted Wholesale Partner' })}
              </span>
              <h1 className="max-w-2xl text-4xl font-extrabold leading-tight tracking-tight text-dark sm:text-5xl lg:text-6xl">
                {homeContent?.heroTitle || t('home.heroTitle', { defaultValue: 'Wholesale Grocery Shopping' })}{' '}
                <span className="text-primary">{homeContent?.heroHighlight || t('home.heroSubtitle', { defaultValue: 'Made Simple' })}</span>
              </h1>
              <p className="mt-5 max-w-xl text-base leading-7 text-secondary sm:text-lg">
                {homeContent?.heroSubtitle || t('home.heroDescription', { defaultValue: 'Quality grocery products, competitive wholesale prices, and reliable delivery — everything your business needs in one place.' })}
              </p>

              <form onSubmit={handleSearch} className="mt-7 flex w-full max-w-xl items-center gap-2 rounded-xl border border-border bg-white p-2 shadow-medium">
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={t('home.searchPlaceholder', { defaultValue: 'Search products, brands or categories...' })}
                  className="min-w-0 flex-1 border-0 bg-transparent px-3 py-2.5 text-sm text-dark outline-none focus:ring-0 sm:text-base"
                />
                <button type="submit" className="btn-primary shrink-0 px-4 py-2.5 text-sm">Search</button>
              </form>

              <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-secondary">
                {['Trusted products', 'Wholesale pricing', 'Reliable service'].map((item) => (
                  <span key={item} className="inline-flex items-center gap-2"><FiCheckCircle className="text-primary" />{item}</span>
                ))}
              </div>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link to="/shop" className="btn-primary inline-flex items-center">{t('home.shopNow', { defaultValue: 'Shop Now' })}<FiArrowRight className="ml-2" /></Link>
                <Link to="/shop?sort=discount" className="btn-secondary inline-flex items-center">{t('home.exploreDeals', { defaultValue: 'Explore Deals' })}<FiTag className="ml-2" /></Link>
              </div>
            </motion.div>

            <motion.div initial="hidden" animate="visible" variants={fadeInRight} className="relative">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={heroBanner?._id || currentHeroIndex} initial={{ opacity: 0, x: 35 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -35 }} transition={{ duration: 0.4 }}>
                  <HeroBannerCard banner={heroBanner} />
                </motion.div>
              </AnimatePresence>
              {heroBanners.length > 1 && (
                <div className="mt-4 flex justify-center gap-2">
                  {heroBanners.map((banner, index) => (
                    <button key={banner._id || index} type="button" aria-label={`Show banner ${index + 1}`} onClick={() => setCurrentHeroIndex(index)} className={`h-2 rounded-full transition-all ${index === currentHeroIndex ? 'w-8 bg-primary' : 'w-2 bg-gray-300'}`} />
                  ))}
                </div>
              )}
            </motion.div>
          </div>
        </div>
      </section>

      {/* 2. BENEFITS STRIP */}
      <section className="border-b border-border bg-white">
        <div className="container-custom grid grid-cols-2 gap-4 py-6 sm:grid-cols-3 md:grid-cols-5">
          {benefits.map((benefit, index) => {
            const Icon = benefit.icon
            return (
              <div key={index} className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-cream text-primary"><Icon className="h-5 w-5" /></span>
                <div><h3 className="text-xs font-bold sm:text-sm">{benefit.title}</h3><p className="mt-0.5 hidden text-xs text-secondary sm:block">{benefit.description}</p></div>
              </div>
            )
          })}
        </div>
      </section>

      {/* 3. CATEGORIES */}
      <motion.section initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.15 }} variants={staggerContainer} className="container-custom py-10 sm:py-14">
        <div className="mb-6 flex items-end justify-between gap-3">
          <div><p className="mb-1 text-xs font-bold uppercase tracking-wider text-primary">Find what you need</p><h2 className="text-2xl font-extrabold sm:text-3xl">{t('home.browseCategories', { defaultValue: 'Shop by Category' })}</h2></div>
          <Link to="/categories" className="inline-flex shrink-0 items-center text-sm font-semibold text-primary">View all <FiArrowRight className="ml-1" /></Link>
        </div>
        {categories.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-10">
            {categories.slice(0, 10).filter((category) => category && category._id && category.isActive !== false).map((category) => (
              <motion.div key={category._id} variants={fadeInUp} whileHover={{ y: -5 }}><CategoryCard category={category} /></motion.div>
            ))}
          </div>
        ) : <div className="card p-8 text-center text-sm text-secondary">No categories available at the moment.</div>}
      </motion.section>

      {/* 4. BULK DEALS */}
      <section className="bg-cream-light py-10 sm:py-14">
        <div className="container-custom">
          <div className="mb-6 flex items-end justify-between gap-3"><div><p className="mb-1 text-xs font-bold uppercase tracking-wider text-primary">Offers picked for your business</p><h2 className="text-2xl font-extrabold sm:text-3xl">Today's Bulk Deals</h2></div><Link to="/shop?sort=discount" className="inline-flex shrink-0 items-center text-sm font-semibold text-primary">All deals <FiArrowRight className="ml-1" /></Link></div>
          {popupBanners.length > 0 ? (
            <div className="relative overflow-hidden rounded-2xl">
              <motion.div key={currentDealIndex} initial={{ opacity: 0, x: 35 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }} className="relative">
                <Link to={popupBanners[currentDealIndex]?.link || '/shop'} className="relative block min-h-56 sm:min-h-72">
                  <img src={popupBanners[currentDealIndex]?.image?.url} alt={popupBanners[currentDealIndex]?.title || 'Bulk deal'} className="absolute inset-0 h-full w-full object-cover" onError={(e) => { e.currentTarget.src = '/placeholder-banner.jpg' }} />
                  <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/35 to-transparent" />
                  <div className="relative flex min-h-56 max-w-xl flex-col justify-center p-6 text-white sm:min-h-72 sm:p-10">
                    <span className="mb-3 w-fit rounded-full bg-primary px-3 py-1 text-xs font-bold">{popupBanners[currentDealIndex]?.badge || 'SPECIAL OFFER'}</span>
                    <h3 className="text-2xl font-extrabold sm:text-4xl">{popupBanners[currentDealIndex]?.title || 'Bulk Discounts Available'}</h3>
                    <p className="mt-3 max-w-md text-sm text-white/85 sm:text-base">{popupBanners[currentDealIndex]?.description || 'Save more when you buy in bulk.'}</p>
                    <span className="mt-5 inline-flex w-fit items-center rounded-lg bg-white px-5 py-3 text-sm font-bold text-primary">Shop offer <FiArrowRight className="ml-2" /></span>
                  </div>
                </Link>
              </motion.div>
              {popupBanners.length > 1 && <><button type="button" onClick={prevDeal} aria-label="Previous deal" className="absolute left-3 top-1/2 rounded-full bg-white p-2 text-dark shadow-lg"><FiChevronLeft /></button><button type="button" onClick={nextDeal} aria-label="Next deal" className="absolute right-3 top-1/2 rounded-full bg-white p-2 text-dark shadow-lg"><FiChevronRight /></button><div className="absolute bottom-4 right-5 flex gap-2">{popupBanners.map((_, index) => <button key={index} type="button" aria-label={`Show deal ${index + 1}`} onClick={() => { setCurrentDealIndex(index); setIsAutoPlaying(false); setTimeout(() => setIsAutoPlaying(true), 10000) }} className={`h-2 rounded-full ${index === currentDealIndex ? 'w-7 bg-white' : 'w-2 bg-white/50'}`} />)}</div></>}
            </div>
          ) : bestsellers.length > 0 ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">{bestsellers.slice(0, 10).map((product) => <ProductCard key={product._id} product={product} />)}</div>
          ) : <div className="card bg-white p-8 text-center text-sm text-secondary">No deals available at the moment.</div>}
        </div>
      </section>

      {/* 5. FEATURED PRODUCTS */}
      {featuredProducts.length > 0 && (
        <motion.section initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.15 }} variants={staggerContainer} className="container-custom py-10 sm:py-14">
          <div className="mb-6 flex items-end justify-between gap-3"><div><p className="mb-1 text-xs font-bold uppercase tracking-wider text-primary">Popular picks</p><h2 className="text-2xl font-extrabold sm:text-3xl">Featured Products</h2></div><Link to="/shop?featured=true" className="inline-flex shrink-0 items-center text-sm font-semibold text-primary">View all <FiArrowRight className="ml-1" /></Link></div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">{featuredProducts.slice(0, 10).map((product) => <motion.div key={product._id} variants={fadeInUp} whileHover={{ y: -5 }}><ProductCard product={product} /></motion.div>)}</div>
        </motion.section>
      )}

      {/* 6. SHOP BY BUSINESS */}
      <section className="bg-cream py-10 sm:py-14">
        <div className="container-custom"><div className="mx-auto mb-7 max-w-2xl text-center"><p className="mb-1 text-xs font-bold uppercase tracking-wider text-primary">Made for every kind of business</p><h2 className="text-2xl font-extrabold sm:text-3xl">Shop According to Your Business</h2><p className="mt-2 text-sm text-secondary sm:text-base">Get everyday supplies for your store, restaurant, hotel, or institution.</p></div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{businessTypes.map((business, index) => { const Icon = business.icon; return <motion.div key={index} whileHover={{ y: -5 }}><Link to={business.link} className="card group block h-full bg-white p-5 transition-shadow hover:shadow-medium sm:p-6"><span className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-cream text-primary"><Icon className="h-6 w-6" /></span><h3 className="font-bold sm:text-lg">{business.title}</h3><p className="mt-1 text-xs text-secondary sm:text-sm">{business.description}</p><span className="mt-5 inline-flex items-center text-xs font-bold text-primary">Explore <FiArrowRight className="ml-2" /></span></Link></motion.div> })}</div>
        </div>
      </section>

      {/* 7. BULK SAVINGS */}
      <section className="container-custom py-10 sm:py-14">
        <div className="overflow-hidden rounded-2xl bg-dark p-6 text-white sm:p-9 lg:p-11"><div className="grid items-center gap-8 lg:grid-cols-[1fr_1.2fr]"><div><span className="inline-flex items-center rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-primary"><FiPercent className="mr-2" /> Wholesale advantage</span><h2 className="mt-4 text-2xl font-extrabold sm:text-3xl">{storeSettings?.buyMoreTitle || 'Buy More, Save More'}</h2><p className="mt-3 max-w-lg text-sm leading-6 text-gray-300 sm:text-base">Get better prices when you place larger orders. Grow your business while keeping purchasing costs under control.</p><Link to="/shop" className="mt-6 inline-flex items-center rounded-lg bg-primary px-5 py-3 text-sm font-bold text-white">Start bulk shopping <FiArrowRight className="ml-2" /></Link></div><div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{bulkDiscounts.map((item, index) => <div key={index} className="rounded-xl border border-white/10 bg-white/10 p-4 text-center"><p className="text-sm text-gray-300">Orders above</p><p className="mt-1 font-bold">{item.amount}</p><p className="mt-2 text-xl font-extrabold text-primary sm:text-2xl">{item.discount}</p></div>)}</div></div></div>
      </section>

      {/* 8. WHY OPENWHOLESALE + TRUST */}
      <section className="bg-cream-light py-10 sm:py-14"><div className="container-custom grid items-center gap-8 lg:grid-cols-2 lg:gap-14"><div><p className="mb-1 text-xs font-bold uppercase tracking-wider text-primary">The OpenWholesale difference</p><h2 className="text-2xl font-extrabold sm:text-3xl">A Reliable Wholesale Partner for Your Business</h2><p className="mt-3 text-sm leading-7 text-secondary sm:text-base">We make everyday purchasing easier with quality products, competitive prices, dependable delivery, and customer-first service.</p><div className="mt-6 grid gap-3 sm:grid-cols-2">{['Genuine and quality-checked products', 'Competitive wholesale pricing', 'Reliable and convenient delivery', 'Secure payment options', 'Dedicated customer support'].map((item) => <div key={item} className="flex items-center gap-2 text-sm font-medium"><FiCheckCircle className="shrink-0 text-primary" />{item}</div>)}</div></div><div className="grid grid-cols-2 gap-3">{[{ icon: FiPackage, title: 'Quality', desc: 'Products you can trust' }, { icon: FiTrendingUp, title: 'Value', desc: 'Prices built for business' }, { icon: FiTruck, title: 'Reliable', desc: 'Delivery you can depend on' }, { icon: FiUsers, title: 'Support', desc: 'Here when you need us' }].map((item, index) => { const Icon = item.icon; return <div key={index} className={`card bg-white p-5 ${index % 2 ? 'mt-5' : ''}`}><Icon className="mb-3 h-7 w-7 text-primary" /><h3 className="font-bold">{item.title}</h3><p className="mt-1 text-xs text-secondary sm:text-sm">{item.desc}</p></div> })}</div></div></section>

      {/* 9. BUSINESS STATS */}
      <section className="bg-dark py-9 text-white sm:py-12"><div className="container-custom"><div className="mb-7 text-center"><p className="text-xs font-bold uppercase tracking-wider text-primary">Growing together</p><h2 className="mt-1 text-2xl font-extrabold sm:text-3xl">Trusted by Businesses</h2></div><div className="grid grid-cols-2 gap-6 text-center sm:grid-cols-3 md:grid-cols-5">{stats.map((stat, index) => <div key={index}><p className="text-2xl font-extrabold text-primary sm:text-3xl">{stat.value}</p><p className="mt-1 text-xs text-gray-300 sm:text-sm">{stat.label}</p></div>)}</div></div></section>

      {/* 10. FINAL CTA */}
      <section className="container-custom py-10 sm:py-14"><div className="rounded-2xl bg-cream px-6 py-10 text-center sm:px-10 sm:py-14"><span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-white text-primary"><FiShoppingBag className="h-6 w-6" /></span><h2 className="mt-4 text-2xl font-extrabold sm:text-3xl">Ready to Grow Your Business?</h2><p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-secondary sm:text-base">Shop quality grocery products at wholesale prices and make your next order work harder for your business.</p><div className="mt-6 flex flex-wrap justify-center gap-3"><Link to="/shop" className="btn-primary inline-flex items-center">Start Shopping <FiArrowRight className="ml-2" /></Link><Link to="/categories" className="btn-secondary inline-flex items-center">Browse Categories</Link></div></div></section>
    </div>
  )
}

export default Home
