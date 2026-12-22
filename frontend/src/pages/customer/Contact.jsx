// frontend/src/pages/customer/Contact.jsx
import { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import toast from 'react-hot-toast'
import contactService from '../../services/contactService'
import pageContentService from '../../services/pageContentService'
import feedbackService from '../../services/feedbackService'
import orderService from '../../services/orderService'
import { useLoginModal } from '../../context/LoginModalContext'

import {
  FiArrowRight,
  FiMapPin,
  FiPhone,
  FiMail,
  FiClock,
  FiSend,
  FiMessageSquare,
  FiUsers,
  FiPackage,
  FiPhoneCall,
  FiShoppingBag,
  FiCheckCircle,
  FiUser,
  FiBriefcase,
  FiMessageCircle,
  FiStar,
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

const Contact = () => {
  const { t } = useTranslation()
  const { token, user } = useSelector((state) => state.auth)
  const { openLogin } = useLoginModal()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [pageData, setPageData] = useState({
    heroBadge: 'Get in Touch',
    heroTitle: "Let's Connect",
    heroSubtitle:
      "Have questions about our products, pricing, or services? We're here to help. Reach out to our team and we'll get back to you promptly.",
    companyName: 'OpenWholesale',
    tagline: 'A demo wholesale grocery marketplace',
    addressLines: [
      'OpenWholesale',
      'Demo address — not configured',
      'Demo service area',
      'India',
    ],
    contactPersons: [
      { name: 'Support Team', phone: '' },
      { name: 'Sales Team', phone: '' },
    ],
    whatsappNumber: '',
    whatsappLabel: 'Sales Team',
    email: 'support@example.invalid',
    businessHours: [
      'Monday - Saturday: 9:00 AM - 8:00 PM',
      'Sunday: 10:00 AM - 6:00 PM',
      'Demo support hours',
    ],
    supportAvgResponse: 'Not configured',
  })
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: '',
  })
  const [feedbackOrders, setFeedbackOrders] = useState([])
  const [myFeedback, setMyFeedback] = useState([])
  const [feedbackLoading, setFeedbackLoading] = useState(false)
  const [feedbackSaving, setFeedbackSaving] = useState(false)
  const [feedbackForm, setFeedbackForm] = useState({ orderId: '', rating: 5, feedback: '', suggestion: '' })

  useEffect(() => {
    const fetchPageContent = async () => {
      try {
        const res = await pageContentService.getPageContent('contact')
        if (res?.data?.content) {
          setPageData((prev) => ({ ...prev, ...res.data.content }))
        }
      } catch (error) {
        console.error('Failed to load dynamic contact content:', error)
      }
    }
    fetchPageContent()
  }, [])

  useEffect(() => {
    if (!token || user?.role !== 'customer') {
      setFeedbackOrders([])
      setMyFeedback([])
      return
    }
    let cancelled = false
    setFeedbackLoading(true)
    Promise.all([orderService.getMyOrders(), feedbackService.getMy()])
      .then(([orderResponse, feedbackResponse]) => {
        if (cancelled) return
        setFeedbackOrders((orderResponse?.data || []).filter((order) => order.orderStatus === 'delivered'))
        setMyFeedback(feedbackResponse?.data || [])
      })
      .catch(() => { if (!cancelled) { setFeedbackOrders([]); setMyFeedback([]) } })
      .finally(() => { if (!cancelled) setFeedbackLoading(false) })
    return () => { cancelled = true }
  }, [token, user?.role])

  // Contact information with dynamic details
  const contactInfo = [
    {
      icon: FiMapPin,
      title: 'Visit Us',
      details: pageData.addressLines?.length > 0
        ? pageData.addressLines
        : ['OpenWholesale', 'Demo service area'],
    },
    {
      icon: FiPhoneCall,
      title: 'Call Us',
      details: pageData.contactPersons?.length > 0
        ? pageData.contactPersons.map((p) => `${p.name}: ${p.phone || 'Not configured'}`)
        : ['Not configured'],
    },
    {
      icon: FiMessageCircle,
      title: 'WhatsApp',
      details: [
        `${pageData.whatsappLabel || 'WhatsApp'}: ${pageData.whatsappNumber || 'Not configured'}`,
      ],
    },
    {
      icon: FiMail,
      title: 'Email Us',
      details: [pageData.email || 'support@example.invalid'],
    },
    {
      icon: FiClock,
      title: 'Business Hours',
      details: pageData.businessHours?.length > 0
        ? pageData.businessHours
        : [
            'Monday - Saturday: 9:00 AM - 8:00 PM',
            'Sunday: 10:00 AM - 6:00 PM',
          ],
    },
  ]

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    })
  }


  const handleSubmit = async (e) => {
    e.preventDefault()
    setIsSubmitting(true)
  
    try {
      await contactService.submitContact(formData)
      toast.success('Message sent successfully! We\'ll get back to you soon.')
      setFormData({
        name: '',
        email: '',
        phone: '',
        subject: '',
        message: '',
      })
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Failed to send message. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const selectFeedbackOrder = (orderId) => {
    const existing = myFeedback.find((item) => String(item.order?._id || item.order) === String(orderId))
    setFeedbackForm({
      orderId,
      rating: existing?.rating || 5,
      feedback: existing?.feedback || '',
      suggestion: existing?.suggestion || '',
    })
  }

  const submitFeedback = async (event) => {
    event.preventDefault()
    if (!token) { openLogin({ returnTo: '/contact' }); return }
    if (!feedbackForm.orderId) return toast.error('Select a delivered order')
    setFeedbackSaving(true)
    try {
      const response = await feedbackService.submit(feedbackForm)
      const saved = response?.data
      setMyFeedback((items) => {
        const exists = items.some((item) => String(item.order?._id || item.order) === String(feedbackForm.orderId))
        return exists
          ? items.map((item) => String(item.order?._id || item.order) === String(feedbackForm.orderId) ? { ...item, ...saved, order: item.order } : item)
          : [{ ...saved, order: feedbackOrders.find((order) => order._id === feedbackForm.orderId) || saved?.order }, ...items]
      })
      toast.success('Feedback submitted successfully')
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Unable to submit feedback')
    } finally {
      setFeedbackSaving(false)
    }
  }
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
                  <FiMessageSquare className="mr-1.5" />
                </motion.span>
                {pageData.heroBadge || 'Get in Touch'}
              </motion.div>

              <motion.h1
                variants={fadeInUp}
                className="mb-4 text-3xl font-bold leading-tight text-dark sm:text-4xl lg:text-5xl xl:text-6xl"
              >
                {pageData.heroTitle || "Let's Connect"}
              </motion.h1>

              <motion.p
                variants={fadeInUp}
                className="mb-6 max-w-xl text-sm leading-relaxed text-secondary sm:text-base lg:text-lg"
              >
                {pageData.heroSubtitle ||
                  "Have questions about our products, pricing, or services? We're here to help. Reach out to our team and we'll get back to you promptly."}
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
                    Explore Products
                    <motion.span
                      animate={{ x: [0, 5, 0] }}
                      transition={{ duration: 1.5, repeat: Infinity }}
                    >
                      <FiArrowRight className="ml-2" />
                    </motion.span>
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
                    <FiSend className="mx-auto h-16 w-16 text-primary mb-4" />
                    <h3 className="text-2xl font-bold">We're Here to Help</h3>
                    <p className="text-white/80 mt-2">Reach out anytime</p>
                    <div className="mt-4 flex justify-center gap-4">
                      <div className="text-center">
                        <div className="text-xl font-bold text-primary">Demo</div>
                        <div className="text-xs text-white/70">Support Available</div>
                      </div>
                      <div className="text-center">
                        <div className="text-xl font-bold text-primary">Not configured</div>
                        <div className="text-xs text-white/70">Avg Response Time</div>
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
          CONTACT INFO & FORM
      ========================================================= */}
      <section className="container-custom py-12 sm:py-16">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          {/* Contact Information */}
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            variants={staggerContainer}
            className="lg:col-span-1 space-y-4"
          >
            {contactInfo.map((info, index) => {
              const Icon = info.icon
              return (
                <motion.div
                  key={index}
                  variants={fadeInUp}
                  whileHover={{ y: -5 }}
                  className="card p-5 transition-all duration-200 hover:shadow-medium"
                >
                  <div className="flex items-start gap-4">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cream">
                      <Icon className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-bold text-dark">{info.title}</h3>
                      <div className="mt-1 space-y-0.5 text-sm text-secondary">
                        {info.details.map((line, i) => (
                          <p key={i}>{line}</p>
                        ))}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )
            })}
          </motion.div>

          {/* Contact Form */}
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            variants={fadeInRight}
            className="lg:col-span-2"
          >
            <div className="card p-6 sm:p-8">
              <div className="mb-6">
                <h2 className="text-2xl font-bold text-dark">Send Us a Message</h2>
                <p className="mt-1 text-sm text-secondary">
                  Fill in the details below and we'll get back to you within 24 hours.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="name" className="block text-sm font-medium text-dark mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      id="name"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      required
                      className="w-full rounded-xl border border-border bg-white px-4 py-3 text-sm text-dark placeholder:text-gray-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                      placeholder="Enter your full name"
                    />
                  </div>
                  <div>
                    <label htmlFor="email" className="block text-sm font-medium text-dark mb-1">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      id="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      required
                      className="w-full rounded-xl border border-border bg-white px-4 py-3 text-sm text-dark placeholder:text-gray-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                      placeholder="Enter your email"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="phone" className="block text-sm font-medium text-dark mb-1">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      id="phone"
                      name="phone"
                      value={formData.phone}
                      onChange={handleChange}
                      className="w-full rounded-xl border border-border bg-white px-4 py-3 text-sm text-dark placeholder:text-gray-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                      placeholder="Enter your phone number"
                    />
                  </div>
                  <div>
                    <label htmlFor="subject" className="block text-sm font-medium text-dark mb-1">
                      Subject *
                    </label>
                    <select
                      id="subject"
                      name="subject"
                      value={formData.subject}
                      onChange={handleChange}
                      required
                      className="w-full rounded-xl border border-border bg-white px-4 py-3 text-sm text-dark focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                    >
                      <option value="">Select a subject</option>
                      <option value="general">General Inquiry</option>
                      <option value="sales">Bulk Order Inquiry</option>
                      <option value="support">Customer Support</option>
                      <option value="partnership">Partnership Opportunity</option>
                      <option value="feedback">Feedback</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="message" className="block text-sm font-medium text-dark mb-1">
                    Message *
                  </label>
                  <textarea
                    id="message"
                    name="message"
                    value={formData.message}
                    onChange={handleChange}
                    required
                    rows="5"
                    className="w-full rounded-xl border border-border bg-white px-4 py-3 text-sm text-dark placeholder:text-gray-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all resize-none"
                    placeholder="Describe your inquiry in detail..."
                  />
                </div>

                <motion.button
                  type="submit"
                  disabled={isSubmitting}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="btn-primary w-full flex items-center justify-center gap-2 text-sm sm:text-base"
                >
                  {isSubmitting ? (
                    <>
                      <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Sending...
                    </>
                  ) : (
                    <>
                      Send Message
                      <FiSend className="h-4 w-4" />
                    </>
                  )}
                </motion.button>
              </form>
            </div>
          </motion.div>
        </div>
      </section>

      <section className="border-t border-border bg-cream-light/40 py-12 sm:py-16">
        <div className="container-custom">
          <div className="mb-6">
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">Customer Feedback</p>
            <h2 className="mt-1 text-2xl font-bold text-dark">Feedback & Suggestions</h2>
            <p className="mt-1 text-sm text-secondary">Share feedback for a delivered order. Your submitted feedback is also visible here.</p>
          </div>

          {!token || user?.role !== 'customer' ? (
            <div className="rounded-2xl border border-border bg-white p-6 text-center">
              <FiStar className="mx-auto h-8 w-8 text-primary" />
              <p className="mt-2 font-semibold">Login to give feedback on delivered orders.</p>
              <button type="button" onClick={() => openLogin({ returnTo: '/contact' })} className="btn-primary mt-4">Login</button>
            </div>
          ) : (
            <div className="grid gap-5 lg:grid-cols-2">
              <form onSubmit={submitFeedback} className="rounded-2xl border border-border bg-white p-5 sm:p-6">
                <label className="block"><span className="mb-1 block text-sm font-medium">Delivered Order *</span><select value={feedbackForm.orderId} onChange={(event) => selectFeedbackOrder(event.target.value)} className="input-field" disabled={feedbackLoading}><option value="">{feedbackLoading ? 'Loading orders...' : 'Select delivered order'}</option>{feedbackOrders.map((order) => <option key={order._id} value={order._id}>{order.orderNumber}</option>)}</select></label>
                <div className="mt-4"><span className="mb-1 block text-sm font-medium">Rating</span><div className="flex gap-1">{[1, 2, 3, 4, 5].map((star) => <button key={star} type="button" onClick={() => setFeedbackForm((current) => ({ ...current, rating: star }))} className={`text-2xl ${star <= feedbackForm.rating ? 'text-yellow-500' : 'text-gray-300'}`}>★</button>)}</div></div>
                <label className="mt-4 block"><span className="mb-1 block text-sm font-medium">Feedback</span><textarea rows="3" value={feedbackForm.feedback} onChange={(event) => setFeedbackForm((current) => ({ ...current, feedback: event.target.value }))} className="input-field resize-none" placeholder="Tell us about your order experience" /></label>
                <label className="mt-4 block"><span className="mb-1 block text-sm font-medium">Suggestion</span><textarea rows="3" value={feedbackForm.suggestion} onChange={(event) => setFeedbackForm((current) => ({ ...current, suggestion: event.target.value }))} className="input-field resize-none" placeholder="What can we improve?" /></label>
                <button disabled={feedbackSaving || feedbackLoading || !feedbackForm.orderId} className="btn-primary mt-4 w-full">{feedbackSaving ? 'Submitting...' : 'Submit Feedback'}</button>
              </form>

              <div className="rounded-2xl border border-border bg-white p-5 sm:p-6">
                <h3 className="font-bold text-dark">Your Feedback</h3>
                <div className="mt-3 max-h-[390px] space-y-3 overflow-y-auto">
                  {feedbackLoading ? <p className="py-8 text-center text-sm text-secondary">Loading feedback...</p> : myFeedback.length === 0 ? <p className="py-8 text-center text-sm text-secondary">No feedback submitted yet.</p> : myFeedback.map((item) => <div key={item._id} className="rounded-xl border border-border p-3"><div className="flex items-center justify-between gap-3"><b className="text-sm">{item.order?.orderNumber || feedbackOrders.find((order) => order._id === (item.order?._id || item.order))?.orderNumber || 'Delivered Order'}</b><span className="text-sm text-yellow-500">{'★'.repeat(item.rating || 0)}<span className="text-gray-300">{'★'.repeat(Math.max(0, 5 - Number(item.rating || 0)))}</span></span></div>{item.feedback && <p className="mt-2 whitespace-pre-wrap text-sm text-dark">{item.feedback}</p>}{item.suggestion && <p className="mt-1 whitespace-pre-wrap text-xs text-secondary"><b>Suggestion:</b> {item.suggestion}</p>}</div>)}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* =========================================================
          COMPANY DETAILS SECTION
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
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-primary">Company Details</p>
            <h2 className="text-2xl font-bold text-dark sm:text-3xl">{pageData.companyName || 'OpenWholesale'}</h2>
            <p className="mx-auto mt-2 max-w-xl text-sm text-secondary">
              {pageData.tagline || 'A demo wholesale grocery marketplace'}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
            {/* Address Card */}
            <motion.div
              variants={fadeInUp}
              whileHover={{ y: -8 }}
              className="card bg-white p-6 transition-all duration-200 hover:shadow-medium"
            >
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-cream">
                  <FiMapPin className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-dark">Address</h3>
                  <div className="mt-2 text-sm text-secondary leading-relaxed">
                    {(pageData.addressLines && pageData.addressLines.length > 0
                      ? pageData.addressLines
                      : [
                          'OpenWholesale',
                          'Demo address — not configured',
                          'Demo service area',
                          'India',
                        ]
                    ).map((line, i) => (
                      <p key={i}>{line}</p>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Contact Persons Card */}
            <motion.div
              variants={fadeInUp}
              whileHover={{ y: -8 }}
              className="card bg-white p-6 transition-all duration-200 hover:shadow-medium"
            >
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-cream">
                  <FiUser className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-dark">Contact Persons</h3>
                  <div className="mt-2 space-y-2 text-sm text-secondary">
                    {(pageData.contactPersons && pageData.contactPersons.length > 0
                      ? pageData.contactPersons
                      : [
                          { name: 'Support Team', phone: '' },
                          { name: 'Sales Team', phone: '' },
                        ]
                    ).map((p, idx) => (
                      <div key={idx}>
                        <p className="font-medium text-dark">{p.name}</p>
                        <a href={p.phone ? `tel:${p.phone.replace(/[^0-9+]/g, '')}` : undefined} className="hover:text-primary transition-colors">
                          {p.phone || 'Not configured'}
                        </a>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>

            {/* WhatsApp Card */}
            <motion.div
              variants={fadeInUp}
              whileHover={{ y: -8 }}
              className="card bg-white p-6 transition-all duration-200 hover:shadow-medium"
            >
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-green-50">
                  <FiMessageCircle className="h-6 w-6 text-green-600" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-dark">WhatsApp</h3>
                  <div className="mt-2 space-y-2 text-sm text-secondary">
                    <div>
                      <p className="font-medium text-dark">{pageData.whatsappLabel || 'Sales Team'}</p>
                      <a
                        href={pageData.whatsappNumber ? `https://wa.me/${pageData.whatsappNumber.replace(/[^0-9]/g, '')}` : undefined}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-green-600 hover:text-green-700 transition-colors flex items-center gap-1"
                      >
                        {pageData.whatsappNumber || 'Not configured'}
                        <FiArrowRight className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Email & Company Card */}
            <motion.div
              variants={fadeInUp}
              whileHover={{ y: -8 }}
              className="card bg-white p-6 transition-all duration-200 hover:shadow-medium"
            >
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-cream">
                  <FiMail className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-dark">Email & Company</h3>
                  <div className="mt-2 space-y-2 text-sm text-secondary">
                    <div>
                      <p className="font-medium text-dark">Company Name</p>
                      <p>{pageData.companyName || 'OpenWholesale'}</p>
                    </div>
                    <div>
                      <p className="font-medium text-dark">Email</p>
                      <a href={`mailto:${pageData.email || 'support@example.invalid'}`} className="text-primary hover:underline transition-colors">
                        {pageData.email || 'support@example.invalid'}
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Quick Action Buttons */}
          <motion.div
            variants={staggerContainer}
            className="mt-8 flex flex-wrap justify-center gap-3"
          >
            {(pageData.contactPersons && pageData.contactPersons.length > 0
              ? pageData.contactPersons
              : [
                  { name: 'Support Team', phone: '' },
                  { name: 'Sales Team', phone: '' },
                ]
            ).map((p, idx) => (
              <motion.div key={idx} variants={fadeInUp}>
                <a
                  href={p.phone ? `tel:${p.phone.replace(/[^0-9+]/g, '')}` : undefined}
                  className="btn-primary inline-flex items-center justify-center gap-2"
                >
                  <FiPhone className="h-4 w-4" />
                  Call {p.name}
                </a>
              </motion.div>
            ))}
            <motion.div variants={fadeInUp}>
              <a
                href={pageData.whatsappNumber ? `https://wa.me/${pageData.whatsappNumber.replace(/[^0-9]/g, '')}` : undefined}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-600 px-6 py-3 text-sm font-semibold text-white shadow-lg hover:bg-green-700 transition-all duration-200"
              >
                <FiMessageCircle className="h-4 w-4" />
                WhatsApp
              </a>
            </motion.div>
            <motion.div variants={fadeInUp}>
              <a
                href={`mailto:${pageData.email || 'support@example.invalid'}`}
                className="btn-secondary inline-flex items-center justify-center gap-2"
              >
                <FiMail className="h-4 w-4" />
                Email Us
              </a>
            </motion.div>
          </motion.div>
        </div>
      </motion.section>

      {/* =========================================================
          QUICK LINKS
      ========================================================= */}
      <motion.section
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        variants={staggerContainer}
        className="py-12 sm:py-16"
      >
        <div className="container-custom">
          <div className="mb-8 text-center">
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-primary">Quick Support</p>
            <h2 className="text-2xl font-bold text-dark sm:text-3xl">How Can We Help You?</h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: FiShoppingBag,
                title: 'Bulk Orders',
                description: 'Get wholesale pricing for large quantities',
                link: '/shop',
              },
              {
                icon: FiPackage,
                title: 'Product Queries',
                description: 'Ask about product availability and details',
                link: '/shop',
              },
              {
                icon: FiUsers,
                title: 'Partnership',
                description: 'Explore business partnership opportunities',
                link: '/about',
              },
              {
                icon: FiCheckCircle,
                title: 'Support Center',
                description: 'Access our help and support resources',
                link: '/support',
              },
            ].map((item, index) => {
              const Icon = item.icon
              return (
                <motion.div
                  key={index}
                  variants={fadeInUp}
                  whileHover={{ y: -8 }}
                >
                  <Link
                    to={item.link}
                    className="card bg-white p-6 text-center transition-all duration-200 hover:shadow-medium block group"
                  >
                    <motion.div
                      whileHover={{ rotate: 10, scale: 1.1 }}
                      className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-cream group-hover:bg-primary group-hover:text-white transition-colors"
                    >
                      <Icon className="h-6 w-6 text-primary group-hover:text-white transition-colors" />
                    </motion.div>
                    <h3 className="text-lg font-bold text-dark">{item.title}</h3>
                    <p className="mt-2 text-sm text-secondary">{item.description}</p>
                    <motion.div
                      animate={{ x: [0, 5, 0] }}
                      transition={{ duration: 1.5, repeat: Infinity }}
                      className="mt-4 inline-flex items-center text-sm font-semibold text-primary"
                    >
                      Learn More
                      <FiArrowRight className="ml-1.5" />
                    </motion.div>
                  </Link>
                </motion.div>
              )
            })}
          </div>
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
          className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-dark to-dark/90 p-7 text-center text-white sm:p-10 lg:p-12"
        >
          {/* Animated background */}
          <motion.div
            className="absolute -top-20 -right-20 w-60 h-60 rounded-full bg-primary/10 blur-3xl"
            animate={{ scale: [1, 1.5, 1], x: [0, 30, 0] }}
            transition={{ duration: 6, repeat: Infinity }}
          />
          <motion.div
            className="absolute -bottom-20 -left-20 w-60 h-60 rounded-full bg-primary/10 blur-3xl"
            animate={{ scale: [1, 1.5, 1], x: [0, -30, 0] }}
            transition={{ duration: 8, repeat: Infinity, delay: 2 }}
          />

          <div className="relative z-10">
            <motion.div
              whileHover={{ rotate: 15 }}
              className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-white/10"
            >
              <FiShoppingBag className="h-6 w-6 text-primary" />
            </motion.div>

            <h2 className="text-2xl font-bold sm:text-3xl">
              Need Immediate Assistance?
            </h2>

            <p className="mx-auto mt-2 max-w-xl text-sm text-gray-300 sm:text-base">
              Our team is ready to help with any questions or support you need. Don't hesitate to reach out!
            </p>

            <motion.div
              variants={staggerContainer}
              className="mt-6 flex flex-col justify-center gap-3 min-[420px]:flex-row"
            >
              <motion.div variants={fadeInUp}>
                <a
                  href={pageData.contactPersons?.[0]?.phone ? `tel:${pageData.contactPersons[0].phone.replace(/[^0-9+]/g, '')}` : undefined}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-white shadow-lg hover:bg-primary-dark transition-all duration-200"
                >
                  <FiPhone className="h-4 w-4" />
                  Call Now
                </a>
              </motion.div>

              <motion.div variants={fadeInUp}>
                <a
                  href={pageData.whatsappNumber ? `https://wa.me/${pageData.whatsappNumber.replace(/[^0-9]/g, '')}` : undefined}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-600 px-6 py-3 text-sm font-semibold text-white shadow-lg hover:bg-green-700 transition-all duration-200"
                >
                  <FiMessageCircle className="h-4 w-4" />
                  WhatsApp
                </a>
              </motion.div>

              <motion.div variants={fadeInUp}>
                <a
                  href={`mailto:${pageData.email || 'support@example.invalid'}`}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border-2 border-white/50 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur-sm hover:bg-white/20 hover:border-white transition-all duration-200"
                >
                  <FiMail className="h-4 w-4" />
                  Email Us
                </a>
              </motion.div>
            </motion.div>
          </div>
        </motion.div>
      </motion.section>
    </div>
  )
}

export default Contact