// frontend/src/pages/customer/PrivacyPolicy.jsx
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useState, useEffect, useRef } from 'react'
import pageContentService from '../../services/pageContentService'
import {
  FiArrowRight,
  FiShield,
  FiLock,
  FiUser,
  FiMail,
  FiPhone,
  FiMapPin,
  FiFileText,
  FiCheckCircle,
  FiHome,
  FiMenu,
  FiX,
  FiChevronRight,
  FiEye,
  FiDatabase,
  FiShare2,
  FiTrash2,
} from 'react-icons/fi'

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

const PrivacyPolicy = () => {
  const { t } = useTranslation()
  const [activeSection, setActiveSection] = useState(0)
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const [sidebarStyle, setSidebarStyle] = useState({})
  const sectionRefs = useRef([])
  const sidebarRef = useRef(null)
  const contentContainerRef = useRef(null)

  const sectionIconsMap = {
    introduction: FiShield,
    'information-collect': FiDatabase,
    'how-we-use': FiEye,
    'data-protection': FiLock,
    'your-rights': FiShare2,
    contact: FiPhone,
  }

  // Default privacy policy sections
  const defaultPrivacySections = [
    {
      id: 'introduction',
      title: 'Introduction',
      description: 'OpenWholesale ("we", "our") respects the privacy and security of its customers\' personal information. This Privacy Policy explains how we collect, use, store, and protect your personal information when you use our website and services.',
      items: [],
    },
    {
      id: 'information-collect',
      title: 'Information We Collect',
      description: 'We may collect the following information through the website/orders:',
      items: [
        'Customer name',
        'Mobile number',
        'Email address',
        'Delivery/billing address',
        'GST details, if provided by the customer',
        'Order and purchase details',
        'Necessary payment-related information',
      ],
    },
    {
      id: 'how-we-use',
      title: 'How We Use Your Information',
      description: 'This information is used to:',
      items: [
        'Process orders',
        'Facilitate delivery',
        'Contact the customer',
        'Maintain billing records',
        'Provide customer service',
      ],
    },
    {
      id: 'data-protection',
      title: 'Data Protection',
      description: 'We will not sell or share the customer\'s personal information with unauthorized individuals, except:',
      items: [
        'Where legally required',
        'When necessary to engage service providers to complete the order',
        'For payment processing',
        'For delivery services',
      ],
    },
    {
      id: 'your-rights',
      title: 'Your Rights',
      description: 'Customers may contact OpenWholesale to:',
      items: [
        'Correct or update their information',
        'Request information about stored data',
        'Withdraw consent for data collection',
      ],
    },
    {
      id: 'contact',
      title: 'Contact Us',
      description: 'If you have any questions about this Privacy Policy or wish to correct or update your information, please contact us:',
      items: [
        'Phone: Not configured',
        'Email: support@example.invalid',
      ],
    },
  ]

  const [pageData, setPageData] = useState({
    title: 'Privacy Policy',
    subtitle:
      "OpenWholesale respects the privacy and security of its customers' personal information. This policy explains how we collect, use, and protect your data.",
    sections: defaultPrivacySections,
  })

  useEffect(() => {
    const fetchPrivacy = async () => {
      try {
        const res = await pageContentService.getPageContent('privacy')
        if (res?.data?.content) {
          setPageData((prev) => ({
            ...prev,
            ...res.data.content,
            sections:
              res.data.content.sections && res.data.content.sections.length > 0
                ? res.data.content.sections
                : prev.sections,
          }))
        }
      } catch (error) {
        console.error('Failed to load privacy page content:', error)
      }
    }
    fetchPrivacy()
  }, [])

  const privacySections = (pageData.sections || defaultPrivacySections).map((s) => ({
    ...s,
    icon: sectionIconsMap[s.id] || FiShield,
  }))

  const scrollToSection = (index) => {
    setActiveSection(index)
    setIsSidebarOpen(false)
    const element = document.getElementById(`section-${index}`)
    if (element) {
      const headerOffset = 80
      const elementPosition = element.getBoundingClientRect().top
      const offsetPosition = elementPosition + window.pageYOffset - headerOffset
      window.scrollTo({
        top: offsetPosition,
        behavior: 'smooth'
      })
    }
  }

  // Handle scroll for active section and sidebar positioning
  useEffect(() => {
    const handleScroll = () => {
      // Update active section
      const scrollPosition = window.scrollY + 150
      for (let i = sectionRefs.current.length - 1; i >= 0; i--) {
        const ref = sectionRefs.current[i]
        if (ref && ref.offsetTop <= scrollPosition) {
          setActiveSection(i)
          break
        }
      }

      // Handle sidebar fixed positioning
      if (sidebarRef.current && contentContainerRef.current && window.innerWidth >= 1024) {
        const contentRect = contentContainerRef.current.getBoundingClientRect()
        const sidebarHeight = sidebarRef.current.offsetHeight
        const topOffset = 100 // Space from top (adjust based on your header height)

        // Check if we should apply fixed positioning
        if (contentRect.top < topOffset && contentRect.bottom > topOffset + sidebarHeight) {
          // Sidebar should be fixed
          setSidebarStyle({
            position: 'fixed',
            top: `${topOffset}px`,
            width: `${sidebarRef.current.parentElement.offsetWidth}px`,
            zIndex: 10
          })
        } else if (contentRect.bottom <= topOffset + sidebarHeight) {
          // Sidebar should be at the bottom of the content
          const bottomPosition = contentRect.height - sidebarHeight
          setSidebarStyle({
            position: 'absolute',
            bottom: '0',
            top: `${bottomPosition}px`,
            width: '100%'
          })
        } else {
          // Sidebar should be static
          setSidebarStyle({})
        }
      }
    }

    window.addEventListener('scroll', handleScroll)
    window.addEventListener('resize', handleScroll)
    
    // Initial call
    handleScroll()

    return () => {
      window.removeEventListener('scroll', handleScroll)
      window.removeEventListener('resize', handleScroll)
    }
  }, [])

  return (
    <div className="overflow-x-hidden bg-white">
      {/* =========================================================
          HERO SECTION
      ========================================================= */}
      <section className="relative overflow-hidden bg-gradient-to-br from-cream to-cream-light">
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
                  <FiShield className="mr-1.5" />
                </motion.span>
                {pageData.title || 'Privacy Policy'}
              </motion.div>

              <motion.h1
                variants={fadeInUp}
                className="mb-4 text-3xl font-bold leading-tight text-dark sm:text-4xl lg:text-5xl xl:text-6xl"
              >
                {pageData.title || 'Privacy Policy'}
              </motion.h1>

              <motion.p
                variants={fadeInUp}
                className="mb-6 max-w-xl text-sm leading-relaxed text-secondary sm:text-base lg:text-lg"
              >
                {pageData.subtitle ||
                  "OpenWholesale respects the privacy and security of its customers' personal information. This policy explains how we collect, use, and protect your data."}
              </motion.p>

              <motion.div
                variants={staggerContainer}
                initial="hidden"
                animate="visible"
                className="flex flex-wrap gap-3"
              >
                <motion.div variants={fadeInUp}>
                  <Link
                    to="/"
                    className="btn-secondary flex items-center justify-center text-sm sm:text-base"
                  >
                    <FiHome className="mr-2" />
                    Back to Home
                  </Link>
                </motion.div>
                <motion.div variants={fadeInUp}>
                  <Link
                    to="/contact"
                    className="btn-primary flex items-center justify-center text-sm sm:text-base group"
                  >
                    Contact Us
                    <FiArrowRight className="ml-2" />
                  </Link>
                </motion.div>
              </motion.div>
            </motion.div>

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
                    <FiShield className="mx-auto h-16 w-16 text-primary mb-4" />
                    <h3 className="text-2xl font-bold">Privacy Commitment</h3>
                    <p className="text-white/80 mt-2">Your data is safe with us</p>
                    <div className="mt-4 flex justify-center gap-4">
                      <div className="text-center">
                        <div className="text-xl font-bold text-primary">100%</div>
                        <div className="text-xs text-white/70">Data Protection</div>
                      </div>
                      <div className="text-center">
                        <div className="text-xl font-bold text-primary">24/7</div>
                        <div className="text-xs text-white/70">Security</div>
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
          PRIVACY POLICY CONTENT WITH SIDEBAR
      ========================================================= */}
      <section className="container-custom py-12 sm:py-16">
        <div className="max-w-7xl mx-auto">
          {/* Mobile Sidebar Toggle */}
          <div className="lg:hidden mb-4">
            <button
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="w-full flex items-center justify-between px-4 py-3 bg-white rounded-xl border border-border shadow-sm"
            >
              <div className="flex items-center gap-2">
                {isSidebarOpen ? <FiX className="h-5 w-5 text-primary" /> : <FiMenu className="h-5 w-5 text-primary" />}
                <span className="font-medium text-dark">Jump to Section</span>
              </div>
              <span className="text-xs text-secondary">{activeSection + 1} of {privacySections.length}</span>
            </button>
          </div>

          <div ref={contentContainerRef} className="flex flex-col lg:flex-row gap-8 items-start relative">
            {/* Sidebar - Left */}
            <div className={`lg:w-72 lg:shrink-0 w-full ${isSidebarOpen ? 'block' : 'hidden lg:block'}`}>
              <div 
                ref={sidebarRef}
                style={sidebarStyle}
                className="bg-white rounded-xl border border-border shadow-sm overflow-hidden"
              >
                <div className="p-4 bg-cream border-b border-border">
                  <h3 className="font-semibold text-dark flex items-center gap-2">
                    <FiShield className="text-primary h-4 w-4" />
                    Table of Contents
                  </h3>
                </div>
                <nav className="p-2 max-h-[calc(100vh-250px)] overflow-y-auto">
                  {privacySections.map((section, index) => {
                    const Icon = section.icon
                    const isActive = activeSection === index
                    return (
                      <button
                        key={index}
                        onClick={() => scrollToSection(index)}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-all duration-200 ${
                          isActive 
                            ? 'bg-primary/10 text-primary font-medium' 
                            : 'text-secondary hover:bg-cream hover:text-dark'
                        }`}
                      >
                        <Icon className={`h-4 w-4 ${isActive ? 'text-primary' : 'text-secondary'}`} />
                        <span className="text-sm flex-1">{section.title}</span>
                        {isActive && <FiChevronRight className="h-4 w-4 text-primary" />}
                      </button>
                    )
                  })}
                </nav>
              </div>
            </div>

            {/* Content - Right */}
            <div className="flex-1 min-w-0 space-y-6">
              {privacySections.map((section, index) => {
                const Icon = section.icon
                return (
                  <motion.div
                    key={index}
                    id={`section-${index}`}
                    ref={el => sectionRefs.current[index] = el}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: "-50px" }}
                    transition={{ duration: 0.5 }}
                    className="card p-6 sm:p-8 scroll-mt-24"
                  >
                    <div className="flex items-start gap-4">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-cream">
                        <Icon className="h-6 w-6 text-primary" />
                      </div>
                      <div className="flex-1">
                        <h3 className="text-xl font-bold text-dark mb-3">{section.title}</h3>
                        {section.description && (
                          <p className="text-sm text-secondary mb-3">{section.description}</p>
                        )}
                        {section.items && section.items.length > 0 && (
                          <ul className="space-y-2">
                            {section.items.map((item, idx) => (
                              <li key={idx} className="flex items-start gap-2 text-sm text-secondary">
                                <FiCheckCircle className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                        {section.contact && (
                          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="flex items-center gap-3 p-3 bg-cream-light rounded-xl">
                              <FiPhone className="h-5 w-5 text-primary" />
                              <a href={`tel:${section.contact.phone}`} className="text-dark hover:text-primary transition-colors">
                                {section.contact.phone}
                              </a>
                            </div>
                            <div className="flex items-center gap-3 p-3 bg-cream-light rounded-xl">
                              <FiMail className="h-5 w-5 text-primary" />
                              <a href={`mailto:${section.contact.email}`} className="text-dark hover:text-primary transition-colors">
                                {section.contact.email}
                              </a>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </motion.div>
                )
              })}

              {/* Last Updated Notice */}
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5 }}
                className="text-center text-sm text-secondary"
              >
                <p>Last updated: {new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          CTA SECTION
      ========================================================= */}
      <motion.section
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        variants={staggerContainer}
        className="container-custom pb-12 sm:pb-16"
      >
        <motion.div
          whileHover={{ scale: 1.01 }}
          className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-cream to-cream-light p-7 text-center sm:p-10 lg:p-12"
        >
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
            <h2 className="text-2xl font-bold text-dark sm:text-3xl">
              Have Questions About Your Privacy?
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-sm text-secondary sm:text-base">
              We're here to help. Contact us for any privacy-related concerns.
            </p>
            <div className="mt-6 flex flex-col justify-center gap-3 min-[420px]:flex-row">
              <Link
                to="/contact"
                className="btn-primary inline-flex items-center justify-center"
              >
                Contact Us
                <FiArrowRight className="ml-2" />
              </Link>
              <Link
                to="/terms-conditions"
                className="btn-secondary inline-flex items-center justify-center"
              >
                View Terms & Conditions
              </Link>
            </div>
          </div>
        </motion.div>
      </motion.section>
    </div>
  )
}

export default PrivacyPolicy