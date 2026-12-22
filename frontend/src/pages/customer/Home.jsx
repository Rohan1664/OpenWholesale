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
  // JSX
  // =========================================================

  return (
    <div className="overflow-x-hidden bg-white">


      <section className="relative overflow-hidden bg-gradient-to-br from-cream to-cream-light">
        {/* Animated Background Elements */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <motion.div
            className="absolute -top-40 -right-40 w-80 h-80 rounded-full bg-primary/5 blur-3xl"
            animate={{ scale: [1, 1.2, 1], x: [0, 20, 0] }}
            transition={{ duration: 8, repeat: Infinity }}
          />
          <motion.div
            className="absolute -bottom-40 -left-40 w-80 h-80 rounded-full bg-primary/5 blur-3xl"
            animate={{ scale: [1, 1.3, 1], x: [0, -20, 0] }}
            transition={{ duration: 10, repeat: Infinity, delay: 2 }}
          />
        </div>

        <div className="container-custom py-8 sm:py-12 lg:py-16 relative z-10">

          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2 lg:gap-14">

            {/* Hero Content */}
            <motion.div
              initial="hidden"
              animate="visible"
              variants={fadeInLeft}
              className="max-w-2xl"
            >

              <motion.div
                whileHover={{ scale: 1.05 }}
                className="mb-3 inline-flex items-center rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-primary shadow-sm sm:text-sm"
              >
                <motion.span
                  animate={{ rotate: [0, 10, -10, 0] }}
                  transition={{ duration: 2, repeat: Infinity }}
                >
                  <FiStar className="mr-1.5" />
                </motion.span>

                {storeSettings?.trustedTitle || t('home.heroBadge', { defaultValue: 'Your Trusted Wholesale Partner' })}
              </motion.div>

              <motion.h1
                variants={fadeInUp}
                className="mb-4 text-3xl font-bold leading-tight text-dark sm:text-4xl lg:text-5xl xl:text-6xl"
              >
                {homeContent?.heroTitle ||
                  t('home.heroTitle', {
                    defaultValue: 'Wholesale Grocery Shopping',
                  })}{' '}

                <motion.span
                  className="text-primary inline-block"
                  animate={{ scale: [1, 1.05, 1] }}
                  transition={{ duration: 3, repeat: Infinity }}
                >
                  {homeContent?.heroHighlight ||
                    t('home.heroSubtitle', {
                      defaultValue: 'Made Simple',
                    })}
                </motion.span>
              </motion.h1>

              <motion.p
                variants={fadeInUp}
                className="mb-6 max-w-xl text-sm leading-relaxed text-secondary sm:text-base lg:text-lg"
              >
                {homeContent?.heroSubtitle ||
                  t('home.heroDescription', {
                    defaultValue:
                      'Quality grocery products, competitive wholesale prices, and reliable delivery — everything your business needs in one place.',
                  })}
              </motion.p>

              {/* Search */}
              {/* <motion.form
                variants={fadeInUp}
                onSubmit={handleSearch}
                className="mb-6  w-full max-w-2xl items-center rounded-xl bg-white p-1.5 shadow-medium hidden lg:flex"
              >
                <FiSearch className="ml-3 h-5 w-5 shrink-0 text-gray-400" />

                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) =>
                    setSearchTerm(e.target.value)
                  }
                  placeholder={t(
                    'home.searchPlaceholder',
                    {
                      defaultValue:
                        'Search products, brands or categories...',
                    }
                  )}
                  className="min-w-0 flex-1 border-0 bg-transparent px-3 py-3 text-sm text-dark outline-none placeholder:text-gray-400 focus:ring-0 sm:text-base"
                />

                <motion.button
                  type="submit"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="btn-primary shrink-0 px-4 py-2.5 text-sm sm:px-6"
                >
                  <span className="hidden sm:inline">
                    {t('common.search', {
                      defaultValue: 'Search',
                    })}
                  </span>

                  <FiSearch className="sm:hidden" />
                </motion.button>
              </motion.form> */}

              {/* Hero Features */}
              <motion.div
                variants={staggerContainer}
                initial="hidden"
                animate="visible"
                className="mb-7 grid-cols-1 gap-2 sm:grid-cols-3 hidden lg:grid"
              >
                {[
                  'Trust',
                  'Quality',
                  'Service',
                ].map((text, index) => (
                  <motion.div
                    key={index}
                    variants={fadeInUp}
                    className="flex items-center text-sm text-secondary"
                  >
                    <FiCheckCircle className="mr-2 shrink-0 text-primary" />
                    <span>{text}</span>
                  </motion.div>
                ))}
              </motion.div>

              <motion.div initial="hidden" animate="visible" variants={fadeInRight} className="relative my-4 lg:hidden">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div key={heroBanner?._id || currentHeroIndex} initial={{ opacity: 0, x: 45 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -45 }} transition={{ duration: 0.45 }}>
                    <HeroBannerCard banner={heroBanner} />
                  </motion.div>
                </AnimatePresence>
                {heroBanners.length > 1 && <div className="mt-3 flex justify-center gap-2">{heroBanners.map((banner, index) => <button key={banner._id || index} type="button" aria-label={`Show banner ${index + 1}`} onClick={() => setCurrentHeroIndex(index)} className={`h-2 rounded-full transition-all ${index === currentHeroIndex ? 'w-8 bg-primary' : 'w-2 bg-gray-300'}`} />)}</div>}
              </motion.div>


              {/* CTA */}
              <motion.div
                variants={staggerContainer}
                initial="hidden"
                animate="visible"
                className=" grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:flex grid "
              >
                <motion.div variants={fadeInUp}>
                  <Link
                    to="/shop"
                    className="btn-primary flex items-center justify-center text-center text-sm sm:text-base group"
                  >
                    {t('home.shopNow', {
                      defaultValue: 'Shop Now',
                    })}

                    <motion.span
                      animate={{ x: [0, 5, 0] }}
                      transition={{ duration: 1.5, repeat: Infinity }}
                    >
                      <FiArrowRight className="ml-2" />
                    </motion.span>
                  </Link>
                </motion.div>

                <motion.div variants={fadeInUp}>
                  <Link
                    to="/shop?sort=discount"
                    className="btn-secondary flex items-center justify-center text-center text-sm sm:text-base group"
                  >
                    {t('home.exploreDeals', {
                      defaultValue:
                        'Explore Deals',
                    })}

                    <FiTag className="ml-2 group-hover:rotate-12 transition-transform" />
                  </Link>
                </motion.div>
              </motion.div>

            </motion.div>

            {/* Hero Banner managed from Admin > Banners (type: Hero Banner) */}
            <motion.div initial="hidden" animate="visible" variants={fadeInRight} className="relative hidden lg:block">
              <AnimatePresence mode="wait" initial={false}>
                  <motion.div key={heroBanner?._id || currentHeroIndex} initial={{ opacity: 0, x: 45 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -45 }} transition={{ duration: 0.45 }}>
                    <HeroBannerCard banner={heroBanner} />
                  </motion.div>
                </AnimatePresence>
                {heroBanners.length > 1 && <div className="mt-3 flex justify-center gap-2">{heroBanners.map((banner, index) => <button key={banner._id || index} type="button" aria-label={`Show banner ${index + 1}`} onClick={() => setCurrentHeroIndex(index)} className={`h-2 rounded-full transition-all ${index === currentHeroIndex ? 'w-8 bg-primary' : 'w-2 bg-gray-300'}`} />)}</div>}
            </motion.div>

          </div>

        </div>
      </section>

      {/* =====================================================
          BENEFITS
      ===================================================== */}

      <motion.section
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        variants={staggerContainer}
        className="container-custom py-6 sm:py-8"
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5 md:gap-4">
          {benefits.map((benefit, index) => {
            const Icon = benefit.icon

            return (
              <motion.div
                key={index}
                variants={fadeInUp}
                whileHover={{ y: -8, transition: { duration: 0.2 } }}
                className={`card p-3 text-center transition-all duration-200 hover:shadow-medium sm:p-4 ${index === benefits.length - 1
                  ? 'col-span-2 sm:col-span-1'
                  : ''
                  }`}
              >
                <motion.div
                  whileHover={{ rotate: 10, scale: 1.1 }}
                  className="mx-auto mb-2.5 flex h-10 w-10 items-center justify-center rounded-full bg-cream sm:mb-3 sm:h-12 sm:w-12"
                >
                  <Icon className="h-5 w-5 text-primary sm:h-6 sm:w-6" />
                </motion.div>

                <h3 className="mb-1 text-xs font-semibold leading-snug sm:text-sm">
                  {benefit.title}
                </h3>

                <p className="hidden text-xs leading-relaxed text-secondary sm:block">
                  {benefit.description}
                </p>
              </motion.div>
            )
          })}
        </div>
      </motion.section>

      {/* =====================================================
          CATEGORIES
      ===================================================== */}

      <motion.section
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        variants={staggerContainer}
        className="container-custom py-7 sm:py-9"
      >
        <div className="mb-4 flex items-center justify-between gap-3 sm:mb-6">
          <div>
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-primary">
              Shop by category
            </p>
            <h2 className="text-xl font-bold text-dark sm:text-2xl">
              {t('home.browseCategories', {
                defaultValue:
                  'Browse Categories',
              })}
            </h2>
          </div>

          <Link
            to="/categories"
            className="flex shrink-0 items-center text-xs font-medium text-primary hover:text-primary-dark sm:text-sm group"
          >
            <span className="hidden sm:inline">
              {t(
                'home.viewAllCategories',
                {
                  defaultValue:
                    'View All Categories',
                }
              )}
            </span>
            <span className="sm:hidden">
              {t('common.view', {
                defaultValue: 'View',
              })}
            </span>
            <motion.span
              animate={{ x: [0, 5, 0] }}
              transition={{ duration: 1.5, repeat: Infinity }}
            >
              <FiArrowRight className="ml-1.5" />
            </motion.span>
          </Link>
        </div>

        {categories.length > 0 ? (
          <motion.div
            variants={staggerContainer}
            className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-3 sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-5 lg:gap-4 lg:overflow-visible lg:px-0 lg:pb-0 xl:grid-cols-10"
          >
            {categories
              .slice(0, 10)
              .filter(category => category && category._id && category.isActive !== false)
              .map((category, index) => (
                <motion.div
                  key={category._id || index}
                  variants={fadeInUp}
                  whileHover={{ y: -5 }}
                  className="w-28 shrink-0 snap-start sm:w-32 lg:w-auto"
                >
                  <CategoryCard category={category} />
                </motion.div>
              ))}
          </motion.div>
        ) : (
          <div className="card p-8 text-center text-sm text-secondary">
            No categories available at the moment.
          </div>
        )}
      </motion.section>

      {/* =====================================================
          TODAY'S BULK DEALS - With Banner Carousel
      ===================================================== */}

      <motion.section
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        variants={staggerContainer}
        className="bg-cream-light"
      >
        <div className="container-custom py-8 sm:py-10">
          <div className="mb-5 flex items-start justify-between gap-3 sm:mb-6 sm:items-center">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                <div>
                  <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-primary">
                    Limited offers
                  </p>
                  <h2 className="text-xl font-bold text-dark sm:text-2xl">
                    Today's Bulk Deals
                  </h2>
                </div>
                <motion.span
                  animate={{ scale: [1, 1.1, 1] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                  className="rounded-full bg-red-100 px-2 py-1 text-[10px] font-semibold text-red-600 sm:px-3 sm:text-xs"
                >
                  Limited Time
                </motion.span>
              </div>
            </div>
            <Link
              to="/shop?sort=discount"
              className="flex shrink-0 items-center text-xs font-medium text-primary hover:text-primary-dark sm:text-sm group"
            >
              <span className="hidden sm:inline">View All Deals</span>
              <span className="sm:hidden">View</span>
              <motion.span
                animate={{ x: [0, 5, 0] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              >
                <FiArrowRight className="ml-1.5" />
              </motion.span>
            </Link>
          </div>

          {/* Banner Carousel */}
          {popupBanners.length > 0 ? (
            <div className="relative">
              <div className="relative overflow-hidden rounded-2xl">
                <motion.div
                  key={currentDealIndex}
                  initial={{ opacity: 0, x: 50 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -50 }}
                  transition={{ duration: 0.5 }}
                  className="relative"
                >
                  <Link
                    to={popupBanners[currentDealIndex]?.link || '/shop'}
                    className="block"
                  >
                    <img
                      src={popupBanners[currentDealIndex]?.image?.url}
                      alt={popupBanners[currentDealIndex]?.title || 'Deal of the day'}
                      className="w-full h-48 sm:h-64 lg:h-80 object-cover rounded-2xl"
                      onError={(e) => {
                        e.target.src = '/placeholder-banner.jpg'
                      }}
                    />

                    {/* Banner Overlay Content */}
                    <div className="absolute inset-0 bg-gradient-to-r from-black/50 to-transparent rounded-2xl flex items-center">
                      <div className="p-6 sm:p-8 lg:p-10 max-w-md">
                        <motion.div
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.2 }}
                        >
                          <span className="inline-block bg-primary text-white text-xs font-bold px-3 py-1 rounded-full mb-3">
                            {popupBanners[currentDealIndex]?.badge || 'HOT DEAL'}
                          </span>
                          <h3 className="text-white text-xl sm:text-2xl lg:text-3xl font-bold mb-2">
                            {popupBanners[currentDealIndex]?.title || 'Bulk Discounts Available'}
                          </h3>
                          <p className="text-white/80 text-sm sm:text-base mb-4">
                            {popupBanners[currentDealIndex]?.description || 'Save more when you buy in bulk'}
                          </p>
                          <button className="bg-white text-primary px-6 py-2 rounded-lg font-semibold hover:bg-primary hover:text-white transition-colors text-sm">
                            Shop Now →
                          </button>
                        </motion.div>
                      </div>
                    </div>
                  </Link>
                </motion.div>

                {/* Navigation Arrows */}
                {popupBanners.length > 1 && (
                  <>
                    <button
                      onClick={prevDeal}
                      className="absolute left-2 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white text-dark p-2 rounded-full shadow-lg transition-all hover:scale-110"
                    >
                      <FiChevronLeft className="h-5 w-5" />
                    </button>
                    <button
                      onClick={nextDeal}
                      className="absolute right-2 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white text-dark p-2 rounded-full shadow-lg transition-all hover:scale-110"
                    >
                      <FiChevronRight className="h-5 w-5" />
                    </button>
                  </>
                )}
              </div>

              {/* Dots Indicator */}
              {popupBanners.length > 1 && (
                <div className="flex justify-center gap-2 mt-4">
                  {popupBanners.map((_, index) => (
                    <button
                      key={index}
                      onClick={() => {
                        setCurrentDealIndex(index)
                        setIsAutoPlaying(false)
                        setTimeout(() => setIsAutoPlaying(true), 10000)
                      }}
                      className={`h-2 rounded-full transition-all ${index === currentDealIndex
                        ? 'w-8 bg-primary'
                        : 'w-2 bg-gray-300 hover:bg-gray-400'
                        }`}
                    />
                  ))}
                </div>
              )}
            </div>
          ) : (
            /* Fallback - Show products if no banners */
            bestsellers.length > 0 ? (
              <motion.div
                variants={staggerContainer}
                className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-3 sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-4 lg:gap-4 lg:overflow-visible lg:px-0 lg:pb-0 xl:grid-cols-5"
              >
                {bestsellers
                  .slice(0, 10)
                  .map((product, index) => (
                    <motion.div
                      key={product._id}
                      variants={fadeInUp}
                      whileHover={{ y: -8 }}
                      className="w-[46%] min-w-40 max-w-52 shrink-0 snap-start sm:w-52 lg:w-auto lg:max-w-none"
                    >
                      <ProductCard product={product} />
                    </motion.div>
                  ))}
              </motion.div>
            ) : (
              <div className="card bg-white p-8 text-center text-sm text-secondary">
                No deals available at the moment.
              </div>
            )
          )}
        </div>
      </motion.section>

      {/* =====================================================
          FEATURED PRODUCTS
      ===================================================== */}

      {featuredProducts.length > 0 && (
        <motion.section
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
          variants={staggerContainer}
          className="container-custom py-8 sm:py-10"
        >
          <div className="mb-5 flex items-center justify-between gap-3 sm:mb-6">
            <div>
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-primary">
                Recommended for you
              </p>
              <h2 className="text-xl font-bold text-dark sm:text-2xl">
                Featured Products
              </h2>
            </div>

            <Link
              to="/shop?featured=true"
              className="flex shrink-0 items-center text-xs font-medium text-primary hover:text-primary-dark sm:text-sm group"
            >
              <span className="hidden sm:inline">
                View All
              </span>
              <span className="sm:hidden">
                View
              </span>
              <motion.span
                animate={{ x: [0, 5, 0] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              >
                <FiArrowRight className="ml-1.5" />
              </motion.span>
            </Link>
          </div>

          <motion.div
            variants={staggerContainer}
            className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-3 sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-4 lg:gap-4 lg:overflow-visible lg:px-0 lg:pb-0 xl:grid-cols-5"
          >
            {featuredProducts
              .slice(0, 10)
              .map((product, index) => (
                <motion.div
                  key={product._id}
                  variants={fadeInUp}
                  whileHover={{ y: -8 }}
                  className="w-[46%] min-w-40 max-w-52 shrink-0 snap-start sm:w-52 lg:w-auto lg:max-w-none"
                >
                  <ProductCard product={product} />
                </motion.div>
              ))}
          </motion.div>
        </motion.section>
      )}

      {/* =====================================================
          SHOP BY BUSINESS
      ===================================================== */}

      <motion.section
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        variants={staggerContainer}
        className="bg-cream"
      >
        <div className="container-custom py-8 sm:py-10 lg:py-12">
          <div className="mb-6 text-center sm:mb-8">
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-primary">
              Built for businesses
            </p>
            <h2 className="text-xl font-bold text-dark sm:text-2xl">
              Shop According to Your Business
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-sm text-secondary">
              Whether you run a store, restaurant, hotel, or institution,
              find the products you need at wholesale prices.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
            {businessTypes.map(
              (business, index) => {
                const Icon = business.icon

                return (
                  <motion.div
                    key={index}
                    variants={fadeInUp}
                    whileHover={{ y: -8 }}
                  >
                    <Link
                      to={business.link}
                      className="card group bg-white p-4 transition-all duration-200 hover:shadow-medium sm:p-6 block"
                    >
                      <motion.div
                        whileHover={{ rotate: 10, scale: 1.1 }}
                        className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-cream transition-colors group-hover:bg-primary group-hover:text-white sm:h-12 sm:w-12"
                      >
                        <Icon className="h-5 w-5 text-primary group-hover:text-white sm:h-6 sm:w-6" />
                      </motion.div>

                      <h3 className="text-sm font-bold text-dark sm:text-base">
                        {business.title}
                      </h3>

                      <p className="mt-1 text-xs leading-relaxed text-secondary sm:text-sm">
                        {business.description}
                      </p>

                      <motion.div
                        animate={{ x: [0, 5, 0] }}
                        transition={{ duration: 1.5, repeat: Infinity }}
                        className="mt-4 flex items-center text-xs font-semibold text-primary"
                      >
                        Shop Now
                        <FiArrowRight className="ml-1.5" />
                      </motion.div>
                    </Link>
                  </motion.div>
                )
              }
            )}
          </div>
        </div>
      </motion.section>

      {/* =====================================================
          BULK ORDER SAVINGS
      ===================================================== */}

      <motion.section
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        variants={staggerContainer}
        className="container-custom py-8 sm:py-10 lg:py-12"
      >
        <motion.div
          whileHover={{ scale: 1.01 }}
          className="overflow-hidden rounded-2xl bg-dark p-6 text-white sm:p-8 lg:p-10"
        >
          <div className="grid items-center gap-8 lg:grid-cols-[1fr_auto]">
            <div>
              <motion.div
                whileHover={{ scale: 1.05 }}
                className="mb-3 inline-flex items-center rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-primary"
              >
                <FiPercent className="mr-1.5" />
                Wholesale Advantage
              </motion.div>

              <h2 className="text-2xl font-bold sm:text-3xl">
                {storeSettings?.buyMoreTitle || 'Buy More, Save More'}
              </h2>

              <p className="mt-2 max-w-xl text-sm leading-relaxed text-gray-300 sm:text-base">
                Get better prices when you place larger orders.
                Grow your business while keeping your purchasing
                costs under control.
              </p>

              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Link
                  to="/shop"
                  className="mt-5 inline-flex items-center rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
                >
                  Start Bulk Shopping
                  <FiArrowRight className="ml-2" />
                </Link>
              </motion.div>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:w-[520px]">
              {bulkDiscounts.map(
                (item, index) => (
                  <motion.div
                    key={index}
                    whileHover={{ scale: 1.05, y: -5 }}
                    className="rounded-xl bg-white/10 p-4 text-center"
                  >
                    <div className="text-sm font-semibold text-gray-300">
                      {item.amount}
                    </div>
                    <div className="mt-1 text-xl font-bold text-primary sm:text-2xl">
                      {item.discount}
                    </div>
                  </motion.div>
                )
              )}
            </div>
          </div>
        </motion.div>
      </motion.section>

      {/* =====================================================
          WHY OPENWHOLESALE
      ===================================================== */}

      <motion.section
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        variants={staggerContainer}
        className="bg-cream-light"
      >
        <div className="container-custom py-8 sm:py-10 lg:py-12">
          <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-14">
            <motion.div variants={fadeInLeft}>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-primary">
                Why choose us
              </p>

              <h2 className="text-2xl font-bold text-dark sm:text-3xl">
                Your Business Deserves a Reliable Wholesale Partner
              </h2>

              <p className="mt-3 text-sm leading-relaxed text-secondary sm:text-base">
                We focus on making everyday purchasing easier for
                businesses with quality products, competitive prices,
                dependable delivery, and customer-first service.
              </p>

              <motion.div
                variants={staggerContainer}
                className="mt-6 space-y-4"
              >
                {[
                  'Genuine and quality-checked products',
                  'Competitive wholesale pricing',
                  'Reliable and convenient delivery',
                  'Secure payment options',
                  'Dedicated customer support',
                ].map((item, index) => (
                  <motion.div
                    key={index}
                    variants={fadeInUp}
                    className="flex items-center text-sm text-dark sm:text-base"
                  >
                    <motion.div
                      whileHover={{ scale: 1.2 }}
                      className="mr-3 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white"
                    >
                      <FiCheckCircle className="h-4 w-4 text-primary" />
                    </motion.div>
                    {item}
                  </motion.div>
                ))}
              </motion.div>
            </motion.div>

            <motion.div
              variants={fadeInRight}
              className="grid grid-cols-2 gap-3 sm:gap-4"
            >
              {[
                { icon: FiPackage, title: 'Quality', desc: 'Products you can trust' },
                { icon: FiTrendingUp, title: 'Value', desc: 'Prices built for business' },
                { icon: FiTruck, title: 'Reliable', desc: 'Delivery you can depend on' },
                { icon: FiUsers, title: 'Support', desc: 'Here when you need us' },
              ].map((item, index) => (
                <motion.div
                  key={index}
                  whileHover={{ y: -8 }}
                  className={`card bg-white p-5 sm:p-6 ${index % 2 === 0 ? '' : 'mt-6'}`}
                >
                  <item.icon className="mb-4 h-8 w-8 text-primary" />
                  <div className="text-xl font-bold text-dark sm:text-2xl">
                    {item.title}
                  </div>
                  <p className="mt-1 text-xs text-secondary sm:text-sm">
                    {item.desc}
                  </p>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </div>
      </motion.section>

      {/* =====================================================
          STATS
      ===================================================== */}

      <motion.section
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        variants={staggerContainer}
        className="bg-dark py-8 text-white sm:py-10 lg:py-12"
      >
        <div className="container-custom">
          <div className="mb-7 text-center">
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">
              Growing together
            </p>
            <h2 className="mt-1 text-xl font-bold sm:text-2xl">
              Trusted by Businesses
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-x-4 gap-y-7 text-center sm:grid-cols-3 md:grid-cols-5 md:gap-8">
            {stats.map(
              (stat, index) => (
                <motion.div
                  key={index}
                  variants={fadeInUp}
                  className={
                    index === stats.length - 1
                      ? 'col-span-2 sm:col-span-1'
                      : ''
                  }
                >
                  <motion.div
                    whileHover={{ scale: 1.1 }}
                    className="mb-1.5 text-xl font-bold text-primary sm:text-2xl lg:text-3xl"
                  >
                    {stat.value}
                  </motion.div>
                  <div className="text-xs text-gray-300 sm:text-sm">
                    {stat.label}
                  </div>
                </motion.div>
              )
            )}
          </div>
        </div>
      </motion.section>

      {/* =====================================================
          TRUSTED PRODUCTS
      ===================================================== */}

      <motion.section
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        variants={staggerContainer}
        className="container-custom py-8 sm:py-10"
      >
        <div className="mb-6 text-center sm:mb-8">
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-primary">
            Quality you can trust
          </p>
          <h2 className="text-xl font-bold text-dark sm:text-2xl">
            Trusted Products for Your Business
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          {[
            {
              icon: FiStar,
              title: 'Quality Assured',
              text: 'Products selected with care',
            },
            {
              icon: FiTag,
              title: 'Wholesale Value',
              text: 'Competitive business pricing',
            },
            {
              icon: FiTruck,
              title: 'Reliable Supply',
              text: 'Dependable order fulfillment',
            },
            {
              icon: FiShield,
              title: 'Trusted Service',
              text: 'Customer-first support',
            },
          ].map((item, index) => {
            const Icon = item.icon

            return (
              <motion.div
                key={index}
                variants={fadeInUp}
                whileHover={{ y: -8 }}
                className="card p-4 text-center sm:p-6"
              >
                <motion.div
                  whileHover={{ rotate: 10, scale: 1.1 }}
                  className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-cream"
                >
                  <Icon className="h-5 w-5 text-primary" />
                </motion.div>

                <h3 className="text-sm font-semibold text-dark sm:text-base">
                  {item.title}
                </h3>

                <p className="mt-1 text-xs text-secondary sm:text-sm">
                  {item.text}
                </p>
              </motion.div>
            )
          })}
        </div>
      </motion.section>

      {/* =====================================================
          FINAL CTA
      ===================================================== */}

      <motion.section
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        variants={staggerContainer}
        className="container-custom pb-8 sm:pb-12"
      >
        <motion.div
          whileHover={{ scale: 1.01 }}
          className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-cream to-cream-light p-7 text-center sm:p-10 lg:p-12"
        >
          {/* Animated background */}
          <motion.div
            className="absolute -top-20 -right-20 w-60 h-60 rounded-full bg-primary/5 blur-3xl"
            animate={{ scale: [1, 1.5, 1], x: [0, 30, 0] }}
            transition={{ duration: 6, repeat: Infinity }}
          />
          <motion.div
            className="absolute -bottom-20 -left-20 w-60 h-60 rounded-full bg-primary/5 blur-3xl"
            animate={{ scale: [1, 1.5, 1], x: [0, -30, 0] }}
            transition={{ duration: 8, repeat: Infinity, delay: 2 }}
          />

          <div className="relative z-10">
            <motion.div
              whileHover={{ rotate: 15 }}
              className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-white"
            >
              <FiShoppingBag className="h-6 w-6 text-primary" />
            </motion.div>

            <h2 className="text-2xl font-bold text-dark sm:text-3xl">
              Ready to Grow Your Business?
            </h2>

            <p className="mx-auto mt-2 max-w-xl text-sm text-secondary sm:text-base">
              Shop quality grocery products at wholesale prices
              and make your next order work harder for your business.
            </p>

            <motion.div
              variants={staggerContainer}
              className="mt-6 flex flex-col justify-center gap-3 min-[420px]:flex-row"
            >
              <motion.div variants={fadeInUp}>
                <Link
                  to="/shop"
                  className="btn-primary inline-flex items-center justify-center group"
                >
                  Start Shopping
                  <motion.span
                    animate={{ x: [0, 5, 0] }}
                    transition={{ duration: 1.5, repeat: Infinity }}
                  >
                    <FiArrowRight className="ml-2" />
                  </motion.span>
                </Link>
              </motion.div>

              <motion.div variants={fadeInUp}>
                <Link
                  to="/categories"
                  className="btn-secondary inline-flex items-center justify-center"
                >
                  Browse Categories
                </Link>
              </motion.div>
            </motion.div>
          </div>
        </motion.div>
      </motion.section>
    </div>
  )
}

export default Home