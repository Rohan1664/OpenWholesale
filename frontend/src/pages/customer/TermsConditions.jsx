// frontend/src/pages/customer/TermsConditions.jsx
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useState, useEffect, useRef } from 'react'
import pageContentService from '../../services/pageContentService'
import {
  FiArrowRight,
  FiFileText,
  FiCheckCircle,
  FiAlertCircle,
  FiTruck,
  FiCreditCard,
  FiRefreshCw,
  FiXCircle,
  FiHome,
  FiMail,
  FiPhone,
  FiShield,
  FiPackage,
  FiDollarSign,
  FiClock,
  FiMapPin,
  FiMenu,
  FiX,
  FiChevronRight,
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

const TermsConditions = () => {
  const { t } = useTranslation()
  const [activeSection, setActiveSection] = useState(0)
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const [sidebarStyle, setSidebarStyle] = useState({})
  const sectionRefs = useRef([])
  const sidebarRef = useRef(null)
  const contentContainerRef = useRef(null)

  const sectionIconsMap = {
    terms: FiFileText,
    'product-order': FiPackage,
    shipping: FiTruck,
    returns: FiRefreshCw,
    cancellation: FiXCircle,
    payment: FiCreditCard,
  }

  // Default terms sections
  const defaultTermsSections = [
    {
      id: 'terms',
      title: 'Terms & Conditions',
      description: 'By using the OpenWholesale website, the customer agrees to these terms and conditions.',
      items: [
        'Information and prices displayed on the website are subject to change from time to time.',
        'Orders will be confirmed subject to stock availability and verification of the final price.',
        'The name, mobile number, and delivery address provided by the customer must be accurate.',
        'The customer is responsible for the accuracy of information regarding their order and payment.',
        'In the event that a product becomes unavailable, OpenWholesale may fulfill or cancel the order based on available stock.',
        'Orders or credit facilities may be suspended if incorrect information is provided or payment terms are not adhered to.',
        'Misuse, illegal use, or fraudulent use of the website is not permitted.',
        'Efforts will be made to resolve any disputes through mutual discussion.',
      ],
    },
    {
      id: 'product-order',
      title: 'Product & Order Policy',
      items: [
        'OpenWholesale primarily supplies chocolates, wafers, and masala products on a B2B basis.',
        'Minimum Order Value: ₹1,000',
        'Prices displayed on the website are based on wholesale/B2B pricing and are subject to change due to stock availability, supplier pricing, market conditions, or other factors.',
        'Orders will be confirmed subject to stock availability and verification of applicable prices.',
        'If a product is out of stock, OpenWholesale may inform the customer about available options.',
        'Billing will be conducted in accordance with applicable laws and OpenWholesale\' actual tax/registration status.',
        'OpenWholesale shall not be held liable if the customer provides incorrect GST or billing information.',
      ],
    },
    {
      id: 'shipping',
      title: 'Shipping & Delivery Policy',
      items: [
        'OpenWholesale currently provides delivery for B2B orders in the configured service area.',
        'Minimum order value: ₹1,000',
        'Estimated delivery time: Approximately 48 hours after order confirmation',
        'Delivery charges may apply depending on the order and delivery location.',
        'Delivery is subject to stock availability and local conditions.',
        'Deliveries may be delayed due to rain, traffic, natural disasters, vehicle-related issues, law and order situations, or other unforeseen circumstances.',
        'The customer should inspect the product and quantity at the time of delivery and immediately report any apparent issues.',
      ],
    },
    {
      id: 'returns',
      title: 'Return & Refund Policy',
      items: [
        'If a customer receives an incorrect, damaged, or expired product, they must lodge a complaint within 24 hours of delivery.',
        'It may be necessary to provide photographs or videos of the product along with order details when filing the complaint.',
        'Upon verification and validation of the complaint, OpenWholesale may, at its discretion: replace the product, adjust the relevant amount in the customer\'s account, or issue a refund.',
        'Returns of products delivered in good condition will generally not be accepted unless authorized by OpenWholesale.',
        'Returns or refunds cannot be accepted if the product is damaged due to improper storage, misuse, or actions attributable to the customer.',
      ],
    },
    {
      id: 'cancellation',
      title: 'Cancellation Policy',
      items: [
        'Customers may contact OpenWholesale to cancel an order before it is dispatched.',
        'Order cancellations are generally not accepted after dispatch.',
        'If a cancellation is accepted under special circumstances, the decision will be made by OpenWholesale based on the order status and relevant factors.',
        'If the order has already been delivered, the Return & Refund Policy will apply instead of the cancellation policy.',
      ],
    },
    {
      id: 'payment',
      title: 'Payment & Credit Policy',
      description: 'OpenWholesale may offer the following payment methods to customers, subject to availability:',
      items: [
        'Cash',
        'COD (Cash on Delivery)',
        'UPI',
        'Bank Transfer',
      ],
      subSections: [
        {
          title: 'B2B Credit Terms',
          items: [
            'Credit facilities will be available only to customers approved by OpenWholesale.',
            'Standard Credit Period: 15 days',
            'Credit Limit: Determined based on the customer\'s business record and OpenWholesale\' approval.',
            'Payment Due Date: As per invoice/credit terms.',
            'The customer is required to make the payment by the specified due date.',
            'If any outstanding payment becomes overdue, OpenWholesale may temporarily suspend new supplies.',
            'In cases of persistent or significant payment delays, the credit facility may be reduced, suspended, or terminated.',
            'Credit facility is not a right; OpenWholesale may decide whether to grant or continue credit to a customer based on its own business assessment.',
          ],
        },
      ],
    },
  ]

  const [pageData, setPageData] = useState({
    title: 'Terms & Conditions',
    subtitle:
      'Please read these terms and conditions carefully before using our website and services. By using our website, you agree to these terms.',
    sections: defaultTermsSections,
  })

  useEffect(() => {
    const fetchTerms = async () => {
      try {
        const res = await pageContentService.getPageContent('terms')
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
        console.error('Failed to load terms page content:', error)
      }
    }
    fetchTerms()
  }, [])

  const termsSections = (pageData.sections || defaultTermsSections).map((s) => ({
    ...s,
    icon: sectionIconsMap[s.id] || FiFileText,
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
        const viewportHeight = window.innerHeight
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
                  <FiFileText className="mr-1.5" />
                </motion.span>
                {pageData.title || 'Terms & Conditions'}
              </motion.div>

              <motion.h1
                variants={fadeInUp}
                className="mb-4 text-3xl font-bold leading-tight text-dark sm:text-4xl lg:text-5xl xl:text-6xl"
              >
                {pageData.title || 'Terms & Conditions'}
              </motion.h1>

              <motion.p
                variants={fadeInUp}
                className="mb-6 max-w-xl text-sm leading-relaxed text-secondary sm:text-base lg:text-lg"
              >
                {pageData.subtitle ||
                  'Please read these terms and conditions carefully before using our website and services. By using our website, you agree to these terms.'}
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
                    <FiFileText className="mx-auto h-16 w-16 text-primary mb-4" />
                    <h3 className="text-2xl font-bold">Our Policies</h3>
                    <p className="text-white/80 mt-2">Fair and transparent</p>
                    <div className="mt-4 flex justify-center gap-4">
                      <div className="text-center">
                        <div className="text-xl font-bold text-primary">B2B</div>
                        <div className="text-xs text-white/70">Wholesale Focus</div>
                      </div>
                      <div className="text-center">
                        <div className="text-xl font-bold text-primary">24/7</div>
                        <div className="text-xs text-white/70">Support</div>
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
          TERMS CONTENT WITH SIDEBAR
      ========================================================= */}
      <section className="container-custom py-12 sm:py-16">
        <div className="max-w-7xl mx-auto">
          {/* Introduction */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="mb-8"
          >
            <div className="card p-6 sm:p-8 bg-yellow-50 border-yellow-200">
              <p className="text-sm text-dark leading-relaxed">
                <FiAlertCircle className="inline-block h-5 w-5 text-yellow-600 mr-2" />
                By using the OpenWholesale website, the customer agrees to these terms and conditions. 
                Please read them carefully before placing any order.
              </p>
            </div>
          </motion.div>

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
              <span className="text-xs text-secondary">{activeSection + 1} of {termsSections.length}</span>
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
                    <FiFileText className="text-primary h-4 w-4" />
                    Table of Contents
                  </h3>
                </div>
                <nav className="p-2 max-h-[calc(100vh-250px)] overflow-y-auto">
                  {termsSections.map((section, index) => {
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
              {termsSections.map((section, index) => {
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
                        <ul className="space-y-2">
                          {section.items.map((item, idx) => (
                            <li key={idx} className="flex items-start gap-2 text-sm text-secondary">
                              <FiCheckCircle className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                        {section.subSections && section.subSections.map((sub, subIdx) => (
                          <div key={subIdx} className="mt-4 pt-4 border-t border-border">
                            <h4 className="text-md font-semibold text-dark mb-2">{sub.title}</h4>
                            <ul className="space-y-2">
                              {sub.items.map((item, idx) => (
                                <li key={idx} className="flex items-start gap-2 text-sm text-secondary">
                                  <FiCheckCircle className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                                  <span>{item}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                )
              })}

              {/* Contact Section */}
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5 }}
                className="card p-6 sm:p-8 bg-primary/5 border-primary/20"
              >
                <h3 className="text-xl font-bold text-dark mb-3">Grievance & Contact Policy</h3>
                <p className="text-sm text-secondary mb-4">
                  Customers may contact OpenWholesale directly regarding any complaints related to orders, payments, delivery, products, or services.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <p className="font-semibold text-dark mb-2">Contact Details:</p>
                    <div className="space-y-2">
                      <div className="flex items-center gap-3">
                        <FiPhone className="h-5 w-5 text-primary" />
                        <span className="text-dark">Not configured</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <FiMail className="h-5 w-5 text-primary" />
                        <a href="mailto:support@example.invalid" className="text-dark hover:text-primary transition-colors">
                          support@example.invalid
                        </a>
                      </div>
                      <div className="flex items-center gap-3">
                        <FiMapPin className="h-5 w-5 text-primary" />
                        <span className="text-dark">Demo service area</span>
                      </div>
                    </div>
                  </div>
                  <div>
                    <p className="font-semibold text-dark mb-2">Complaint Process:</p>
                    <ul className="space-y-2 text-sm text-secondary">
                      <li className="flex items-start gap-2">
                        <FiCheckCircle className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                        <span>Provide Order Number, name, mobile number, and issue details</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <FiCheckCircle className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                        <span>OpenWholesale will investigate the complaint</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <FiCheckCircle className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                        <span>Resolution time depends on the nature of the complaint</span>
                      </li>
                    </ul>
                  </div>
                </div>
              </motion.div>

              {/* Modification Notice */}
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5 }}
                className="text-center text-sm text-secondary"
              >
                <p>OpenWholesale reserves the right to modify these terms as necessary.</p>
                <p className="mt-1">Last updated: {new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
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
              Have Questions About Our Policies?
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-sm text-secondary sm:text-base">
              We're here to help. Contact us for any questions regarding our terms and conditions.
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
                to="/privacy-policy"
                className="btn-secondary inline-flex items-center justify-center"
              >
                View Privacy Policy
              </Link>
            </div>
          </div>
        </motion.div>
      </motion.section>
    </div>
  )
}

export default TermsConditions