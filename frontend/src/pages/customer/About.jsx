// frontend/src/pages/customer/About.jsx
import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import pageContentService from '../../services/pageContentService'
import {
  FiArrowRight,
  FiTruck,
  FiShield,
  FiRefreshCw,
  FiTag,
  FiStar,
  FiPackage,
  FiUsers,
  FiCheckCircle,
  FiPercent,
  FiHome,
  FiCoffee,
  FiBriefcase,
  FiShoppingBag,
  FiHeart,
  FiAward,
  FiTarget,
  FiGlobe,
} from 'react-icons/fi'

// Animation variants (reuse from Home)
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

const About = () => {
  const { t } = useTranslation()

  // Core value icons mapping
  const coreValueIcons = [FiHeart, FiAward, FiTarget, FiGlobe]
  const whyIcons = [FiTag, FiShield, FiTruck, FiRefreshCw, FiUsers, FiPercent]

  const [pageData, setPageData] = useState({
    heroBadge: 'About Us',
    heroTitle: 'Your Trusted Wholesale Partner',
    heroSubtitle:
      'OpenWholesale is an educational wholesale grocery platform demonstrating product catalogs, ordering, inventory and delivery workflows.',
    storyTitle: 'Building a Wholesale Revolution',
    storyParagraphs: [
      'OpenWholesale is designed as a contribution project for exploring wholesale commerce workflows.',
      'This educational project demonstrates wholesale ordering and business management workflows.',
      'Our success is measured by the success of our customers. We believe in building long-term relationships based on trust, quality, and value.',
    ],
    coreValues: [
      {
        title: 'Customer First',
        description: "Every decision we make starts with our customers' success",
      },
      {
        title: 'Quality Commitment',
        description: 'Rigorous quality checks on every product we source',
      },
      {
        title: 'Transparent Pricing',
        description: 'Clear, competitive pricing with no hidden costs',
      },
      {
        title: 'Configurable service area',
        description: 'Service coverage can be configured for a demo store',
      },
    ],
    stats: [
      { value: 'Demo', label: 'Happy Businesses' },
      { value: 'Demo', label: 'Trusted Brands' },
      { value: 'Demo', label: 'Products Available' },
      { value: 'Demo area', label: 'Delivery Network' },
      { value: 'Demo', label: 'Customer Support' },
    ],
    whyChooseUs: [
      {
        title: 'Best Wholesale Prices',
        description: 'Competitive pricing for businesses of all sizes',
      },
      {
        title: 'Quality Assured',
        description: 'Every product goes through rigorous quality checks',
      },
      {
        title: 'Reliable Delivery',
        description: 'Delivery management and tracking workflows',
      },
      {
        title: 'Easy Returns',
        description: 'Hassle-free returns and replacements',
      },
      {
        title: 'Dedicated Support',
        description: 'Configurable support information',
      },
      {
        title: 'Bulk Discounts',
        description: 'Save more when you order in bulk quantities',
      },
    ],
  })

  useEffect(() => {
    const fetchPageContent = async () => {
      try {
        const res = await pageContentService.getPageContent('about')
        if (res?.data?.content) {
          setPageData((prev) => ({ ...prev, ...res.data.content }))
        }
      } catch (err) {
        console.error('Failed to load about page content:', err)
      }
    }
    fetchPageContent()
  }, [])

  return (
    <div className="overflow-x-hidden bg-white">
      {/* =========================================================
          HERO SECTION
      ========================================================= */}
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

        <div className="container-custom py-12 sm:py-16 lg:py-20 relative z-10">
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
                  <FiHeart className="mr-1.5" />
                </motion.span>
                {pageData.heroBadge || 'About Us'}
              </motion.div>

              <motion.h1
                variants={fadeInUp}
                className="mb-4 text-3xl font-bold leading-tight text-dark sm:text-4xl lg:text-5xl xl:text-6xl"
              >
                {pageData.heroTitle || 'Your Trusted Wholesale Partner'}
              </motion.h1>

              <motion.p
                variants={fadeInUp}
                className="mb-6 max-w-xl text-sm leading-relaxed text-secondary sm:text-base lg:text-lg"
              >
                {pageData.heroSubtitle ||
                  'OpenWholesale is an educational wholesale grocery platform demonstrating product catalogs, ordering, inventory and delivery workflows.'}
              </motion.p>

              <motion.div
                variants={staggerContainer}
                initial="hidden"
                animate="visible"
                className="flex flex-wrap gap-3"
              >
                <motion.div variants={fadeInUp}>
                  <Link
                    to="/shop"
                    className="btn-primary flex items-center justify-center text-sm sm:text-base group"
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
                    to="/contact"
                    className="btn-secondary flex items-center justify-center text-sm sm:text-base"
                  >
                    Get in Touch
                  </Link>
                </motion.div>
              </motion.div>
            </motion.div>

            {/* Hero Image */}
            <motion.div
              initial="hidden"
              animate="visible"
              variants={fadeInRight}
              className="relative"
            >
              <div className="relative mx-auto max-w-lg overflow-hidden rounded-3xl border border-border bg-dark shadow-medium">
                <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-dark/40" />
                <div className="aspect-video flex items-center justify-center bg-gradient-to-br from-primary/10 to-dark/20 p-8">
                  <div className="text-center text-white">
                    <FiPackage className="mx-auto h-16 w-16 text-primary mb-4" />
                    <h3 className="text-2xl font-bold">OpenWholesale</h3>
                    <p className="text-white/80 mt-2">Wholesale Grocery Experts</p>
                    <div className="mt-4 flex justify-center gap-4">
                      <div className="text-center">
                        <div className="text-xl font-bold text-primary">Demo</div>
                        <div className="text-xs text-white/70">Happy Clients</div>
                      </div>
                      <div className="text-center">
                        <div className="text-xl font-bold text-primary">Demo</div>
                        <div className="text-xs text-white/70">Trusted Brands</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* =========================================================
          OUR STORY - TIMELINE REMOVED
      ========================================================= */}
      <motion.section
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        variants={staggerContainer}
        className="container-custom py-12 sm:py-16"
      >
        <div className="max-w-3xl mx-auto text-center">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-primary">Our Story</p>
          <h2 className="text-2xl font-bold text-dark sm:text-3xl mb-4">
            {pageData.storyTitle || 'Building a Wholesale Revolution'}
          </h2>
          <div className="space-y-4 text-sm text-secondary leading-relaxed text-center">
            {(pageData.storyParagraphs && pageData.storyParagraphs.length > 0
              ? pageData.storyParagraphs
              : [
                  'OpenWholesale is designed as a contribution project for exploring wholesale commerce workflows.',
                  'This educational project demonstrates wholesale business workflows.',
                  'Our success is measured by the success of our customers. We believe in building long-term relationships based on trust, quality, and value.',
                ]
            ).map((para, i) => (
              <p key={i}>{para}</p>
            ))}
          </div>
        </div>
      </motion.section>

      {/* =========================================================
          CORE VALUES
      ========================================================= */}
      <motion.section
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        variants={staggerContainer}
        className="bg-cream-light py-12 sm:py-16"
      >
        <div className="container-custom">
          <div className="mb-8 text-center">
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-primary">What Drives Us</p>
            <h2 className="text-2xl font-bold text-dark sm:text-3xl">Our Core Values</h2>
            <p className="mx-auto mt-2 max-w-xl text-sm text-secondary">
              These principles guide everything we do at OpenWholesale
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {(pageData.coreValues && pageData.coreValues.length > 0
              ? pageData.coreValues
              : [
                  { title: 'Customer First', description: "Every decision we make starts with our customers' success" },
                  { title: 'Quality Commitment', description: 'Rigorous quality checks on every product we source' },
                  { title: 'Transparent Pricing', description: 'Clear, competitive pricing with no hidden costs' },
                  { title: 'Configurable service area', description: 'Service coverage can be configured for a demo store' },
                ]
            ).map((value, index) => {
              const Icon = coreValueIcons[index % coreValueIcons.length]
              return (
                <motion.div
                  key={index}
                  variants={fadeInUp}
                  whileHover={{ y: -8 }}
                  className="card bg-white p-6 text-center transition-all duration-200 hover:shadow-medium"
                >
                  <motion.div
                    whileHover={{ rotate: 10, scale: 1.1 }}
                    className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-cream"
                  >
                    <Icon className="h-6 w-6 text-primary" />
                  </motion.div>
                  <h3 className="text-lg font-bold text-dark">{value.title}</h3>
                  <p className="mt-2 text-sm text-secondary">{value.description}</p>
                </motion.div>
              )
            })}
          </div>
        </div>
      </motion.section>

      {/* =========================================================
          STATS
      ========================================================= */}
      <motion.section
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        variants={staggerContainer}
        className="bg-dark py-12 text-white sm:py-16"
      >
        <div className="container-custom">
          <div className="mb-8 text-center">
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">Our Impact</p>
            <h2 className="mt-1 text-xl font-bold sm:text-2xl">OpenWholesale by the Numbers</h2>
          </div>

          <div className="grid grid-cols-2 gap-x-4 gap-y-7 text-center sm:grid-cols-3 md:grid-cols-5 md:gap-8">
            {(pageData.stats && pageData.stats.length > 0
              ? pageData.stats
              : [
                  { value: 'Demo', label: 'Happy Businesses' },
                  { value: 'Demo', label: 'Trusted Brands' },
                  { value: 'Demo', label: 'Products Available' },
                  { value: 'Demo area', label: 'Delivery Network' },
                  { value: 'Demo', label: 'Customer Support' },
                ]
            ).map((stat, index, arr) => (
              <motion.div
                key={index}
                variants={fadeInUp}
                className={index === arr.length - 1 ? 'col-span-2 sm:col-span-1' : ''}
              >
                <motion.div
                  whileHover={{ scale: 1.1 }}
                  className="mb-1.5 text-xl font-bold text-primary sm:text-2xl lg:text-3xl"
                >
                  {stat.value}
                </motion.div>
                <div className="text-xs text-gray-300 sm:text-sm">{stat.label}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </motion.section>

      {/* =========================================================
          WHY CHOOSE US
      ========================================================= */}
      <motion.section
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        variants={staggerContainer}
        className="container-custom py-12 sm:py-16"
      >
        <div className="mb-8 text-center">
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-primary">Why OpenWholesale</p>
          <h2 className="text-2xl font-bold text-dark sm:text-3xl">What Sets Us Apart</h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(pageData.whyChooseUs && pageData.whyChooseUs.length > 0
            ? pageData.whyChooseUs
            : [
                { title: 'Best Wholesale Prices', description: 'Competitive pricing for businesses of all sizes' },
                { title: 'Quality Assured', description: 'Every product goes through rigorous quality checks' },
                { title: 'Reliable Delivery', description: 'Delivery management and tracking workflows' },
                { title: 'Easy Returns', description: 'Hassle-free returns and replacements' },
                { title: 'Dedicated Support', description: 'Configurable support information' },
                { title: 'Bulk Discounts', description: 'Save more when you order in bulk quantities' },
              ]
          ).map((item, index) => {
            const Icon = whyIcons[index % whyIcons.length]
            return (
              <motion.div
                key={index}
                variants={fadeInUp}
                whileHover={{ y: -8 }}
                className="card p-6 transition-all duration-200 hover:shadow-medium"
              >
                <motion.div
                  whileHover={{ rotate: 10, scale: 1.1 }}
                  className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-cream"
                >
                  <Icon className="h-6 w-6 text-primary" />
                </motion.div>
                <h3 className="text-lg font-bold text-dark">{item.title}</h3>
                <p className="mt-2 text-sm text-secondary">{item.description}</p>
              </motion.div>
            )
          })}
        </div>
      </motion.section>

      {/* =========================================================
          CTA SECTION
      ========================================================= */}
      <motion.section
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        variants={staggerContainer}
        className="container-custom py-12 sm:py-16"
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
              Ready to Start Your Wholesale Journey?
            </h2>

            <p className="mx-auto mt-2 max-w-xl text-sm text-secondary sm:text-base">
              Explore the demo wholesale marketplace and contribute improvements.
              Experience the difference of working with a reliable partner.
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
                  to="/contact"
                  className="btn-secondary inline-flex items-center justify-center"
                >
                  Contact Us
                </Link>
              </motion.div>
            </motion.div>
          </div>
        </motion.div>
      </motion.section>
    </div>
  )
}

export default About